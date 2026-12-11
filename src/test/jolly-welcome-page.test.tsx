import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@/lib/i18n";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => navigate,
}));
vi.mock("@/features/app/use-app-user", () => ({
  useAppUser: () => ({ user: { id: "u1", email: "" }, profile: { data: { display_name: "Ana" } } }),
}));
vi.mock("@/design-system/effects/effects-provider", () => ({
  useEffects: () => ({ level: "full" }),
}));
vi.mock("@/design-system/3d/JollyAiScene", () => ({
  JollyAiScene: ({ state }: { state: string }) => <div data-testid="jolly" data-state={state} />,
}));

import { JollyWelcomePage, WELCOME_FEATURES } from "@/features/welcome/JollyWelcomePage";
import { shouldWelcome } from "@/features/welcome/welcome-gate";

describe("Jolly welcome page", () => {
  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("greets by name, lists every feature and marks the welcome as seen", () => {
    render(<JollyWelcomePage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Ana");
    expect(screen.getAllByRole("button")).toHaveLength(WELCOME_FEATURES.length);
    expect(shouldWelcome("u1")).toBe(false);
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("idle");
  });

  it("explains a feature on hover and takes the user to the one they pick", () => {
    render(<JollyWelcomePage />);
    const games = screen.getByRole("button", { name: /Juegos en vivo/ });
    fireEvent.mouseEnter(games);
    expect(screen.getByRole("status").textContent).toContain("Trivia");
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("speaking");
    fireEvent.click(games);
    expect(screen.getByRole("status").textContent).toContain("Juegos en vivo");
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("helping");
    expect(navigate).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1700));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith({ to: "/app/games" });
    // a second pick while Jolly is already guiding does nothing
    fireEvent.click(screen.getByRole("button", { name: /Recuerdos/ }));
    act(() => void vi.advanceTimersByTime(3000));
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
