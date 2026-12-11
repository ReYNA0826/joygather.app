# Changelog

## 2026-12-10 — Pulido final del CTA genérico de Juegos
- Único cambio funcional: `GamesHubPage`, sección `join-h`, ahora lleva a `/join` en lugar de `/we/join`; enlaces específicos y QR intactos.
- Navegación real comprobada desde Juegos con sesión temporal y desde portada sin sesión; sin salas ni plazas nuevas, sin aceptar/fusionar/publicar.

## 2026-12-10 — Acceso público por código (borrador 7, no publicado)
- /join real ES/EN: búsqueda acotada en cuatro RPC públicas existentes, normalización, validación, ruta local tipada con código precargado; sin crear plazas ni exigir cuenta.
- Selección explícita en colisiones; estados públicos honestos; reintento de red/fallo parcial/timeout, cancelación y protección contra respuestas obsoletas/doble envío.
- Metadata /join sin Disponible pronto y ayuda para usar el enlace del anfitrión en Santa/RSVP. Cabecera pública sin invitación confusa a iniciar sesión en juegos; guards privados intactos.
- 64 tests focalizados, cinco recorridos reales en backend aislado, reingreso/rechazos, UI ES/EN y simulaciones de red/colisión documentadas. Seis salas propias y anfitrión temporal eliminados. Sin cambios de datos estructurales, permisos, escenas, pagos, conexiones ni producción.

## Historial heredado

## 2026-12-10 — Landing truthfulness and legal drafts (current draft, not published)
- Frontend/content only: eight built experiences link to existing app entry routes; only conversational Jolly remains coming soon. Free limits: one upcoming celebration, four invitation designs, three Joy AI uses/month. Premium benefits and paused purchases are stated without hardcoded prices.
- Privacy and Terms now render ES/EN legal-review templates dated 2026-12-10, with company/contact/jurisdiction placeholders and one shared review-banner flag. Existing SiteFooter and GuestFooter links work. Provider disclosures include Supabase/Lovable Cloud, AI Gateway/OpenAI, RevenueCat/Stripe, fonts/3D resources and enabled Lovable visitor/click analytics. No legal-compliance claim or unverified immediate file-deletion promise.
- Corrected first-load translation registration and the landing demo/heading language mismatch found during browser verification; Spanish initial rendering is retained.
- Verification: 30 new focused tests; final full suite **289/289 in 49 files** with two workers; automatic preview build OK. Chromium at 390×844 and 1440×1000: ES/EN landing/privacy/terms (12 combinations), no page errors or horizontal overflow; eight CTA destinations, existing login guard, guest/footer legal links, dates and banners checked. These are browser layouts, not physical-device tests; no account/production data or purchases were used.
- Remaining: legal review, replace placeholders and approve the final policy/terms before release. No publication, database/RPC/auth/config/permission/payment changes. /join and common join keys untouched.

## 2026-12-10 — Integración final web (borrador, sin publicar)
- Integrados borradores 4 y 5 sobre main 1c7c70c (regreso al grupo, suscripciones verificadas, avisos, guía).
- Mensajes anónimos moderados de Amigo Secreto (migración 0028 endurecida) con UI de envío/recepción/denuncia y cola de moderación.
- Webhook de RevenueCat con idempotencia y separación Sandbox/producción (migración 0029); Premium solo con evidencia de producción.

## Pulido de avisos — revisión posterior a 1628832
Pulido posterior a 1628832: único aviso de suscripción basado en clave, cambio de idioma sin recarga, retry reemplaza error, bloqueo sincrónico de doble clic. Guía pública sin jerga de borradores. Documentada distinción management_url/authenticated_management_url y cuatro requests por refresh; sin cambios servidor/config/migraciones.

## 2026-12-10 — borrador 5, controles de suscripción y guía
- Corroboración REST v2 production con subscriptions/gives_access/entitlements; no reutilización del cache legado ni negativo guardado tras fallo; validez confirmada 120 s. Sandbox/real checkout pausados sin estructura segregada.
- Restauración manual con respuestas honestas ES/EN y gestión por URL HTTPS del proveedor; sin link => instrucciones, no cancelación ficticia.
- Advertencias Santa corregidas y guía compacta de cuentas/QR en listas Santa/WE. Sin cambios RPC/RLS/escenas/auth a016 del borrador 4.
- 48 tests focalizados y UI ES/EN móvil/escritorio con fixtures propias; guía de liberación y docs actuales corregidos. No publicación ni comercio real habilitado.

## Historial anterior (no es el estado vigente)

## Comprobación adicional — carga fallida Jolly
- **4/4** verificaciones reales adicionales: lobby temporal con 0 jugadores/25 regalos, iframe bloqueado y descartado a los 15 s, QR/tablero visibles, entrada sin sesión y TV actualizando el primer participante. Captura `jolly-timeout-tv.png`. No se usó la sala “team”. Sumadas al recorrido: **43 comprobaciones reales**, distintas de la suite de 200 tests.

## Estado de la entrega anterior — aclaración de Reyna: QR y Jolly (2026-12-10)
- Trabajo exclusivamente en `drft_01m9ftx742fgrabbqkvhsvbkyw`, rama `thr_kul8q2lo102m`. La conciliación y las cinco variantes/3D de la entrega anterior se conservan; no es una sustitución de ese trabajo.
- **Invitados SIN cuenta:** los QR de anfitrión y TV se decodificaron de imágenes reales y ambos contienen exactamente `<origen del borrador>/we/join?code=<código>`. `/we/join` y `/we/play/$gameId` son rutas públicas, fuera de `/app`; el registro solo protege al anfitrión. No se cambiaron guards, RPC, RLS ni permisos.
- Dos contextos Chromium nuevos, sin sesión de JoyGather: escanear/enlace → nombre → contenido visible de su plaza. Un contexto entró desde el QR TV y otro desde el del anfitrión. `we_lookup`, `we_join` y lectura de plaza funcionan sin sesión; no hubo solicitudes a autenticación. Recarga/reingreso conserva la plaza; otra clave no lee otra partida ni modifica sus regalos.
- **Barrera externa de Lovable comprobada por separado:** solicitudes sin sesión a la portada, `/we/join?code=ABC123` y `/scenes/jolly.html` de la URL externa del borrador reciben HTTP 401, `text/plain`, `Unauthorized`, antes de cargar JoyGather. La publicación existente figura pública en una consulta de solo lectura, pero es otra versión/otro entorno. No se habilitó acceso, no se eludió la barrera, no se publicó y no se afirma que publicar resolverá este bloqueo. Los códigos de este borrador no deben dirigirse a la versión publicada.
- **Jolly:** saludo `wave` existente una vez por primer lobby/tab; primera lectura de partida ya en curso/finalizada es línea base, no reejecuta historia. Eliminado el `setTimeout(0)` del llamador. El adaptador guarda una reacción pendiente (la última relevante; victoria tiene prioridad), una activa, caducidad pendiente 15 s y timeout de animación 8 s. `ready` duplicado no repite; `animationEnd` se correlaciona por id. Fallo/desmontaje interrumpe sin repetir; Minimal y reduced motion no envían movimientos. El doble montaje de efectos de desarrollo ya no borra el saludo encolado.
- **Evidencia nueva:** suite completa **200/200 en 40 archivos**, incluidas 16 pruebas focalizadas de Jolly (cola/adaptador/snapshots, con mocks explícitos, no presentadas como Spline real). Recorrido real de este borrador **39/39**: ambos QR, entradas sin cuenta, saludo con carga retrasada, entrada de jugador, abrir, robar, bloqueo al segundo robo (`dance`), final (`victory`), `ready missing: []`, `animationStart`/`animationEnd` con id coincidente, capturas de pose en movimiento/reposo y diferencia visual, recarga sin repetir victoria, aislamiento y Minimal/reduced motion. No equivale a probar dispositivos físicos.
- Build automático vigente `build OK`; no se ejecutó manualmente build/typecheck. No se alteraron `public/scenes/game-center.html`, `jolly.html`, `gift-box.html`, flags ni controles/autoridad Premium. No se asignó Premium ni roles a Reyna; estas pruebas son clásicas y de una cuenta temporal propia.
- Evidencia: `docs/evidence/white-elephant/qr-jolly/` y `docs/WHITE_ELEPHANT_QR_JOLLY.md`. Main sigue en `54532c116945258b8d77279e6711000ffb0db728`, la referencia del borrador antiguo en `957d93312b03093e53e76112e6ebba49470a5cda`; Drizzle byte-exact respecto de main. No hubo llamadas al entorno antiguo ni a sus datos, ni a la celebración de Reyna.
- **Pendiente externo:** acceso al enlace del borrador desde un teléfono sin sesión de Lovable y revisión en teléfono/TV físicos. Prueba pública soportada preparada abajo; no se declara verificada fuera de la barrera. La captura original de “team”, 0 jugadores/25 regalos, solo demostraba reposo de lobby, no una animación específica fallida. No se usó “team”. Jolly sigue siendo una mascota, no asistente conversacional ni de voz.

## Entrega anterior de este mismo borrador — conciliación y variantes (conservadas)
- Recuperación oficial `lovable drafts plan/restore/verify` con los tres commits indicados: 31 archivos exclusivos, 18 compartidos. Cada uno explicado en `docs/DRAFT_RECONCILIATION.md`. Conservados OrderedDraft/useOrderedDraft y tests, StudioTab guardado/publicación, confirmación de eliminaciones, Santa, errores/reintentos White Elephant/Trivia, enlaces preview, ?lang y textos de Inicio.
- Se preservan las cinco variantes y Premium del servidor. Dado/ruleta conectados a GameCenterScene existente; solo nuevos resultados exactos de we_twist después del primer snapshot, version/seq e id/seq de framing/completion. Recarga/ready no vuelve a ejecutar una jugada. Móvil/Soft/Minimal/reducedMotion/fallo mantienen resultado dibujado y legible.
- Regalos Misteriosos muestra el número de caja real: no existe dato de puerta en el servidor y no se inventa. Historia Izquierda-Derecha conserva las acciones y rotación existentes, sin nueva escena. Ruleta 3D tiene colores repetidos cada cuatro segmentos, sin numeración única: texto y dibujo 0..7 son la identificación exacta.
- Sin cambios de RPC/RLS, SQL/journal/snapshots, pagos, secretos, conexiones, flags, escenas originales ni permisos de Reyna. Inspección oficial: 28 entradas aplicadas, sin hallazgos. No-op anterior SELECT 1 omitido por redundante; 0014 aplicada no se edita. Main y referencias anteriores permanecen en los mismos commits.
- Probado: suite **184/184, 37 archivos**; **58/58** RLS Elephant existentes contra backend local; **73/73** controles de variantes por API real con fixture temporal Premium; **37/37** escala por API (30 participantes/35 regalos). Recorrido real anfitrión/jugador/TV: **108/108** comprobaciones, cinco modos, apertura clásica, versiones/turnos, propagación, pausa/bloqueo/cierre, reload, animationDone real dado/ruleta, sin errores de ejecución, sin desbordamiento a 390×844 y 1920×1080.
- Otras comprobaciones: 6/6 fallback/conexión (móvil, Soft, Minimal, reduced motion, carga bloqueada a 15 s, consulta fallida/reintento); seis caras/ocho segmentos verificados con escena real y comandos deterministas, no presentados como partida. Trivia/Bingo/Party TV revisadas en lobby real a 1920×1080, sin desbordamiento; no se repitieron todos sus estados de juego.
- TypeScript/build: harness automático `build OK`, sin ejecución manual del build. `git diff --check` sin errores. Script SQL scale_30 rechazado por permiso de función del rol local; no se concedió permiso, se ejecutó alternativa real por Data API (37 comprobaciones). No se declara aprobado el script SQL original.
- `lovable drafts verify` no certifica combinaciones manuales ni omisiones justificadas: sus excepciones se reportan en DRAFT_RECONCILIATION; no se fabricó un resultado certificado. Historial bajo esta sección describe pruebas anteriores, no evidencia nueva.
- Pendiente: revisión de Reyna en teléfono/TV físicos; no probados por usar tamaños de navegador. Fase 5 y pagos reales fuera de alcance. No publicado, aceptado, fusionado ni refrescado ningún borrador. Enlace nuevo: https://id-preview-2--c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovable.app/app/white-elephant

## Historial — los hitos siguientes no sustituyen el estado vigente

## 2026-12-10 — Cuenta, portada, Amigo Secreto, variantes del Elefante, Joy AI y TV
- Ajustes → Tus datos: **Exportar mis datos** (archivo JSON con lo que pertenece a la cuenta) y **Eliminar mi cuenta** (escribir ELIMINAR/DELETE; borra cuenta, celebraciones, juegos, tarjetas, fotos privadas y aportaciones; desvincula invitaciones ajenas; avisa que la suscripción se cancela aparte).
- Celebración → Ajustes → **Portada** (JPG/PNG/WebP ≤ 5 MB, bucket privado `celebration-covers`, visible solo a participantes); se muestra en la ficha.
- Amigo Secreto: editar el grupo también tras el sorteo, **reabrir y repetir sorteo** (borra emparejamientos), avisos en la app al sortear, repetir o cambiar fecha/presupuesto. El organizador sigue sin ver parejas.
- Elefante Blanco: variantes **Dado Mágico, Ruleta Mágica, Regalos Misteriosos, Historia Izquierda-Derecha** (solo Premium, también en base de datos); `we_twist` decide en el servidor y pasa/bloquea/intercambia/abre regalos; la pantalla grande muestra el resultado. La animación 3D del Centro de Juegos aún no está conectada a estas variantes (se muestra texto grande).
- Joy AI: 3 usos/mes Gratis, 30 Premium; cada itinerario usa 1 y se devuelve si falla; saldo visible en el planificador.
- Pantallas de TV: Trivia, Bingo y Party TV sin cabecera del sitio y con texto escalado a 1920×1080 (mínimo ~21 px, sin desplazamiento); Elefante Blanco ya cabía.
- Pruebas: 130 automáticas; comprobaciones SQL con reversión (sorteo/avisos/permisos, variantes, créditos, borrado de cuenta); navegador a 390×844 (portada, exportación, eliminación real de cuenta de prueba, editar/repetir sorteo, bloqueo Premium) y a 1920×1080 (4 pantallas). No publicado.


## 2026-12-09 — RevenueCat: permisos corregidos y Sandbox probado
- Verificación API v2 directa con la misma clave; manejo específico de cliente nuevo no encontrado, sin tratar otros errores como éxito.
- Activado «Suscribirme» solo en Sandbox con verificación del servidor; bloqueo adicional en el inicio de compra y avisos ES/EN. Precios/oferta/identidad de cliente existentes conservados.
- Compra mensual de prueba completada, Premium confirmado desde el servidor y visible después de recargar; sin cobros reales ni publicación.
- Pruebas actualizadas para API v2, cliente nuevo, errores y prohibición de compras reales: 127/127 aprobadas.

## 2026-12-09 — Itinerario con IA para anfitriones
- Añadida generación desde Agenda con descripción libre y duración: actividades/juegos adaptados al tipo de celebración, número esperado de invitados, necesidades y preferencias.
- Integración oficial AI Gateway, modelo `openai/gpt-6-astra`, salida estructurada validada, stream completado sin reintentos automáticos de la app; mensajes honestos de error, créditos insuficientes y servicio ocupado.
- Verificación de anfitrión en el servidor; guardado explícito en la agenda actual, sin sobrescribirla; ES/EN y controles del sistema visual existente.
- Corregido durante pruebas un rechazo de respuesta por longitud de campos: formato del modelo y validación ahora coinciden; instrucciones piden frases breves completas.
- 9 nuevas pruebas, 122 aprobadas en total; generaciones reales y guardado/recarga en tamaño teléfono. Celebración temporal eliminada. Sin cambios de esquema, pagos ni publicación.

## 2026-12-09 — Phase 3: Árbol de Deseos → Cápsula del Tiempo → álbumes compartidos → Adviento
- New `src/features/traditions` with three pages and `traditions` ES/EN namespace; Recuerdos gained full view/download/contributor count/auto refresh.
- Migration 0022: jg_wishes (participant RLS), jg_capsules/entries and jg_advent_calendars/doors/openings with SECURITY DEFINER RPCs enforcing dates server-side; entries and doors have no direct client access.
- 100 unit tests, 27/27 live security checks (`rls_check.py traditions host guest stranger`), phone-size flow passed; test data removed. No publishing.

## 2026-12-09 — Selected Party TV security correction
- Migration 0021 replaces `pg_screen` with an explicit screen-capability authorization gate and nested display-field allowlists. No table privileges or other game functions changed; existing shared-TV links still work without accounts.
- Wheel screen omits the complete challenge configuration; current server-chosen result remains visible. Voting preserves current options and reveal-only totals, without individual votes.
- Added regression coverage to `scripts/security/rls_check.py party`; 92/92 live checks passed. Phone-size public TV challenge, score and reload verified; temporary rooms removed. Basic scan returned no findings. No publishing or unrelated fixes.

## 2026-12-09 — Phase 2: Ruleta → Votaciones → Clasificaciones → Party TV
- Built the four initial versions in the requested order; Games hub lists their real rooms/actions and removes coming-soon entries for these modes.
- Ruleta: eight editable challenges, server-chosen result/player, host confirms +100 or skips, serial/version-protected scoring. Votaciones: custom question queue, one vote each, private choices, reveal/next/end and ties.
- Clasificaciones reads actual host-owned Trivia/Bingo/Ruleta results without merging unlike scores. Party TV lists real screens and has fullscreen + display-only Game Center wheel.
- Game Center flag ON for Party TV only at Full desktop effects; gift box/Jolly flags unchanged. Drawn wheel used for phone/Soft/Minimal/reduced motion or 15 s 3D failure.
- Fixed end-action ambiguity, repeated voting heading, challenge edits being reset by language-resource updates, and custom screen links dropping Button styling. Snapshot results stay server-authoritative.
- 97 unit tests, 57 security checks and complete phone/TV-size browser flow passed; temporary rooms removed. No publication or new Phase 3–5 work.

## 2026-12-09 — Bingo live + RevenueCat configuration corrected
- Christmas Bingo: illustrated private cards, guest code/QR join without accounts, host-paced server draw, called-picture marking, server-verified bingos, ranked winners and big screen. Cards persist on the same browser.
- Games hub now links Trivia/Bingo and lists their real rooms, so existing live games are not incorrectly described as an empty account. Remaining modes stay Coming soon.
- 0018–0019 protect all Bingo data, serialize moves and refuse stale draws, uncalled marks and false claims.
- Long picture names wrap inside phone-sized tiles; Spanish/English complete; effects-aware winner confetti.
- RevenueCat provider is configured, but app integration is pending: corrected entitlement/offering/products and safe key request recorded in memory, roadmap and REVENUECAT_SETUP. No checkout, payment or publication.

## 2026-12-09 — Phase 1 code-complete: 8 invitation designs + minimal admin
- Invitation Studio now has 8 bilingual templates: the original 4 plus Winter Wreath, Candlelight, Snowflakes and Starlight Night. All use the existing readable colour pairs, autosaved draft and explicit Publish flow.
- New designs render immediately for guests, with event details and RSVP available without an extra opening step. Draft persistence and guest rendering were browser-tested for all four at 390×844.
- `/app/admin` is a read-only overview for the owner administrator: real aggregate totals, 20 recent accounts (names/roles, no emails) and 10 recent celebrations. Access is linked from Settings and the desktop sidebar; ordinary accounts see a restricted-access page.
- Migration 0014 grants `admin` only to the owner's existing account and adds the admin-gated `admin_overview()` SECURITY DEFINER RPC. Anonymous and non-admin calls are refused; client role writes remain forbidden.
- Nothing published; joygather.app remains unconnected. Phase 1 is code-complete; real-phone owner verification remains open.

## 2026-12-09 — Jolly turned on; all three scenes verified reachable in the lab
- `spline_jolly` is now **on**: the mascot renders in the bottom-left corner of the White Elephant big screen (verified with a real room, then deleted). `spline_game_center` stays off — no game mode uses it yet, so turning it on would show nothing.
- Verified in `/design` (390×844, headless Chromium): gift box, Game Center and Jolly each report `ready` — but only once their section is scrolled on screen, because scenes mount on demand (mobile performance rule). The "no ready yet" line above the lab is therefore not a failure, just a scene that has not been shown yet.
- Test room `PRUEBA JOLLY TV` created and deleted; no rows left.
- Known pre-existing issue re-confirmed: an English-language browser logs a hydration warning on `/` and `/design` (server renders Spanish, client switches to English). Not caused by this change; recorded for a deliberate fix.

## 2026-12-09 — Games hub (Juegos) is a real page
- `/app/games` no longer uses the placeholder: new `src/features/games` (GamesHubPage + modes.ts) and a `games` i18n namespace (ES/EN).
- The page lists what really exists for this account: White Elephant rooms you host (name, status, join code, gift count → host room) and Secret Santa groups (name, status, exchange date → group). Empty state offers the two real create actions.
- "¿Te han invitado a jugar?" panel links to the existing no-account join screen `/we/join`.
- Unbuilt modes (trivia, bingo, challenge wheel, voting, leaderboards, Party TV) are listed as disabled cards with the "Próximamente" badge and no buttons (`modes.ts` gives them no route; `src/test/games.test.ts` asserts that).
- Dashboard "Juegos" card now opens the hub (`/app/games`) instead of White Elephant directly; its copy mentions both live games.

## 2026-12-09 — Jolly and gift box self-hosted (same method as the Game Center)
- `public/scenes/jolly.html`: exported Jolly scene + our own animations (wave, giftOpen, steal, sad, dance, victory, reset) moving the scene's named pivots. Protocol: in `{channel:'joygather', type:'play'|'reset'|'hello'}`, out `ready` / `animationStart` / `animationEnd` / `reset` / `rejected`; same origin only; at most 2 queued reactions (extra ones rejected as busy).
- `public/scenes/gift-box.html`: exported gift box + our own open/reset (bow lifts, ribbons fall, lid opens, scene's own sparkle burst on "Celebration Trigger"). Same messages and states as before, so `MagicGiftBox` / `GiftReveal` callers (invitation welcome, Secret Santa reveal, cards) are unchanged.
- Gift box and Jolly now accept messages only from our own origin and our own iframe (no longer my.spline.design).
- `/design` lab: Jolly reset button; Jolly ready shown from the real ready event.
- Flags unchanged: `spline_gift_box` on, `spline_game_center` and `spline_jolly` off.

## 2026-12-08 — Spline Game Center + Jolly (integration only)
- New adapters `game-center-protocol.ts` / `jolly-protocol.ts`, components `GameCenterScene` / `JollyScene`, shared `use-spline-frame.ts` (WebGL probe, offscreen unmount, 15 s timeout + Retry, drawn fallback). Gift box protocol unchanged (only an optional lab logging hook added).
- Flags `spline_game_center` and `spline_jolly` (both off).
- `/design` (dev only) now has the Spline lab: all three scenes, a button for every message type, dice/wheel/door inputs, timestamped log of sent/received messages.
- White Elephant big screen: Jolly corner behind `spline_jolly`, reacting to server snapshot changes only (wave/giftOpen/steal/dance/victory); hidden at Minimal; renders nothing on failure.
- Dashboard Juegos card already opened White Elephant (checked; no change needed).

## 2026-12-08 — Mis invitaciones
- Guests with an account can save their invitation and reply from "Mis invitaciones". Migrations 0012–0013 (`claim_invitation`, `invitation_claim_state`, `my_invitations`, `my_rsvp`, `unclaim_invitation`, guest-link protection trigger).
- Dashboard Games and Wish lists cards now open the existing features.

## 2026-12-08 — Phase 1: Magic Christmas Cards
- New Cards section: create/edit/duplicate/delete, autosave + Publish, 12 categories, 4 interactive openings, one private photo, readable colour pairs.
- Shareable no-account link `/c/:token` with share panel and QR; unpublish and regenerate link.
- Migrations 0009–0011; private `magic-card-media` bucket (images only, 5 MB).

## 2026-12-08 — Games for 30+ people
- White Elephant big screen fits 30–40 gift boxes on one 16:9 screen (columns adapt to the gift count, no scrolling).
- Added scripts/scale/scale_30.sql: a self-rolling-back 30-participant test for White Elephant and Secret Santa.

## 2026-12-08 — Phase 1B: White Elephant Live
- Host creates a room (name, budget, players, gifts, steals per gift, turn seconds, final swap, random/manual order) at /app/white-elephant; join code + QR; big-screen link.
- Players join without an account at /we/join (name + code or QR) and play from /we/play/:gameId; private seat key on the device; host can issue a rejoin link per seat.
- Server-authoritative moves (open, steal, final swap) with row lock, turn + version checks; 60 s default timer opens a random box on expiry; pause/resume/skip/end by host.
- Gift description by the opener plus optional photo (private storage, short-lived links for players only).
- 16:9 TV view at /we/screen/:code (turn + timer, board, QR + code while joining). Migration 0008.

## 2026-12-08 — Sharing and Gift Box welcome
- Share panel (WhatsApp, SMS, email, copy, native share, QR) for Secret Santa join links, a "draw is done" message after the draw, and guest invitation links.
- Spline gift box flag turned on; Gift Box invitations open with a personalised welcome and the 3D gift, with Skip and automatic SVG fallback.

## 2026-12-08 — Phase 1A: Invitation Studio, QR, Secret Santa
- Invitation Studio with 4 templates, autosave, publish; guest page renders the published design.
- QR code (PNG download) next to each new guest link.
- Secret Santa groups, join links, exclusions, server-side draw, reveal, wishlists.
- After sign-in, people return to the /app page they tried to open (e.g. a Secret Santa join link).
- Migrations 0005–0007.

## 2026-12-08 — A4/A5
- Celebration Hub, guests, personal invitation links, RSVP, agenda, tasks, co-hosts.
- Guest page `/i/:token`, calendar download, directions.
- Dashboard shows real celebrations; "Crear algo mágico" now opens the create wizard.
- Migrations 0001–0004; security check script; docs/ folder created.

## Earlier
- A3: accounts, profiles, roles, app shell, dashboard, profile & settings.
- Spline gift box behind an off flag; joygather.app link helper.
- Foundation: design system, landing, PWA, ES/EN.

## 2026-12-08 — Spline nested-frame support
- Scene notices are accepted from our iframe or a frame nested inside it (exact Spline origin still required); outgoing messages also reach frames one level inside the iframe.
- Game Center drops duplicate notices with the same event + id + seq (scene now sends via parent and top).
- Pending: scene publisher must replace TARGET_ORIGIN '*' with the exact JoyGather origin; real ready still unverified.

## 2026-12-09 — Game Center scene self-hosted
- New public/scenes/game-center.html loads the exported scene (@splinetool/runtime 1.9.98, pinned CDN) with a JoyGather-written controller implementing protocol 1.1 (ready / animationDone / rejected, seq checks, queue, show/overview/reset, all 12 animations).
- GameCenterScene now points at it and only accepts same-origin replies.

## 2026-12-09 — Memories and notifications (Phase 1)
- Recuerdos: private per-celebration photo albums at /app/memories (host + guests who saved their invitation); JPG/PNG/WebP ≤8 MB in private bucket celebration-memories; author or host deletes.
- Notifications at /app/notifications with bell badge: host gets guest RSVP replies (both token and account paths, via trigger); linked guests get date/place changes; participants get new memories. Users only read/mark their own.
- Tests: 83 unit tests; rollback SQL check (host 2, guest 1, stranger 0 rows); phone-size browser flow (notice shown, mark read, upload, delete). Test celebration deleted. Not yet: push/email notifications, video memories.

## 2026-12-09 — Phase 2: Live Trivia
- Added Live Trivia: host creates (Christmas pack ES/EN + own questions), guests join by code without account, server-scored answers (500 + up to 500 speed bonus), reveal, leaderboard, big screen. Plans/prices recorded for Phase 4 (purchase Coming soon until RevenueCat).

## 2026-12-09 — Fase 4: Planes y pago
- Página /app/plans (Ajustes → Planes) con precios reales de RevenueCat, compra con Web Billing y estado Premium (`joygather_premium`). Clave en secreto `REVENUECAT_WEB_API_KEY` (hoy es de pruebas/Sandbox).

## 2026-12-09 — Server billing controls and Phase 1–3 closeout
- Authenticated RevenueCat verification, current/legacy API support, private short-lived entitlements and database plan gates.
- Plans now uses server-confirmed status, default offering, safe cancellation link when supplied, refresh and honest payment errors; removed promises of unbuilt paid modes from benefits.
- Protected writes refresh verification; explicit Plans notice for Free limits; full TV selector gated without breaking shared screen links.
- Durable photo cleanup jobs and owner retry in Settings; checked individual photo/game deletion failures.
- Fixed initial profile-language persistence race; private UI waits for saved preferences.
- Guest traditions/memories/notifications verified end-to-end; 113 automatic tests. Provider access remains blocked by rejected secret; no publication.


## Historial recuperado del borrador anterior — no son pruebas de esta entrega

## 2026-12-10 — Pantalla grande desde vistas previas
- Trivia (pantalla grande y anfitrión): un fallo de conexión muestra error con Reintentar en vez de «no existe»; prueba `trivia-screen-errors.test.tsx`. Suite 167/167 en 34 archivos.
- Los enlaces de pantalla grande, unirse e invitaciones ya no saltan a joygather.app desde la vista previa embebida (`*.lovableproject.com` y zonas de vista previa de Lovable).
- Pantalla grande: error de conexión con Reintentar separado de «enlace no válido», y aviso cuando muestra el último dato recibido.
- El enlace abre la pantalla en el idioma del anfitrión (`?lang=`).
- Archivos: `src/lib/site.ts`, `src/app/language.tsx`, `src/features/elephant/HostPages.tsx`, `src/features/elephant/ScreenPage.tsx`, `src/locales/{es,en}/elephant.json`, `src/test/we-screen-link.test.tsx`, `src/test/language-param.test.tsx`. 165/165 pruebas, `build OK`.

## 2026-12-10 — Actualización del borrador sobre la versión actual
- Restauradas las correcciones del borrador y combinadas once rutas compartidas con las fases e integraciones nuevas de la aplicación; no se descartó ningún cambio.
- StudioTab conserva el aviso Premium y la verificación de facturación junto al reintento por operación fallida; Agenda conserva el itinerario con IA y White Elephant conserva la limpieza de fotos.
- La configuración común de pruebas aísla la verificación de facturación del servidor sin modificar las tres pruebas restauradas de StudioTab. Suite final: **157/157 pruebas en 31 archivos**; compilación automática `build OK`.

## 2026-12-09 — Corrección de Reintentar en StudioTab (solo borrador)
- Reintentar publicación vuelve a ejecutar `draft.afterSave`, incluido el guardado previo cuando corresponde; autoguardado fallido sin intención de publicación ejecuta solo `draft.flush`.
- Mantiene la intención de publicación fallida al editar; usa el último diseño y evita operaciones simultáneas mediante una guarda inmediata y controles deshabilitados.
- Tres pruebas de componente nuevas; 100 pruebas totales pasan, compilación automática `build OK`. Tres flujos comprobados en Chromium 390×844 con fallos simulados y lectura posterior; datos temporales eliminados y verificados.
- Reutiliza textos ES/EN existentes. Sin cambios de Spline, permisos, migraciones, conexiones o producción; sin publicar ni fusionar.

## 2026-12-09 — Primer lote de cierre de Fase 1, solo borrador
- Guardado serializado de invitaciones/tarjetas, espera al salir/publicar, copia local recuperable, errores y reintento; reintentar publicación repite el paso fallido.
- HostPages confirma la fila eliminada antes de navegar; muestra error al fallar o eliminar cero filas.
- Agenda, tareas y deseos distinguen carga/vacío/error y permiten reintentar lecturas/escrituras. Cero filas ya no se trata como éxito en actualizaciones/eliminaciones afectadas.
- Organizador puede editar grupos abiertos mediante groupSchema/useUpdateGroup, sin cambiar permisos ni restricciones tras sorteo; fechas conservan la zona del grupo.
- Textos nuevos ES/EN; 97 pruebas pasan. Compilación y TypeScript automáticos correctos; flujos reales del borrador y fallos simulados comprobados, datos temporales limpiados.
- Sin cambios de Spline, conexiones, pagos, permisos o migraciones; sin publicar ni fusionar, sin modificar producción.


## 2026-12-10 — White Elephant: bienvenida con Jolly en la sala de espera (borrador drft_01m9g0prmvf5gb2phyy3sdyfk1, sin aceptar ni publicar)
- Sala de espera del invitado (`src/features/elephant/LobbyWelcome.tsx`): Jolly protagonista (~260 px), nombre de la sala, «Ya estás dentro, {nombre}», «El anfitrión dará comienzo en un momento», contador real `jugadores de máximo` y nombres sacados de la foto del servidor, aviso de reconexión real. Sin cuenta atrás, sin botón de empezar.
- Jolly 3D en vivo solo con efectos Full/Soft, flag `spline_jolly` y sin movimiento reducido; saluda (`wave`) una vez por partida y pestaña al recibir `ready` (sessionStorage, no se repite con la consulta de 1,5 s ni al recargar). Botón opcional «Saludar a Jolly» solo cuando la escena está lista; no toca la partida.
- Respaldo: retrato fijo renderizado de la misma escena Jolly (`src/assets/jolly-lobby-poster.webp.asset.json`) para Minimal, movimiento reducido, flag apagado, sin WebGL o tiempo agotado; sin textos técnicos. No se modificaron escenas, HTML ni el controlador compartido.
- Cabecera de invitado compacta (una marca, ES/EN y efectos con área táctil de 44×44 px; sin selector de temporada ni Iniciar sesión) y pie mínimo solo con Privacidad/Términos (`src/app/layouts/GuestFooter.tsx`). Solo rutas /we/join, /we/play, /we/rejoin.
- Al empezar la partida la bienvenida y su escena se desmontan; el juego sigue igual.
- Pruebas: `src/test/we-lobby-greeting.test.ts` (saludo único). Navegador en el backend aislado del borrador con anfitrión de prueba y 5 invitados sin sesión en contextos separados: 390×844 ES, 320 EN (sin desbordar), escritorio con movimiento reducido, sin WebGL, escena bloqueada (timeout 15 s); eventos `ready` → `animationStart/End wave` una sola vez tras 4 consultas, saludo manual, recarga sin repetir, contador 5/6 sincronizado, al empezar: sin escena y solo el jugador en turno con «Abrir» habilitado.
- Límites: el flag apagado sigue la misma rama que Minimal (no se cambió el flag para probarlo); no probado en iPhone real (vista previa privada); capturas en Files `jolly-lobby/`.

- Pulido (mismo borrador): contador «N de M jugadores» / «N of M players» sin plural según N; controles de idioma y efectos de la cabecera de invitado medidos a 44×44 px en una sola fila a 320 px; la bienvenida se reinicia por partida (`key={g.id}`), así una sala nueva en la misma pestaña saluda y la recarga de la misma no repite.

## 2026-12-10 — Cierre web lote 1
- Retorno tras iniciar sesión viaja en `?next=` (login, registro, confirmación por correo, Google) validado por `safeNextPath`; sessionStorage como respaldo. Corrige la pérdida del grupo de Amigo Secreto al confirmar el correo en otra pestaña.
- Documentos vigentes (ROADMAP, PROJECT_CONTEXT, DEVELOPMENT_STATUS, NEXT_SESSION) reescritos con un único estado actual por módulo.
