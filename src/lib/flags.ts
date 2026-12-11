/** Simple feature flags. Flip a value only after the feature is verified working. */
export const flags = {
  /** Spline 3D gift box (src/design-system/3d/MagicGiftBox.tsx). On: the owner verified the published scene (lid, ribbons, beams, confetti). */
  spline_gift_box: true,
  /** Self-hosted Game Center: used by Party TV only at Full effects on desktop; results are server-decided. */
  spline_game_center: true,
  /** Jolly mascot on the White Elephant big screen. On so the owner can see it on a real phone; flip back to false if it misbehaves. */
  spline_jolly: true,
} as const;

export type FlagName = keyof typeof flags;

export function isEnabled(name: FlagName): boolean {
  return flags[name];
}
