# Spline 3D library

## Comprobación adicional — carga fallida Jolly
- **4/4** verificaciones reales adicionales: lobby temporal con 0 jugadores/25 regalos, iframe bloqueado y descartado a los 15 s, QR/tablero visibles, entrada sin sesión y TV actualizando el primer participante. Captura `jolly-timeout-tv.png`. No se usó la sala “team”. Sumadas al recorrido: **43 comprobaciones reales**, distintas de la suite de 200 tests.

## Estado vigente — Jolly y QR (2026-12-10)
- Adaptador Jolly: una activa + una pendiente última relevante; victoria prioritaria, caducidad 15 s, timeout de animación 8 s. Cola antes de ready, correlación de fin por id, sin repetición por ready o recarga. Saludo lobby por tab, nunca historia al cargar.
- El cleanup de efectos de desarrollo no borra una reacción pendiente; un desmontaje real elimina listeners/timer. Minimal y prefers-reduced-motion impiden `play` incluso con Full guardado. No se reconstruyó ni modificó la escena ni el regalo.
- Partida temporal clásica real: ready sin piezas faltantes; saludo/entrada, giftOpen, steal, dance por bloqueo y victory por final. animationStart/End y capturas de cambio visual en `docs/evidence/white-elephant/qr-jolly/`. 200 pruebas completas; 39 comprobaciones del recorrido real. Teléfono/TV físicos pendientes.
- QR públicos `/we/join?code=...` comprobados sin sesión dentro del entorno soportado. URL externa del borrador devuelve 401 antes de la app; no es prueba de que JoyGather exija cuenta.

## Entrega anterior de este borrador — variantes (conservada)
- White Elephant usa `VariantDisplay` y `VariantCursor`: solo nuevos resultados de `we_twist`, valores exactos 1..6 / 0..7, verificados tras ready/show e id/seq. Primera lectura/recarga no vuelve a lanzar.
- Regalos Misteriosos: el servidor devuelve número de caja, no puerta. No se envía `doors`; se muestra caja real y el límite. Historia muestra izquierda/derecha del servidor, sin nueva escena.
- Resultado textual permanente; móvil/Soft/Minimal/reducedMotion/fallo de 15 s usan dibujo. Encuadre/animación tiene timeout de 12 s sin bloquear juego. Escenas originales, Jolly y regalo sin cambios.
- Mapeo comprobado en la escena real: seis caras visibles arriba; ruleta base 3π/8 y paso −π/4. Colores del indicador: rojo, blanco, verde, oro y repetición. La ruleta exportada no tiene números únicos; 0/4, 1/5, 2/6, 3/7 comparten color, por eso el segmento exacto se conserva en texto/dibujo.
- Partidas reales temporales verificadas con animationDone para dado/ruleta a 1920×1080. Teléfono/TV físicos no probados.

## Status
| Scene | Status |
| --- | --- |
| Magic Gift Box | Self-hosted at `public/scenes/gift-box.html` (export `prod.spline.design/2p8wPMIAT9z7SMPf`) with JoyGather-written open/reset. Flag `spline_gift_box` ON. Ready + all states observed in our test browser; full invitation welcome tested. Beams hidden (render as grey cones). Real phone pending. |
| Magic Envelope | Not created (app uses SVG/CSS MagicEnvelope) |
| Jolly Elephant mascot | Self-hosted at `public/scenes/jolly.html` (export `prod.spline.design/Nl0Osy5lry8Hyjpa`) with JoyGather-written reactions. Behind `spline_jolly` (ON) on the White Elephant TV. All 6 reactions + reset observed in our test browser. Real phone/TV pending. |
| Game Center (12 pieces) | Self-hosted at `public/scenes/game-center.html`; `spline_game_center` ON for Party TV and White Elephant dice/wheel at Full desktop/TV effects. Ready + show/framing + server segment animationDone observed in live TV test; drawn view on phone/Soft/Minimal/reduced motion or 15 s failure. |
| Magic Snow Globe | Not created |
| Tree of Wishes | Not created |
| Jolly AI | Not created |
| Time Capsule | Not created |
| Advent Calendar | Not created |

## Magic Gift Box integration (code)
- `src/design-system/3d/MagicGiftBox.tsx` — iframe, handle `{ open(), reset() }`, callbacks, 15 s ready timeout, Retry, WebGL probe, unmounts offscreen, fallback to SVG `GiftBox`.
- `src/design-system/3d/spline-protocol.ts` — URL params (parentOrigin, bg, rm, quality, celebration, cameraFov=45) and message validation.
- `src/design-system/3d/GiftReveal.tsx` — use wherever a gift is revealed; picks the Spline box only when the flag is on and WebGL works.
- `src/lib/flags.ts` — `spline_gift_box: true`.
- Guest welcome (`src/features/invite/InvitePage.tsx`, Gift Box template): greeting rendered by React outside the iframe; invitation revealed on the `open` state; Skip button; same protocol, no personal data sent.
- Demo forced on at `/design` (dev only), labelled "Spline — en pruebas".

## Game Center integration (code)
- `src/design-system/3d/game-center-protocol.ts` — `{channel:'joygather', type, seq, id, payload}`; seq strictly increasing for the adapter's lifetime (hello has none); payload range checks (dice 1–6, wheel 0–7, doors 1–3, show = one of 12 components); parses ready / animationDone / rejected.
- `GameCenterScene.tsx` — sends hello on iframe load; commands only after ready; reports a show as framed only on its matching animationDone; drawn fallback. Never derive a result from the scene: send only server-decided values.

## Jolly integration (code)
- `jolly-protocol.ts` — `{channel:'joygather', type:'play', name, id}` (wave, giftOpen, steal, sad, dance, victory); documented parsing of ready/animationStart/animationEnd/reset; `jollyReaction(prev, next)` maps server snapshots to one reaction. `jolly-playback.ts` bounds pending/active playback.
- `JollyScene.tsx` — the self-hosted scene reports ready; strict same-origin messages. `src/features/elephant/JollyCorner.tsx` — TV only, flag + not Minimal, pointer-events none, renders nothing on failure.

## Lab
`/design` (dev only): all three scenes, every message type, inputs, timestamped log (messages from other frames shown as "ignored").

## Rules
- Lazy load; static/SVG fallback; respect reduced motion and effects level.
- postMessage to this site’s exact origin for all self-hosted scenes; accept only our iframe and the expected protocol/channel. No wildcard destinations.
- No personal data or business logic inside scenes.
- Turn flags on only after feature verification; preview checks do not prove physical-device performance.
- CSP: self-hosted scene frames need this site; runtime/export requests need cdn.jsdelivr.net and prod.spline.design. (No CSP exists today.)

## Exported runtime files (2026-12-08)
The public my.spline.design viewer does not run the designer's custom message script, so scenes must be self-hosted with @splinetool/runtime plus that script.
- Game Center: https://prod.spline.design/ZCWUUH17ZpC6mvp2/scene.splinecode
- Jolly mascot: https://prod.spline.design/Nl0Osy5lry8Hyjpa/scene.splinecode
- Luxury Gift Box: https://prod.spline.design/2p8wPMIAT9z7SMPf/scene.splinecode
- Game Center: self-hosted with our own controller (public/scenes/game-center.html) — working in headless tests. Jolly and gift box: also self-hosted with our controllers.

## Self-hosted Jolly and gift box (2026-12-09)
- Both pages load the exported `.splinecode` with `@splinetool/runtime` and animate named pivots; the canvas ignores taps so only the app triggers animations.
- Jolly protocol: in `{channel:'joygather', type:'play', name, id}` / `{type:'reset'}` / `{type:'hello'}`; out `ready {version, animations, missing}`, `animationStart/animationEnd {id, name}`, `reset`, `rejected {reason}`. Same origin + our iframe only. Reactions always end in the rest pose.
- Gift box protocol is unchanged (`joygather:open` / `joygather:reset` in; `source:'joygather'` ready/state out), now same origin. Opening: bow lifts, ribbons fall, lid opens (opening) → glow + scene's own sparkle burst via the "Celebration Trigger" event (celebration) → open.
- Display settings only in the URL (rm, quality, bg, celebration); no personal data. `rm=1` shortens every move to ≤150 ms and skips confetti/particles; `celebration=0` (Minimal) skips the burst.
- Results are always decided by the app/server; scenes only animate.

## Party TV challenge wheel (2026-12-09)
- `src/features/party/WheelDisplay.tsx`: use Game Center at Full desktop effects only. Ready triggers show MagicWheel after React commits the ready handle; matching onFramed then sends each round’s server segment once. No challenge text or player names sent.
- `GameCenterScene.onUnavailable` reports no-WebGL/error/15 s timeout; TV switches to its actual drawn eight-sector wheel and keeps server scores/results visible. Mobile/Soft/Minimal/reduced-motion skips the iframe.
- Verified live host/guest scores, TV ready + animationDone, screenshot of actual wheel, fullscreen, reduced motion and blocked-load fallback. Physical TV/phone and frame rate pending final test round. No publishing.
