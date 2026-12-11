# Testing report

## 2026-12-10 — Verificación del pulido final de enlace
- Playwright real, localhost y backend aislado: `/app/games` cargó con sesión de una cuenta temporal propia, clic en «Entrar con un código» abrió `/join` y mostró el formulario; contexto nuevo sin sesión, portada → «Unirme a una fiesta» → `/join`, formulario visible. Sin introducir códigos ni crear salas/plazas.
- Repetición ES: ambos recorridos sin errores de página; capturas `docs/evidence/join-code/{hub-cta,hub-to-join,home-to-join}.png`. Primer intento con idioma predeterminado inglés confirmó ambas navegaciones, pero mostró un aviso de hidratación ES/EN en la portada; no se cambió ese flujo ajeno al ajuste.
- Build automático `build OK` (19:52:18 UTC); no build/typecheck manual ni nuevos tests de href ni repetición ciega de 64 pruebas históricas: resolver y demás flujos sin cambios. No dispositivos físicos, producción, RLS/DB/pagos/escenas ni datos reales. Cuenta temporal de esta verificación eliminada al terminar.

## 2026-12-10 — Acceso por código, borrador 7 (evidencia de esta entrega)
- **64/64 en 8 archivos**: join-resolver (21), join-page (7), guest-path (6), we-screen-link (6), elephant (10), trivia (2), bingo (6), party (6); `bunx vitest run … --maxWorkers=2`. No se repite ni se atribuye aquí la suite histórica completa. Build/TypeScript comprobados por el harness automático (`build OK`), no ejecutados manualmente.
- **Entorno exacto:** `http://localhost:8080` → backend aislado del borrador 7, `http://127.0.0.1:8001` (las llamadas del navegador usan `/_port_8001`). No se enviaron códigos/fixtures a joygather.app. Base de código `4c1a52cf43ce9d4501d5f4a8860cd62f6eae84d7`.
- **Cinco recorridos reales:** anfitrión propio con cuenta crea por UI White Elephant, Trivia, Bingo, Ruleta y Votaciones; cada invitado en contexto nuevo sin JoyGather auth abre Inicio → Unirme a una fiesta → código minúsculo con espacios → ruta pública correcta precargada → nombre → plaza real del ID esperado, visible en su anfitrión. Recarga y nuevo recorrido por /join mantienen una plaza, no duplican el nombre. Relectura final en los cinco: 0 sesiones y 0 solicitudes `/auth/v1`, sin CTA de login ni errores de página. Enlaces directos join?code= siguen llevando a su plaza guardada.
- **Estados reales:** White Elephant de 2 plazas: segundo invitado entra, tercero recibe «llena». En los cinco juegos, anfitrión inicia y luego termina; invitado nuevo es rechazado por el servidor, invitado con plaza válida retoma y recarga antes/después del fin. El resolver no oculta salas finalizadas y no inventa capacidad de Trivia/Bingo/Party. Mensajes de rechazo son los ya existentes («ya empezó/ya comenzó» también tras fin).
- **UI/red:** 320×844, 390×844 y 1440×844 ES/EN; código vacío, malformado y `000000` inexistente con lookup real; controles ≥44 px, sin desbordamiento, sin login en /join. Fallo parcial bg_lookup y timeout de 8 s interceptados explícitamente; error cambia ES→EN sin recarga, reintento vuelve al lookup real. Doble clic, respuesta antigua tras editar/desmontar, carrera entre códigos y JSON malformado están cubiertos por tests.
- **Colisión:** prueba de resolver + navegador con respuestas interceptadas (White Elephant terminado + Bingo en lobby): ambos visibles, ninguna ruta automática, selección explícita → `/bingo/join?code=ABC234`. No colisión real preparada: los anfitriones tienen SELECT/DELETE pero no UPDATE sobre bg_games/pg_games; no se elevó ningún permiso ni se modificó el esquema.
- **Intentos y correcciones:** un test inicial no esperaba el estado asíncrono (act/waitFor corregido); primer navegador usó nombre exacto donde WE lo decora con «(Tú)»; pruebas de estados usaron etiqueta de fin equivocada, «empezó» vs «comenzó», consulta de botón antes de hidratar y estado sin su prefijo de juego. Se corrigieron los scripts y se repitieron los pasos. Se detectó traducción vieja de SSR durante HMR; /join se alineó con las rutas join existentes (ssr:false), repetición ES/EN sin errores. Las capturas guardadas son las que muestran contenido confirmado, no fotogramas de carga de intentos posteriores.
- **Evidencia persistida:** `docs/evidence/join-code/`: formulario ES320/EN390, colisión y red simuladas, WE lleno, reingreso real de los cinco y rechazos tras fin. No son fotos de dispositivos físicos.
- **Limpieza:** 6 salas creadas (incluye primer intento) eliminadas por Data API con sesión normal de su propietario y filtro ID+owner; relectura 0 filas para cada ID. Cuenta propia eliminada vía administración del backend local. No se dirigió ninguna escritura a grupos/salas/cuentas protegidos o producción.
- **Límites:** no QR con cámara real/Safari/TV física, correo/SMTP, acceso externo sin login de Lovable, producción ni pagos; no ronda completa de regalos ni nueva prueba Spline. El borrador externo puede pedir sesión de plataforma y eso no se elude. No equivale a publicar la corrección.

## Historial heredado (no son nuevas pruebas de este lote)

## 2026-12-10 — Landing truthfulness and legal drafts (current draft, not published)
- Frontend/content only: eight built experiences link to existing app entry routes; only conversational Jolly remains coming soon. Free limits: one upcoming celebration, four invitation designs, three Joy AI uses/month. Premium benefits and paused purchases are stated without hardcoded prices.
- Privacy and Terms now render ES/EN legal-review templates dated 2026-12-10, with company/contact/jurisdiction placeholders and one shared review-banner flag. Existing SiteFooter and GuestFooter links work. Provider disclosures include Supabase/Lovable Cloud, AI Gateway/OpenAI, RevenueCat/Stripe, fonts/3D resources and enabled Lovable visitor/click analytics. No legal-compliance claim or unverified immediate file-deletion promise.
- Corrected first-load translation registration and the landing demo/heading language mismatch found during browser verification; Spanish initial rendering is retained.
- Verification: 30 new focused tests; final full suite **289/289 in 49 files** with two workers; automatic preview build OK. Chromium at 390×844 and 1440×1000: ES/EN landing/privacy/terms (12 combinations), no page errors or horizontal overflow; eight CTA destinations, existing login guard, guest/footer legal links, dates and banners checked. These are browser layouts, not physical-device tests; no account/production data or purchases were used.
- Remaining: legal review, replace placeholders and approve the final policy/terms before release. No publication, database/RPC/auth/config/permission/payment changes. /join and common join keys untouched.

## 2026-12-10 — Integración final (borrador aislado; resultados reales)
- Typecheck OK; build de la plataforma OK; Vitest 259/259 (2 workers), incl. 15 nuevas del webhook (cada tipo de evento, Sandbox, TRANSFER, autorización) y 2 de texto de mensajes.
- `RLS_TARGET=local rls_check.py santa-messages`: **30/30** (organizador sin acceso, cola sin nombres, límite 50, moderador-participante excluido de lo propio, 4 aprobaciones concurrentes → 1 ok/3 conflicto, denuncia, HTML/longitud, límite de pendientes, reapertura+nuevo sorteo invalida mensajes viejos). Caso «aprobar mensaje dirigido al moderador» no se ejercitó porque el sorteo no emparejó al moderador-participante como receptor; está cubierto por el filtro y la regla `own` en la misma función.
- Navegador 390×844 (`scripts/e2e/santa_messages.py`): envío ES (bloqueo de etiquetas, «En revisión»), organizador sin cola, moderador aprueba, receptor ve el mensaje con interfaz EN y lo denuncia. Evidencia `docs/evidence/santa-messages/`.
- `scripts/e2e/santa_return.py integ es`: login/registro con confirmación **simulada** en otro contexto vuelve al grupo; 6 `next` hostiles → `/app`.
- Elefante Blanco: TV 1920×1080 con QR y código legibles; 2 invitados sin cuenta (uno con movimiento reducido) entran por `/we/join?code=`, 0 sesiones guardadas, reingreso tras recarga, TV «2 jugadores dentro»; Jolly visible en TV y en la sala. Evidencia `docs/evidence/integration/`. **No** se repitió en este borrador la ronda completa abrir/robar/bloquear/fin (sin cambios en esa lógica; última ronda completa pasó en main).
- Webhook en el servidor local con el secreto ya guardado: Authorization incorrecta → 401; evento Sandbox `INITIAL_PURCHASE` → 200, registrado como `ignore_sandbox` sin tocar Premium; mismo evento repetido → 200 `duplicate`. No se probó un evento de producción real (requiere RevenueCat).
- No probado aquí: Invitaciones/RSVP, Tarjetas y Recuerdos de extremo a extremo (sin cambios en este lote), correo real, teléfono/TV físicos, webhook real de RevenueCat (falta secreto). El escaneo de seguridad de la plataforma no se ejecuta sobre borradores.
- Datos temporales propios (5 cuentas, grupos y una sala) borrados; grupos/salas protegidos no existen en esta base aislada y no se tocaron.

## Pulido de avisos — revisión posterior a 1628832
19/19 tests focalizados (billing-restore 5 con i18next real, billing-server 5, billing-refresh 5, billing-sandbox 4); no sumar 48 anteriores. UI390 ES→EN sin recarga: único error real; mismatch por respuesta RPC simulada ES/EN. Grupo Santa/WE propios creados/leídos/eliminados por UI tras billing no-verificado, sin compras/Premium, sin overflow/pageerror. Pruebas y límites en WEB_RELEASE_CHECKLIST.

## Resultado vigente — borrador 5, solo este lote
- 48/48 tests focalizados en 9 archivos: billing.test, billing-server, billing-sandbox, billing-refresh, billing-restore, santa, santa-edit, guest-path y we-screen-link. Fixtures REST v2 oficiales con IDs inventados, sin recibos falsos. Éxito/Free/pending/error de restauración y enlaces seguros son mocks explícitos.
- Playwright localhost:8080 con backend separado de este borrador, anfitrión temporal propio y dos participantes temporales propios (3 cuentas, contextos independientes). Grupo creado por UI, aviso de sorteo visto y CANCELADO en ES/EN, 390×844 y 1440×1000. Grupos y cuentas temporales eliminados (UI en recorrido completo; último grupo interrumpido por API local restringida a su dueño y nombre); no grupos reales ni sorteo ni mensajes.
- Planes: SDK real mostró dos precios Sandbox del offering; ambos botones compra deshabilitados. Actualización real devuelve no verificado para cuenta nueva (404), no Free confirmado. Sin enlace de gestión inventado, desbordamiento horizontal o errores de página. Guía comprobada ES/EN; capturas tras terminar animación de diálogo.
- Primer script falló por esperar joygather.app en localhost (excepción local intencional); corregido y repetido. Primeras capturas se hicieron durante transición del diálogo; repetidas esperando su final. No defectos del producto demostrados por esos intentos.
- Harness automático build/TS OK, no build/typecheck manual. No reejecutada suite completa histórica; no se usan 223 tests del borrador 4 como evidencia. Sin SMTP, compra/reembolso/cancelación real, TV/teléfono físico ni prueba de Premium producción real. Jolly no reconstruido/reensayado.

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
- Elefante Blanco: variantes **Dado Mágico, Ruleta Mágica, Regalos Misteriosos, Historia Izquierda-Derecha** (solo Premium, también en base de datos); `we_twist` decide en el servidor y pasa/bloquea/intercambia/abre regalos; la pantalla grande muestra el resultado. Este hito es histórico: las pruebas actuales de dado/ruleta aparecen en el estado vigente superior.
- Joy AI: 3 usos/mes Gratis, 30 Premium; cada itinerario usa 1 y se devuelve si falla; saldo visible en el planificador.
- Pantallas de TV: Trivia, Bingo y Party TV sin cabecera del sitio y con texto escalado a 1920×1080 (mínimo ~21 px, sin desplazamiento); Elefante Blanco ya cabía.
- Pruebas: 130 automáticas; comprobaciones SQL con reversión (sorteo/avisos/permisos, variantes, créditos, borrado de cuenta); navegador a 390×844 (portada, exportación, eliminación real de cuenta de prueba, editar/repetir sorteo, bloqueo Premium) y a 1920×1080 (4 pantallas). No publicado.


## 2026-12-09 — RevenueCat API v2 / actual Sandbox checkout
- **127/127** tests, 24 files. Focused billing checks: direct v2, exact project and entitlement, permission failure, new-customer resource_missing treated as Free only after metadata validation, unknown errors rejected; Sandbox-only purchase guard, verification required, duplicate/already-Premium purchase blocked.
- Actual provider: projects and entitlement configuration HTTP 200 with the existing secret. New temporary customer initially returned HTTP 404/type resource_missing/message `Could not find customer ID associated with this project`; app handling corrected and rerun, verified Free and Subscribe enabled.
- Chromium 390×844, temporary authenticated account: Plans showed Sandbox notice, real offering prices; Subscribe opened checkout with SANDBOX badge. Actual Stripe test-card checkout completed and showed «Pago completado». Reload + Refresh subscription showed «Premium activo» with provider expiry; independent server API v2 read confirmed premium:true. Screenshots reviewed.
- Checkout controls reside in nested frames and load after the initial Sandbox heading. Early scripts waited on a top-level input/iframe and missed them; corrected the script and completed checkout. An aborted captcha image request did not prevent the successful test purchase.
- No real charge, owner-account purchase, schema change or publication. The temporary account's app billing cache was removed after verification. Test subscription remains in RevenueCat Sandbox and has a short test expiry; no production subscription was created.
- Not tested: cancellation/restore, actual expiry transition, real devices or production billing. Live checkout is blocked, not merely labelled as Sandbox.

## 2026-12-09 — AI itinerary
- **122/122** tests across 23 files; nine new focused checks: brief validation, exact total duration, invalid durations, UTC time rollover/sort append, full stream consumption, incomplete output, refusal, interrupted stream without automatic replay, and non-host rejection before event/model reads.
- Real authenticated temporary host, Chromium 390×844: created celebration through the five-step wizard; added an existing agenda item; generated an actual 60-minute Spanish itinerary for 12 people aged 8–70 with seated games and dinner; saved the complete proposal; reloaded and read the saved activities plus the untouched original item. No page errors or horizontal overflow. Desktop 1280×1800 checked.
- Second real generation in English, 30 minutes: complete short instructions, five activities, seated options and dinner break; screenshots reviewed of activity list and Add to agenda. No overflow. No second save necessary; Spanish save/readback already covered.
- Initial live response succeeded at the provider but failed local length validation. Schema limits were aligned, concise complete sentences requested, and subsequent real generations succeeded. First automation used incorrect agenda/confirmation button roles; corrected the scripts, not product rules.
- Latest preview check: build OK. Test celebration deleted by captured ID and confirmed no longer accessible. No payments, schema changes or publication.
- Not verified: physical phone, multi-host concurrent generation/save, provider credit/rate-limit failures live (safe states implemented), durable storage of unsaved proposals, automatic creation of game rooms (not part of this feature).

## 2026-12-09 — Phase 3
- Unit: **100/100** (new traditions rules: wish kinds/length, future capsule date, entry limit, exactly 24 doors). Typecheck clean.
- `scripts/security/rls_check.py traditions host guest stranger`: **27/27 PASS** — guest links invitation and participates; stranger/anonymous cannot read, add or delete; author impersonation refused; guests cannot create capsules or edit doors; past opening refused; sealed message unreadable to host and via table; capsule opened after real 8 s wait shows the message and refuses additions; future door locked without preview; past door opens, unprepared door empty, opening persists only for the opener, opened surprise cannot be rewritten; celebration delete cascades.
- Browser 390×844, signed-in temporary host: hang thanks + highlight ornament; create capsule, seal message (count shown, text hidden); create 2020 calendar, prepare day 5 (1 of 24 ready); album shows shared summary; dashboard links; no page errors or overflow. Screenshots reviewed. Celebration deleted.
- Not verified: guest-side browser view of Advent/opened capsules (covered by API checks), photo download on a real phone, physical devices.

## 2026-12-09 — Selected Party TV security finding
- Confirmed the applied `pg_screen` definition contains an explicit exact-code authorization gate, fixed search path and nested field allowlists. Anonymous execution of the internal `pg_snapshot` remains denied; the public display endpoint remains callable only with a valid screen capability.
- `scripts/security/rls_check.py party`: **92/92 PASS**, using two temporary test accounts. New checks in both modes reject null, empty, fabricated, nonhexadecimal, uppercase, truncated, extended, UUID, join-code and seat-key inputs; valid screen capabilities work for both signed-out and unrelated signed-in viewers, exposing only their specific display. Exact top-level/player/round fields checked. Wheel full configuration omitted; voting totals hidden before reveal and exact two-vote totals/current options preserved after reveal. Existing host isolation, scoring, voting and cleanup checks remain passing.
- Browser: headless Chromium, Spanish, 390×844, no account. Created a temporary wheel room through the real service, joined a participant, started/spun using host actions, and opened the actual screen link. Current server-selected challenge and participant appeared; host completion propagated 100 points to the UI and remained after reload. Screenshot reviewed (`/tmp/browser/party-security/scored.png`); no page errors or horizontal overflow. Temporary room deleted by captured ID and its screen capability no longer returned a display.
- Completed basic security recheck returned no findings; it does not include deep analysis or penetration testing. Only the selected Party TV issue was changed. No publication; real-device and whole-app checks remain as previously documented.

## 2026-12-09 — Remaining Phase 2 initial versions
- Unit suite: **97/97 passed**. New tests: exactly eight nonempty wheel challenges; 1–20 polls with 2–8 options; tied/zero-vote winners; 100-point completion; invalid segment rejected; Bingo results keep real ranks without fake scores. Catalogue now has all eight built entries; scene flags test keeps box/Jolly ON and Game Center available for TV.
- `scripts/security/rls_check.py party host stranger`: **57/57 PASS**. Both modes: owner reads, stranger cannot read/control/delete, internal snapshot denied, player/round/vote tables hidden, lobby requires players, duplicate names and late joins denied, fabricated seats denied, stale host moves rejected, screen never exposes seat keys or active codes. Wheel result exactly matches configured challenge, turns cycle through two players, unresolved spin denied, concurrent completion counted once (+100), skip zero. Votes: out-of-range rejected, concurrent choices counted once, own choice only, counts hidden even from host before reveal, exactly two actual votes after reveal, closed/old-poll votes denied, next poll has no old choice. TV/standings owner-only; anon denied; invalid wheel config rejected. Cleanup verifies both rooms gone and four seats invalid.
- Phone-size 390×844, temporary signed-in host + no-account guest: create/edit eight challenges, join Ana, spin and compare host/guest result, complete (+100), second spin/pass (0), reload retains score, end propagates. Two-question voting: add real questions/options, guest votes, locked state, host sees participation count without choices/totals, reveal exact counts, next question, vote/reveal/final finish. Leaderboards shows actual 100 points; TV selector lists both rooms; Games links all four. English join screenshot checked. No overflow or page errors in final run.
- TV 1280×720, software WebGL: self-hosted Game Center actually rendered MagicWheel, reported ready + matching show framing + wheel animationDone for server segment. Screenshot reviewed: real 3D wheel, current challenge and Ana score visible without overlap. Fullscreen enter/exit worked. Reduced-motion context had drawn wheel and no iframe. Blocking scene navigation produced drawn fallback after 15 s while scores stayed visible.
- Corrections during checks: duplicate “Finish” controls caused automation to select manual end before the last-round transition; labelled manual action separately. Removed repeated result heading. Preserved challenge edits through language updates. Fixed TV links to carry Button styles. Security script initially shadowed its result list; fixed and reran with clean exit.
- Every created browser room deleted through its host list. Security rows deleted by captured IDs, owner read-back empty and guest seats invalid. No owner/real data touched; test account lifecycle managed by session tool.
- Not verified: physical phone/TV, real-GPU frame rate, sound, 60-player load. These remain for the final full test round, without stopping the build to ask the owner. Party TV is a manual one-game selector, not automated playlists; only the wheel scene is connected to new game state. No publishing.

## 2026-12-09 — Christmas Bingo (Phase 2)
- Full suite: **91/91** tests passed; 6 Bingo unit tests cover five rows, five columns, both diagonals with free centre, incomplete/repeated marks, 40 stable picture IDs and malformed snapshots. Games availability tests now include Bingo.
- `scripts/security/rls_check.py bingo host stranger`: **28/28 PASS**. Stranger cannot read/control/delete another host's game; player rows inaccessible to anon/host/stranger; internal snapshot RPC denied; valid hashed seats get only their own card, never others' cards/keys; fabricated seats denied. Lobby requires players and rejects duplicate names/late joins; stale host moves rejected; uncalled marks/false claims rejected; exactly 40 unique server draws, no 41st draw. Concurrent distinct marks are retained; concurrent claims award one rank once; second winner gets rank 2. Screen has no seat or active join code. Finished games reject marks.
- Phone-size browser 390×844, signed-in test host + no-account guest: create real room → share code → join Ana → private 5×5 card → start → false claim rejected → host draws → mark top row → confirmed rank 1 visible on guest and host → reload retains card/result → end updates guest. No horizontal overflow or page errors. English join checked.
- Big-screen browser 1280×720: latest picture and confirmed Ana winner rendered; screenshot reviewed. Long picture names initially overflowed a tile due to inherited nowrap; fixed and verified in final screenshots.
- Initial automation clicked already-marked cells and inadvertently toggled them off; corrected the script, not the winning rule. Another initial assertion used “Bingo navideño” for the hub link actually labelled “Bingo”; corrected the selector. Final complete run passed.
- Cleanup: each browser test room removed through its host list, and guest refresh no longer returns its card. Security test room deleted, owner read-back empty and guest seat invalid. No owner/real data touched. Temporary account lifecycle managed by the test-session tool.
- Not yet checked: a physical phone, full 60-player load, automated callers/sound (not built). User's own whole-app test round remains after all phases. No payments or publishing.

## 2026-12-09 — Phase 1 closure: invitation designs + admin
- Full unit suite: 79/79 passed. Targeted tests: 13 passed (`invitations.test.ts`: eight templates, normalization, immediate-details rule; `admin.test.ts`: valid aggregates, malformed/negative counts refused).
- `scripts/security/rls_check.py admin owner ordinary-user`: 6/6 PASS — owner admin reads the overview; all counts are real non-negative integers; ordinary account and anonymous visitor are refused; no emails, drafts, messages or access codes in the response; ordinary account cannot insert its own admin role.
- Browser at 390×844: owner opens Administration from Settings in English; admin totals and Refresh render; ordinary account sees Restricted access; no page errors.
- Browser invitation flow at 390×844 with a temporary test account/celebration/guest: each new design (Winter Wreath, Candlelight, Snowflakes, Starlight Night) selected → autosaved → published → opened through the real guest link without an account. Guest headline, event card and RSVP section appeared; no horizontal overflow. First design retained its selected template and texts after reload. Screenshots reviewed for all four guest designs.
- Cleanup: each temporary celebration was deleted through its owner's session; final read-back returned 0 rows. The temporary test account is removed automatically at turn end.
- Not tested: a physical phone. Earlier unrelated 3D/real-device checks remain as recorded below.

## 2026-12-09 — Three 3D scenes + Jolly on the big screen (headless Chromium, software WebGL)
- `/design` lab at 390×844, each scene scrolled to the middle of the screen: **gift box** `ready` + `state idle`; **Game Center** `ready` (version 1.1, all components listed); **Jolly** `hello` → `ready` (version 1.0, all six animations listed). Status lines read "ready received" for the three.
- First attempt without scrolling showed "no ready yet" for all three and **zero iframes in the DOM** — scenes mount only when their section is on screen (IntersectionObserver in `use-spline-frame.ts`). Scene files themselves served fine (`/scenes/*.html` → 200) and WebGL reported available.
- Big screen with `spline_jolly` on: created a room through the real form (test account), opened its `/we/screen/<code>` at 1280×720 → the Jolly iframe (`/scenes/jolly.html?parentOrigin=…`) is present and the mascot renders in the bottom-left corner without covering the turn text, timer or board (screenshot reviewed).
- Cleanup: room deleted from its own screen ("Eliminar partida" → confirm); it no longer appears in the list. Test account is removed when the turn ends.
- Unit tests: 70 passed (the flags test now asserts gift box + Jolly on, Game Center off).
- Re-confirmed pre-existing: hydration warning on `/` and `/design` in an English browser (`/app/games` clean).

## 2026-12-09 — Games hub `/app/games` (headless Chromium, 390×844, test account)
- Unit tests: 70 passed (`src/test/games.test.ts`: only the two built games are actionable; every coming-soon mode has no route; the catalogue is not lost or duplicated).
- Empty state (new account, no games): heading, three real actions, join panel and six disabled "Próximamente" mode cards rendered; no console errors. The old "Aún no hay juegos / Próximamente" placeholder is gone.
- Populated: created a White Elephant room and a Secret Santa group through their real forms → both appeared in the hub with status badge, join code and gift count / exchange note; the empty state disappeared.
- Cleanup: deleted both from their own screens; the hub returned to the empty state and neither name appeared again. No test rows left.
- English: same page in EN (title, join panel, COMING SOON badges, room still listed).
- Layout fixes after the first screenshot review: section headings no longer squeezed by their + button, card titles no longer truncated by the status badge, join card text stacked above its button, duplicate join action removed from the empty state.
- Not tested: real phone, dashboard card click-through on a device, and the hub with games the account only participates in (Secret Santa membership is RLS-filtered and was not exercised).

## 2026-12-09 — Jolly + gift box self-hosted (headless Chromium, software WebGL, 390×844)
- Scene inspection: all Jolly pivots used exist (Body/Head/Arm/Leg/Ear/Brow/Trunk 1–3/Tail/Scarf pivots, Gift Box, Gift Lid Pivot, Gift Glow, Confetti 0–15); `missing: []` in the ready message. Gift box: Gift Rig, Lid Pivot, Bow, 4 Ribbon pivots, Interior Glow, Halo Ring exist; "Celebration Trigger" has a mouseDown event that emits the scene's particle burst.
- Jolly lab log: hello → ready (0.85 s) → for each of wave, giftOpen, steal, sad, dance, victory: animationStart + animationEnd (2.0–2.8 s each) → reset acknowledged. Screenshots taken mid-animation of each; all visibly moved as intended; confetti visible in victory.
- Gift box lab log: ready → idle → open → opening → celebration → open (≈4 s) → Wrap again → resetting → idle.
- Full guest flow on `/i/:token` (Gift Box template): greeting outside the 3D, box ready in <1 s, Open gift → box opens → invitation appears. Used a temporary celebration with a dummy owner id (no real account), deleted afterwards; verified 0 rows left.
- Seen not working / dropped: the scene's "Glow Beam" meshes render as opaque grey cones, so they are kept hidden. The Spline particle objects do not show by just making them visible.
- Not tested: real phone, real TV, Jolly on the White Elephant TV with the flag on, reduced-motion mode visually (code shortens every animation to ≤150 ms and skips confetti/particles).
- Unit tests: 67 passed.

## 2026-12-08 — Spline Game Center + Jolly
Unit tests: 66 passed (adds flags off, seq strictly increasing / hello without seq, payload range checks, origin+source+channel checks, Jolly defensive parsing, server-state → Jolly reaction mapping).
Browser lab `/design`, 390×844 headless Chromium with software WebGL (WebGL reported available). All three iframes loaded. Waited > 15 s each. **No message of any kind was received from any of the three scenes** (gift box, Game Center, Jolly) — log contained only our own sent messages:
```
[gc] sent https://my.spline.design {"channel":"joygather","type":"hello","id":"gc-1"}
[gc] sent https://my.spline.design {"channel":"joygather","type":"hello","id":"gc-2"}
```
Dice was correctly not sent while the scene was not ready. The published viewer pages (my.spline.design) contain no message listener or postMessage call in their HTML and no "joygather" string; the controller code is either inside the compressed scene file or not executed by the public viewer. Most likely cause: the Spline public viewer does not run the custom postMessage code, or it posts to a frame other than our page. Needs verification on a real phone with the lab.
Not tested: Jolly on the TV with the flag on (flag off; mapping unit-tested only), real devices. Pre-existing: an English-language browser shows a hydration warning on `/` and `/design` (server Spanish vs client English) — not caused by this change.

## 2026-12-08 — Mis invitaciones
`scripts/security/rls_check.py myinv A B` — 15/15 PASS: host cannot attach a guest to another account (insert or update); signed-out and invented links cannot save; guest saves own; another account cannot take it, see it, answer for it or remove it; answer recorded; revoked link offers no save; guest removes it; test celebration deleted.
Browser 390×844 (Spanish, separate host/guest test accounts): open link signed in → save → "Ver mis invitaciones" → answer Sí → status "Asistiré"; no horizontal scroll. Test data deleted. Two more temporary test accounts were created for this (4 total remain).

## 2026-12-08 — Magic Christmas Cards
Unit tests: 60 passed (adds 15 card rules: 12 categories, 4 openings, champagne-on-ivory refused, markup/control characters stripped, photo type/5 MB limit, video refused).

`scripts/security/rls_check.py cards A B` (2 temporary test accounts) — 21/21 PASS: B cannot read A's drafts or call save/publish/regenerate/unpublish/delete on them; owner cannot write the published version directly; link registry unreadable; anonymous visitors cannot read cards or publish; link shows only the published version, never the draft or another card; regenerate refuses the old link; unpublish refuses the link and clears the shared version; invented token refused; cannot attach another user's photo path. `setup` + `verify` celebration checks re-run: all PASS.
Photo privacy (direct storage requests): public URL, signed-out, and other-account requests refused; owner allowed.

Browser (390×844, Spanish, signed-in test account + separate signed-out browser): create card, edit fields, category, upload photo, autosave survives reload, publish → share dialog with QR, recipient opens each of the 4 openings (gift box: 3D scene did not report ready in the test browser, backup gift appeared after the 15 s timeout and opened), photo shown, CTA shown, no horizontal scroll, draft text not leaked; duplicate; regenerate (old link refused); unpublish (link refused). Snow globe was rendering tiny — fixed and re-checked. Test cards and photos deleted afterwards.
Not tested: real phones, the 3D gift opening end-to-end, phone share apps / QR scan, English walkthrough of cards (strings reviewed only). The 2 temporary test sign-in accounts remain (I can't remove accounts from here).

## 2026-12-08 — Test data cleanup
- Deleted 2 leftover White Elephant test photos from the private `we-photos` bucket (their test games were already gone).
- Test host accounts: none found — only the owner's account exists in auth; nothing deleted there.
- Read-only check after cleanup: we-photos 0 objects, 1 account (owner), 0 games, 0 players, 0 celebrations, 0 Secret Santa groups.

## 2026-12-08 — 30-participant scale test
`scripts/scale/scale_30.sql` on the live backend (all rows rolled back automatically):
- White Elephant, 30 players / 35 gifts: 31st join refused (full), out-of-turn and stale moves refused, full game with 30 steals, 11 gifts locked at 2 steals, steal of a locked gift refused, final swap on a locked gift refused, final swap ok, every player ends with exactly one gift; whole game ~120 ms server time; player snapshot ~24 KB.
- Secret Santa, 30 participants / 15 couple exclusions: check ok, 50 draws computed in ~0.9 s, draw saved 30 assignments, nobody drew themselves, 30 distinct givers and receivers, no excluded pair drawn. Impossible setup (one person excluded from all 29) detected and nothing saved.
- Browser: TV view 1920×1080 with 30 players / 35 gifts shows all boxes with owner, no scrolling; phone 390×844 player view has no horizontal overflow (board scrolls vertically). Temporary game deleted.
- Not tested: 30 real phones polling at once; 30 real Secret Santa accounts through the UI.

## 2026-12-08 — White Elephant Live
Unit tests: 45 passed (adds 10 for the rule mirror — turn, locked, no steal-back, own/wrapped, paused, final swap, clock offset/paused timer — and create-form defaults/limits).

`scripts/security/rls_check.py elephant A B` (live backend, 2 temporary host accounts, 4 + 2 account-less players) — 58/58 PASS: full 4-player game with a steal chain, lock after 2 steals, steal of locked gift refused, immediate steal-back refused, out-of-turn / made-up key / stale or duplicate moves refused, 15 s timer expiry opening a random box, disconnect shown to host and reconnect to the same seat, host rejoin link revoking the old key, pause blocks moves, final swap (locked refused, only seat 1, gifts exchanged), every player ends with one gift, no moves after end; big screen gets no history/codes; another room's players and host cannot read or change this room; we_players/we_gifts/we_events unreadable directly by host or anonymous. `setup` mode re-run: 18/18 PASS.

Browser (host 1280 desktop signed in, big screen 1920×1080, 4 phones 390×844 in separate sessions, Spanish): room created, 4 players joined by code, screen showed QR + code then hid it at start, open/steal/steal chain via buttons (disabled with reason when not allowed), a player reloaded mid-turn and kept the seat, description + photo saved, final swap, summary on all phones, host and screen "Fin del juego". Test rows removed (one test photo file remains in storage).
Not checked: real phones, QR scanning, more than 6 players, many simultaneous rooms.

## 2026-12-08 — Sharing and Gift Box welcome
Unit tests: 35 passed (adds share-link encoding: wa.me, sms:, mailto:, no duplicated link, unset facts dropped; flag now on).

Browser (390×844, Spanish, temporary test accounts and test rows, removed afterwards):
- Secret Santa organizer: share panel visible; WhatsApp text = group name, budget 20–40 US$, exchange date, deadline and join link only; SMS and email links prefilled; QR shown with PNG download.
- Drawn group: "Avisa que el sorteo está hecho" message contains only the group link, no names; invite panel hidden.
- Guest link dialog: WhatsApp message with guest first name, celebration title and the one-time `/i/` link; QR still shown.
- `/i/:token` with Gift Box design: "Te damos la bienvenida, Ana QA — Cena QA Navidad" above the gift; Saltar reveals the invitation; the 3D scene did not report ready in the test browser, so the error + Reintentar + SVG gift fallback appeared, and tapping it revealed the invitation. No page errors.

Not tested: the real Spline scene opening end-to-end (ready/open messages never arrived in the sandbox browser), WhatsApp/SMS/email apps opening on a real phone, native share sheet (not available in headless Chromium), physical QR scan.

## 2026-12-08 — Invitation Studio, QR, Secret Santa
Unit tests: 30 passed (adds design normalisation/contrast rules and Secret Santa budget/deadline rules).

`scripts/security/rls_check.py` (setup + verify with 2 accounts, `santa` mode with 4 accounts) against the live backend — all PASS:
- Previous 18 celebration/guest/token checks still pass, plus: B cannot read or write A's invitation design; guests get the published design, never the draft.
- Secret Santa: signed-out visitor can't join; organizer can't fake "drawn"; participants can't add exclusions or run the draw; 3 people + 1 exclusion detected as impossible before the draw and the draw saves nothing; nobody can write assignments directly; successful draw: each participant reads exactly one assignment (their own), nobody draws themselves, everyone receives exactly one; organizer reads zero assignments and can't see wishlists; only the giver reads the receiver's wishlist; draw can't be repeated; no joining/leaving after the draw.
- Found and fixed during testing: organizers could change a group's status by hand (default table privileges); now blocked by a trigger.

Browser (390×844, Spanish): Studio template switch → autosave → reload keeps draft → publish → new guest link with QR + PNG download → guest sees Golden Ticket with headline and name. Secret Santa: Juegos → create group (budget rule error shown) → join myself → wishlist item → exclusion → "impossible" message → remove → check OK → draw → "3 de 3" → gift reveal shows another participant. No page errors.

Not tested: draw algorithm on larger groups (only 3-person live draws; a 7-person stress test couldn't run because the matching function is locked from direct calls), QR scanning with a real phone, Spline reveal (flag off), email delivery.

## 2026-12-08 — A4/A5 Celebration Hub, guests, RSVP
Unit tests (`npx vitest run`): 24 passed (time-zone conversion, .ics, RSVP totals, form rules, auth, Spline protocol, site URLs).

Security checks — `scripts/security/rls_check.py` against the live backend with two temporary accounts and the public key:
| Check | Result |
|---|---|
| User B cannot read A's celebration / guests / responses | PASS |
| User B cannot edit A's celebration, create links for A's guests, or add itself as cohost | PASS |
| Token table unreadable even by the host; anonymous visitor cannot read celebrations | PASS |
| Token for guest X returns only X; never guest Y's name or reply | PASS |
| Plus-ones clamped to allowance (9 → 1); made-up token rejected | PASS |
| Old link rejected after regenerate; revoked link rejected (read + RSVP) | PASS |
| Expired link rejected (read + RSVP) | PASS |

The checks found and fixed three backend issues before passing: slug default permission, owner unable to see a just-created celebration, and an ambiguous column in `guest_link_status`.

Browser (390×844, Spanish): create celebration via wizard → add guest → create link → agenda item → open `/i/<token>` signed out → envelope → .ics (DTSTART 2027-12-25T00:00Z for 19:00 New York) → RSVP → thanks + signup CTA → invalid token page → host sees "Asistirá" + dietary note → dashboard countdown → delete. No page errors.

Not tested: Google sign-in, real email delivery, offline mode (published app only), Lighthouse scores, rate limit 21st call (logic reviewed, not exercised).

## 2026-12-09 — Game Center self-hosted (headless Chromium, software WebGL)
- ready received in /design lab at 390×844; dice 4 → animationDone.
- Screenshots confirmed dice faces 1,2,4,6 on top, wheel segments 0–3 = red, white, green, gold under the pointer, door 2 opens, show framing for dice/wheel/doors, overview fits portrait.
- All 9 simple animations + reset completed with animationDone; invalid dice 9 rejected.
- Not tested: real phones/TV, Jolly scene (still on public viewer, no controller), flag still OFF.

## 2026-12-09 — Memories and notifications (Phase 1)
- Recuerdos: private per-celebration photo albums at /app/memories (host + guests who saved their invitation); JPG/PNG/WebP ≤8 MB in private bucket celebration-memories; author or host deletes.
- Notifications at /app/notifications with bell badge: host gets guest RSVP replies (both token and account paths, via trigger); linked guests get date/place changes; participants get new memories. Users only read/mark their own.
- Tests: 83 unit tests; rollback SQL check (host 2, guest 1, stranger 0 rows); phone-size browser flow (notice shown, mark read, upload, delete). Test celebration deleted. Not yet: push/email notifications, video memories.

## 2026-12-09 — Phase 2: Live Trivia
- 85/85 unit tests. Browser 390×844: host created 2-question trivia, guest joined by code, right answer auto-revealed (+967), wrong answer, final leaderboard. Test game deleted; one temporary test account added.

## Fase 4 — Planes (2026-12-09)
- 390×844 con la cuenta de la dueña: precios $4.99/mes y $29.99/año cargados desde RevenueCat; "Suscribirme" abre el pago de RevenueCat (modo SANDBOX). No se completó un pago. Pruebas unitarias billing 2/2.

## 2026-12-09 — Current closeout
- Full unit suite: **113/113** (20 files), including entitlement identifier, exact expiry, invalid response, API v1/v2 fallback, permission failure and initial language preference regression.
- Live security script: party **92/92**, core setup **18/18** + expiration/cleanup **3/3**, billing **18/18**, Premium fixture **10/10**. Billing 18 checks repeated with expired entitlement and stale verification; no permanent entitlement granted. Fixtures are explicitly synthetic.
- Browser 390×844, two actual temporary authenticated accounts: guest claims host invitation, adds/selects wish, seals a message (hidden), sees it after actual 20-second deadline and automatic refresh; opens a past-date Advent surprise, reload retains it; uploads and sees PNG, deletes it, uploads again; host reads new-memory notification and marks it read.
- Deleted test celebration via real backend; owner Settings retry completed durable cleanup; guest's authorized storage read returned zero objects. No existing owner data touched.
- Real wizard: first future celebration created, second denied with Plans link; Premium draft preview works but publication is denied for Free. ES/EN Plans and pressed language selector checked; no horizontal overflow. Initial language race was reproduced, corrected, and same wizard re-run passed.
- Real RevenueCat offerings still load $4.99/month and $29.99/year. Secret verification received HTTP 403 from both API versions; warning shown and Subscribe disabled. **No successful purchase, cancellation or actual provider Premium activation was tested.**
- Real-phone/TV/GPU, camera QR scanning, native sharing, offline after publish, high concurrency and native store submission remain outstanding. Tests above do not certify all older optional gaps as implemented.


## Historial recuperado del borrador anterior — no son pruebas de esta entrega

## 2026-12-10 — Pantalla grande White Elephant
- Trivia (pantalla grande y anfitrión): un fallo de conexión muestra error con Reintentar en vez de «no existe»; prueba `trivia-screen-errors.test.tsx`. Suite 167/167 en 34 archivos.
- **Causa:** no reproducida desde la grabación del iPhone (sin URL completa ni red). Confirmado en código y prueba: `isPreviewHost` solo aceptaba `*.lovable.app`, localhost y 127.0.0.1, pero la vista previa embebida de Lovable también se sirve desde `*.lovableproject.com` (zona ya listada en `previewAuthStorage.ts`); ahí `publicUrl` devolvía `https://joygather.app`, que consulta producción, donde el código de pantalla del borrador no existe → «This big-screen link isn't valid.». Es la explicación más probable, no confirmada en el teléfono.
- Nuevas pruebas: `we-screen-link.test.tsx` (origen en `*.lovableproject.com`/draft `lovable.app`, rechazo de hosts parecidos, lectura solo por `we_screen` con el código, nulo → «no válido», HTTP 503 → Reintentar y reintento correcto, refresco fallido → aviso de dato antiguo) y `language-param.test.tsx` (`?lang=en` sin sobrescribir el idioma guardado; valor no admitido ignorado). Pertinentes 31/31; suite completa **165/165 en 33 archivos**; compilación automática `build OK`.
- Chromium (localhost del borrador, backend propio del borrador) con partida real: anfitrión 390×844 con cuenta temporal → botón «Abrir pantalla grande» abre `http://localhost:8080/we/screen/<código>?lang=es` en pestaña nueva; TV 1280×720 en contexto sin sesión muestra sala, «0 jugadores dentro» → dos jugadores anónimos (Ana, Luis) se unen → «2 jugadores dentro» → Empezar → «Turno de…» → Pausar → «Pausado por el anfitrión». 503 simulado en `we_screen`: aviso «Sin conexión» y Reintentar recupera; 503 en la primera carga: mensaje de error con Reintentar (no «no válido») y recupera; `?lang=en` muestra «Paused by the host»; código inexistente muestra «This big-screen link isn't valid.». Capturas revisadas.
- No probado: iPhone físico/Safari, la vista embebida del editor (`*.lovableproject.com`) en navegador real y una TV física. Limitación: una TV abriendo la URL de vista previa del borrador puede necesitar sesión de Lovable para ver la vista previa; eso es de la plataforma, no de la app.
- Limpieza por IDs: 4 partidas temporales (`f7043854…`, `5ad929c2…`, `15ee41d3…`, `347563bf…`; tres de intentos de script fallidos por selectores/idioma del navegador) y sus jugadores, y la cuenta temporal `6e4f5833…`; lectura confirma 0/0/0.

## 2026-12-10 — Reconciliación del borrador con la aplicación actual
- Restauración automática de 20 rutas exclusivas del borrador y combinación manual de 11 rutas compartidas. Verificación final: `dropped: []`; las once rutas quedan en `needs_review` por ser combinaciones manuales y fueron revisadas una a una.
- Primera suite combinada: **155 aprobadas, 2 fallidas**. Ambas eran pruebas de StudioTab: la nueva verificación de facturación del servidor se ejecutaba antes del envío simulado de publicación. Se añadió en `src/test/setup.ts` un doble parcial de `refreshBilling`; las pruebas restauradas quedaron byte a byte iguales y no se cambió la regla de publicación ni se debilitó una aserción.
- Repetición centrada: **3/3** pruebas de StudioTab. Suite completa final: **157/157 pruebas en 31/31 archivos**, `bunx vitest run --maxWorkers=2`. StudioTab muestra avisos de `useRouter` por ejecutar el hook real fuera de un router; no son fallos. Los demás mensajes son errores simulados deliberadamente por pruebas de facturación e itinerario.
- Compilación automática posterior a la combinación: `build OK`. No se repitieron flujos físicos, pagos, RPCs ni seguridad en esta reconciliación; no se publicó ni fusionó.

## 2026-12-09 — StudioTab: reintento según operación fallida
- Reproducción antes de corregir: `studio-publish-retry.test.tsx`, **2 fallos y 1 éxito**; tras corregir: **3/3 pasan**. Guardado correcto + publicación fallida conserva la intención tras editar, guarda/publica el último diseño y no duplica envíos por clics repetidos; guardado previo fallido impide publicar y Reintentar ejecuta guardado → publicación; autoguardado fallido reintenta solo guardado.
- Pruebas pertinentes: `bunx vitest run src/test/studio-publish-retry.test.tsx src/test/card-publish-retry.test.tsx src/test/ordered-draft.test.ts src/test/use-ordered-draft.test.tsx --maxWorkers=2`: **15/15** en 4 archivos.
- Suite completa: `bunx vitest run --maxWorkers=2`: **100/100** en **18 archivos**. Compilación automática: último registro `build OK` (03:13:04 UTC); no se ejecutó compilación ni TypeScript manualmente.
- Chromium **390×844**, usuario real temporal de este borrador, escritura real con fallos **400 simulados**: (1) guardado correcto y publicación fallida → editar → reintento publica el diseño final; recarga confirma título y estado Publicada; (2) guardado previo fallido → ninguna publicación hasta Reintentar → guardado y una publicación; (3) autoguardado fallido → dos intentos de guardado y ninguna publicación → recarga conserva el nuevo borrador con cambios sin publicar. Capturas revisadas; **0 errores de ejecución**.
- El primer recorrido completó los dos primeros casos y se detuvo por un selector con texto incorrecto en el tercero; se corrigió el selector y se repitió el recorrido completo con éxito. No era un fallo de la aplicación.
- Limpieza local: dos celebraciones de prueba, sus invitaciones y una cuenta temporal eliminadas; lectura confirma **0 celebraciones, 0 invitaciones y 0 cuentas** para sus IDs. El primer intento de limpieza con psql no tenía permiso de eliminación; se completó mediante la administración local sin cambiar permisos.
- **Pendiente:** teléfono físico/Safari, edición simultánea en varias pestañas y entorno publicado no comprobados. Pruebas del componente usan respuestas simuladas y el navegador usa fallos simulados sobre escrituras reales del borrador. Sin publicación, fusión ni cambios en producción.

## 2026-12-09 — Cierre Fase 1, lote 1 (solo datos de este borrador)
- `bunx vitest run --maxWorkers=2`: **97/97 pruebas**, **17/17 archivos**. 27 pruebas nuevas sobre orden y respuestas antiguas, salida antes del debounce, recuperación local, publicación/reintento, eliminación confirmada, errores/cero filas y editor de grupo.
- Compilación + TypeScript: comprobados con los registros automáticos del entorno, último estado `build OK`. No se ejecutó manualmente un build de publicación ni un typecheck adicional; no se publicó.
- Chromium 390×844, cuenta de prueba real: crear celebración, cambiar título y salir inmediatamente del estudio a Agenda; al volver aparece el último cambio. Publicación inmediata de invitación confirmada por la pantalla.
- Tarjeta: cambio + navegación inmediata conserva título; guardar falla → salida bloqueada; recarga conserva copia local; reintento guarda. Respuesta lenta del primer título → escritura del último título → publicación: receptor ve **Tarjeta final ordenada**. El botón Reintentar repite el flujo de publicación si falla el guardado previo o la publicación (2 pruebas de editor).
- Agenda: lectura 503 no aparece como vacío; reintento carga. Eliminación 503 conserva actividad; reintento la borra.
- Tareas: carga pendiente visible; lectura 503 muestra error en inglés; reintento recupera. Actualización 503 deja casilla sin marcar; reintento marca y se lee de vuelta. Eliminación fallida conserva tarea; reintento borra.
- Deseos: participante real añade deseo; eliminación 503 conserva deseo; reintento lo borra. Lectura fallida y vacío real diferenciados en ES y EN; capturas revisadas.
- Grupo: crear → editar nombre, presupuesto 0–25 y fecha/zona New York → guardar → recargar conserva valores. Fallo PATCH conserva formulario; reintento guarda. Editor EN revisado a 1280×900. Pruebas de UI niegan edición tras sorteo y a no organizadores; reglas de presupuesto/plazo y conversión horaria pasan.
- White Elephant: crear sala → eliminación 503 conserva pantalla/error; respuesta sin fila conserva pantalla/error; eliminación confirmada navega y desaparece del listado.
- Limpieza: eliminadas la tarjeta (también con cambio pendiente, sin recreación al recargar), celebración, grupo, participante/deseo y sala creados en esta sesión. Consultas de lectura locales confirman 0 filas para los IDs de prueba. Eliminada la cuenta temporal por la administración local; lectura local confirma 0 cuentas con su ID. No se tocaron otros datos.
- Sin errores de ejecución en los flujos completados. Algunos primeros scripts fallaron por selectores de prueba o por no esperar la navegación; se corregieron y se repitieron los pasos afectados. Las respuestas 503 anteriores fueron simuladas, no incidentes del servicio.
- **Pendiente:** teléfono físico/Safari, cierre forzado de navegador o sistema sin aviso, varias pestañas editando el mismo diseño, sorteo real multiusuario y suite RLS no repetidos en esta sesión (no se cambiaron permisos/RPCs). No se verificó un despliegue publicado ni las escenas de Spline, fuera de este lote.


## 2026-12-10 — White Elephant: bienvenida con Jolly en la sala de espera (borrador drft_01m9g0prmvf5gb2phyy3sdyfk1, sin aceptar ni publicar)
- Sala de espera del invitado (`src/features/elephant/LobbyWelcome.tsx`): Jolly protagonista (~260 px), nombre de la sala, «Ya estás dentro, {nombre}», «El anfitrión dará comienzo en un momento», contador real `jugadores de máximo` y nombres sacados de la foto del servidor, aviso de reconexión real. Sin cuenta atrás, sin botón de empezar.
- Jolly 3D en vivo solo con efectos Full/Soft, flag `spline_jolly` y sin movimiento reducido; saluda (`wave`) una vez por partida y pestaña al recibir `ready` (sessionStorage, no se repite con la consulta de 1,5 s ni al recargar). Botón opcional «Saludar a Jolly» solo cuando la escena está lista; no toca la partida.
- Respaldo: retrato fijo renderizado de la misma escena Jolly (`src/assets/jolly-lobby-poster.webp.asset.json`) para Minimal, movimiento reducido, flag apagado, sin WebGL o tiempo agotado; sin textos técnicos. No se modificaron escenas, HTML ni el controlador compartido.
- Cabecera de invitado compacta (una marca, ES/EN y efectos con área táctil de 44×44 px; sin selector de temporada ni Iniciar sesión) y pie mínimo solo con Privacidad/Términos (`src/app/layouts/GuestFooter.tsx`). Solo rutas /we/join, /we/play, /we/rejoin.
- Al empezar la partida la bienvenida y su escena se desmontan; el juego sigue igual.
- Pruebas: `src/test/we-lobby-greeting.test.ts` (saludo único). Navegador en el backend aislado del borrador con anfitrión de prueba y 5 invitados sin sesión en contextos separados: 390×844 ES, 320 EN (sin desbordar), escritorio con movimiento reducido, sin WebGL, escena bloqueada (timeout 15 s); eventos `ready` → `animationStart/End wave` una sola vez tras 4 consultas, saludo manual, recarga sin repetir, contador 5/6 sincronizado, al empezar: sin escena y solo el jugador en turno con «Abrir» habilitado.
- Límites: el flag apagado sigue la misma rama que Minimal (no se cambió el flag para probarlo); no probado en iPhone real (vista previa privada); capturas en Files `jolly-lobby/`.

- Pulido (mismo borrador): contador «N de M jugadores» / «N of M players» sin plural según N; controles de idioma y efectos de la cabecera de invitado medidos a 44×44 px en una sola fila a 320 px; la bienvenida se reinicia por partida (`key={g.id}`), así una sala nueva en la misma pestaña saluda y la recarga de la misma no repite.
