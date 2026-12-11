/** Simple feature flags. Flip a value only after the feature is verified working. */
export const flags = {
  /** Spline 3D gift box (src/design-system/3d/MagicGiftBox.tsx). On: the owner verified the published scene (lid, ribbons, beams, confetti). */
  spline_gift_box: true,
  /** Self-hosted Game Center: used by Party TV only at Full effects on desktop; results are server-decided. */
  spline_game_center: true,
  /** Jolly mascot on the White Elephant big screen. On so the owner can see it on a real phone; flip back to false if it misbehaves. */
  spline_jolly: true,
  /** Jolly AI robot mascot (src/design-system/3d/JollyAiScene.tsx). On: the owner approved and published the scene (2026-12-11). */
  spline_jolly_ai: true,
  /** Jolly's welcome page right after sign-in (src/features/welcome). Off = users land on the home page as before. */
  jolly_welcome: true,
  /** "Talk to Jolly" voice button on the welcome page (ElevenLabs agent; needs ELEVENLABS_API_KEY on the server). */
  jolly_voice: true,
} as const;

export type FlagName = keyof typeof flags;

export function isEnabled(name: FlagName): boolean {
  return flags[name];
}
