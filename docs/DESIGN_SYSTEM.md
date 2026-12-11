# Design system

- Colors (HSL CSS variables from `src/design-system/themes/christmas.ts`, applied by ThemeProvider): emerald-deep #103B30, forest #174D3C, burgundy #8C233C, champagne #E9CA89, ivory #FFF8ED, midnight #101B35, snow #FFFFFF. Champagne never as text on ivory.
- Fonts: Playfair Display (headings), Plus Jakarta Sans (UI).
- Season selector: Christmas active; Valentine/Birthday/Halloween "Coming soon".
- Effects: Full / Soft / Minimal + sound (off by default); reduced-motion → Minimal; saved locally and on the profile.
- Signature components: SnowLayer/GoldDust (≤60 particles, pause when hidden, Full only), Confetti (Full only), Countdown, MagicEnvelope, GiftBox, RevealCard, SplineScene, MagicGiftBox/GiftReveal (flagged).
- Utilities: `glow-warm`, `hairline`, `surface-night`.
- Showcase: `/design` (dev only).

## First editorial pass — 2026-12-10
- `SeasonHero`: full-width seasonal cover, title over media, no framed hero or additional Spline runtime. Original generated Christmas still life, 1792×1008, optimized WebP **120,848 bytes**; stored through an immutable asset pointer. Asset is ornamental, not a real gift/celebration. Only Christmas displays it; other themes retain a palette-derived surface.
- `FeatureArt`: original inline SVG source illustrations for invitations, games, gifts, wishes, time capsules, memories, advent and wheel. Decorative, aria-hidden; never game outcomes.
- CSS patterns: `.app-shell` midnight canvas vs emerald sidebar; `.next-celebration` ivory/emerald with burgundy CTA; `.illustrated-tile` paper/wine/forest/night variants; `.host-surface`, `.host-title` for private game controls. `--editorial-paper`, `--editorial-ink`, `--editorial-shadow`, `--editorial-shade` derive solely from season tokens. No palette duplication in feature code.
- Serif headings/sans body preserved. Cards 8px. Desktop three-column illustrations, mobile horizontal illustrations. Mobile CTA >=44px. No new particles, continuous animation, sound or 3D; hover movement Full only, disabled Soft/Minimal/reduced motion. No animation requires a hidden-tab loop.
- AA: eight measured semantic foreground/background pairs passed 4.5:1. Mobile image overlay darkened; real countdown cells retain a dark surface. No gold text on ivory.
- This is a first pass on Home, AppShell, Games and White Elephant host, **not completion of the whole platform design**. TV grid and QR styling deliberately unchanged.
