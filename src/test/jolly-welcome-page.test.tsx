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

const voice = { status: "idle", start: vi.fn(), stop: vi.fn() };
vi.mock("@/features/welcome/use-jolly-voice", () => ({ useJollyVoice: () => voice }));

import { JollyWelcomePage, WELCOME_FEATURES } from "@/features/welcome/JollyWelcomePage";
import { shouldWelcome } from "@/features/welcome/welcome-gate";

describe("Jolly welcome page", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    navigate.mockClear();
    voice.status = "idle";
    voice.start.mockClear();
    voice.stop.mockClear();
    vi.useFakeTimers();
    // jsdom has no audio: play() gives no promise, like a browser that blocks sound until a tap.
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => undefined as never);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  });
  afterEach(() => vi.useRealTimers());

  it("greets by name, lists every feature and marks the welcome as seen", () => {
    render(<JollyWelcomePage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Ana");
    expect(screen.getByRole("status").textContent).toContain("Soy JoyGather");
    expect(shouldWelcome("u1")).toBe(false);
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("speaking");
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

  it("starts a voice chat and lets Jolly listen and speak", () => {
    const { rerender } = render(<JollyWelcomePage />);
    // first time: small-print permission before anything is sent to the voice provider
    fireEvent.click(screen.getByRole("button", { name: "Hablar con JoyGather" }));
    expect(voice.start).not.toHaveBeenCalled();
    expect(screen.getByText(/se envían a ElevenLabs/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Aceptar y hablar" }));
    expect(voice.start).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("jg-voice-consent")).toBe("1");
    voice.status = "listening";
    rerender(<JollyWelcomePage />);
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("listening");
    expect(screen.getByRole("status").textContent).toContain("Te escucho");
    voice.status = "speaking";
    rerender(<JollyWelcomePage />);
    expect(screen.getByTestId("jolly").getAttribute("data-state")).toBe("speaking");
    fireEvent.click(screen.getByRole("button", { name: "Terminar" }));
    expect(voice.stop).toHaveBeenCalledTimes(1);
  });

  it("walks through every feature by itself and remembers when the tour is done", () => {
    render(<JollyWelcomePage />);
    act(() => void vi.advanceTimersByTime(6000));
    expect(screen.getByRole("status").textContent).toContain("Crear una celebración");
    expect(screen.getByText(`1 de ${WELCOME_FEATURES.length}`)).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: /^Crear una celebración Empieza/ })
        .getAttribute("aria-current"),
    ).toBe("step");
    for (let i = 0; i < WELCOME_FEATURES.length; i++) act(() => void vi.advanceTimersByTime(4500));
    expect(screen.getByRole("status").textContent).toContain("¡Eso es todo!");
    sessionStorage.clear();
    expect(shouldWelcome("u1")).toBe(false);
  });

  it("can pause, step and jump straight to the feature being shown", () => {
    render(<JollyWelcomePage />);
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("status").textContent).toContain("Mis celebraciones");
    act(() => void vi.advanceTimersByTime(20000)); // stepping by hand pauses the tour
    expect(screen.getByRole("status").textContent).toContain("Mis celebraciones");
    fireEvent.click(screen.getByRole("button", { name: "Ir a «Mis celebraciones»" }));
    act(() => void vi.advanceTimersByTime(1700));
    expect(navigate).toHaveBeenCalledWith({ to: "/app/celebrations" });
  });

  it("narrates each step aloud once sound is allowed and moves on when the clip ends", async () => {
    render(<JollyWelcomePage />);
    // sound blocked at first: the tour offers a listen button and keeps going on its own timer
    const listen = screen.getByRole("button", { name: /Escuchar a JoyGather/ });
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockImplementation(() => Promise.resolve());
    await act(async () => void fireEvent.click(listen));
    const audio = document.querySelector("audio")!;
    expect(audio.getAttribute("src") ?? audio.src).toContain("/api/public/tour-voice/es/intro");
    expect(screen.getByRole("button", { name: /Silenciar la voz/ })).toBeTruthy();
    act(() => void vi.advanceTimersByTime(20000)); // with the voice on, the step waits for the clip
    expect(screen.getByRole("status").textContent).toContain("Soy JoyGather");
    await act(async () => void fireEvent(audio, new Event("ended")));
    act(() => void vi.advanceTimersByTime(800));
    expect(screen.getByRole("status").textContent).toContain("Crear una celebración");
    expect(audio.src).toContain("/api/public/tour-voice/es/celebration");
  });

  it("does not ask for voice permission again once accepted, and 'Ahora no' sends nothing", () => {
    render(<JollyWelcomePage />);
    fireEvent.click(screen.getByRole("button", { name: "Hablar con JoyGather" }));
    fireEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    expect(voice.start).not.toHaveBeenCalled();
    localStorage.setItem("jg-voice-consent", "1");
    fireEvent.click(screen.getByRole("button", { name: "Hablar con JoyGather" }));
    expect(voice.start).toHaveBeenCalledTimes(1);
  });

  it("explains when today's voice time is used up", () => {
    voice.status = "no_minutes";
    render(<JollyWelcomePage />);
    expect(screen.getByRole("status").textContent).toContain("mañana");
  });

  it("stops the voice chat when the user picks a feature", () => {
    voice.status = "listening";
    render(<JollyWelcomePage />);
    fireEvent.click(screen.getByRole("button", { name: /Juegos en vivo/ }));
    expect(voice.stop).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Terminar" })).toBeNull();
  });
});
