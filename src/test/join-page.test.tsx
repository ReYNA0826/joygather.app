import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/lib/i18n";
import { JoinPage } from "@/features/join/JoinPage";
const mocks = vi.hoisted(() => ({ navigate: vi.fn(), request: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
  Link: ({ children, to, ...rest }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/features/join/api", () => ({ requestLookup: mocks.request }));
vi.mock("@/app/language", () => ({ useLocalizedMeta: () => {} }));
const id = "12345678-1234-4234-8234-123456789012";
const found = { id, name: "My game", status: "lobby", players: 0, max_players: 3 };
const submit = () =>
  fireEvent.submit(
    screen.getByRole("button", { name: "Unirme" }).closest("form") ??
      document.createElement("form"),
  );
beforeEach(async () => {
  mocks.navigate.mockReset();
  mocks.request.mockReset();
  await i18n.changeLanguage("es");
});
afterEach(cleanup);
describe("join page request lifecycle", () => {
  it("navigates with typed local search and normalized code", async () => {
    mocks.request.mockImplementation(async (fn: string) => ({
      data: fn === "we_lookup" ? found : null,
      error: null,
    }));
    render(<JoinPage />);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: " abc234 " } });
    submit();
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({ to: "/we/join", search: { code: "ABC234" } }),
    );
  });
  it("blocks duplicate submits and ignores response after editing", async () => {
    let finish: ((value: { data: unknown; error: null }) => void) | undefined;
    mocks.request.mockImplementation((fn: string) =>
      fn === "we_lookup"
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve({ data: null, error: null }),
    );
    render(<JoinPage />);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: "ABC234" } });
    const form = screen.getByRole("button", { name: "Unirme" }).closest("form");
    if (!form) throw Error("form");
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(mocks.request).toHaveBeenCalledTimes(4);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: "DEF567" } });
    await act(async () => {
      finish?.({ data: found, error: null });
    });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("does not navigate after unmount", async () => {
    let finish: ((value: { data: unknown; error: null }) => void) | undefined;
    mocks.request.mockImplementation((fn: string) =>
      fn === "we_lookup"
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve({ data: null, error: null }),
    );
    const view = render(<JoinPage />);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: "ABC234" } });
    submit();
    view.unmount();
    await act(async () => {
      finish?.({ data: found, error: null });
    });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("new request wins over a late old response", async () => {
    let finish: ((value: { data: unknown; error: null }) => void) | undefined;
    mocks.request.mockImplementation((fn: string, code: string) =>
      fn === "we_lookup" && code === "ABC234"
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve({
            data:
              fn === "bg_lookup" && code === "DEF567"
                ? { id, name: "New game", status: "lobby" }
                : null,
            error: null,
          }),
    );
    render(<JoinPage />);
    const input = screen.getByLabelText("Código del juego");
    fireEvent.change(input, { target: { value: "ABC234" } });
    submit();
    fireEvent.change(input, { target: { value: "DEF567" } });
    submit();
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({
        to: "/bingo/join",
        search: { code: "DEF567" },
      }),
    );
    await act(async () => {
      finish?.({ data: found, error: null });
    });
    expect(mocks.navigate).toHaveBeenCalledTimes(1);
  });
  it("stores an error key that translates immediately on language change", async () => {
    render(<JoinPage />);
    submit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Escribe el código"));
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    expect(screen.getByRole("status")).toHaveTextContent("Enter your host");
  });
  it("collision needs explicit choice, never first-result navigation", async () => {
    mocks.request.mockImplementation(async (fn: string) => ({
      data:
        fn === "we_lookup"
          ? found
          : fn === "bg_lookup"
            ? { id, name: "Other game", status: "finished" }
            : null,
      error: null,
    }));
    render(<JoinPage />);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: "ABC234" } });
    submit();
    await screen.findByRole("link", { name: /Bingo.*Other game/ });
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Elefante Blanco.*My game/ })).toHaveAttribute(
      "href",
      "/we/join",
    );
  });
  it("partial failure allows retry without routing unsafely", async () => {
    mocks.request.mockImplementation(async (fn: string) => ({
      data: fn === "we_lookup" ? found : null,
      error: fn === "bg_lookup" ? { message: "offline" } : null,
    }));
    render(<JoinPage />);
    fireEvent.change(screen.getByLabelText("Código del juego"), { target: { value: "ABC234" } });
    submit();
    await screen.findByRole("button", { name: "Reintentar" });
    expect(mocks.navigate).not.toHaveBeenCalled();
    mocks.request.mockImplementation(async (fn: string) => ({
      data: fn === "we_lookup" ? found : null,
      error: null,
    }));
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledTimes(1));
  });
});
