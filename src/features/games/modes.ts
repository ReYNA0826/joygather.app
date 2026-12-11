/**
 * Game modes offered by JoyGather.
 *
 * A mode is `available` only when a real, working screen exists behind it.
 * Coming-soon modes must never carry a link: an unbuilt game has no button
 * that pretends to work (project rule: no decorative buttons).
 */
export interface GameMode {
  key: "white-elephant" | "secret-santa" | "trivia" | "bingo" | "challenge-wheel" | "voting" | "leaderboards" | "party-tv";
  available: boolean;
  /** Route of the real screen. Only set when the mode is available. */
  to?: string;
}

export const GAME_MODES: GameMode[] = [
  { key: "white-elephant", available: true, to: "/app/white-elephant" },
  { key: "secret-santa", available: true, to: "/app/secret-santa" },
  { key: "trivia", available: true, to: "/app/trivia" },
  { key: "bingo", available: true, to: "/app/bingo" },
  { key: "challenge-wheel", available: true, to: "/app/challenge-wheel" },
  { key: "voting", available: true, to: "/app/voting" },
  { key: "leaderboards", available: true, to: "/app/leaderboards" },
  { key: "party-tv", available: true, to: "/app/party-tv" },
];

/** Modes with a real screen behind them. */
export function actionableModes(modes: GameMode[] = GAME_MODES): GameMode[] {
  return modes.filter((m) => m.available && m.to);
}

/** Modes that are not built yet. They are shown as "coming soon" and stay disabled. */
export function soonModes(modes: GameMode[] = GAME_MODES): GameMode[] {
  return modes.filter((m) => !m.available);
}
