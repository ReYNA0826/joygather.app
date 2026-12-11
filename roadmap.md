# Roadmap
- [x] Current request: truthful ES/EN landing, working experience entry links, Free limits and paused Premium checkout copy.
- [x] Current request: bilingual Privacy and Terms draft templates, footer links, full Vitest suite and public-page checks; no backend changes or publication.
- [x] Nueva confirmación Reyna: verificar QR público sin registro; eliminar llamada a autenticación de la cabecera invitada, sin cambiar permisos.
- [x] Primera pasada visual: Inicio, AppShell, Juegos y anfitrión Elefante Blanco; ES/EN, móvil/escritorio, contraste y documentación.
- [x] Aclaración Reyna: verificar QR anfitrión/TV sin sesión, ruta pública, reingreso/aislamiento y barrera Lovable por separado.
- [x] Aclaración Reyna: Jolly con saludo lobby y cola acotada hasta ready, sin duplicados/reduced motion; entradas/apertura/robo/bloqueo/final reales y documentación.
- [x] Current draft: reconcile previous fixes with current main, preserving all main migration files unchanged.
- [x] Current draft: integrate server-decided White Elephant dice/wheel animations, honest mystery/story result, mobile/effects fallback.
- [x] Current draft: isolated classic/variant games, adapter tests, TV/mobile browser checks and current status documentation; no publish/accept/refresh.
- [x] Current request 2026-12-09: account export and deletion, including private files and subscription warning
- [x] Current request: celebration cover upload
- [x] Current request: Secret Santa editing/redraw and automatic in-app notices
- [x] Current request: Elephant Magic Dice, Magic Wheel, Mystery Gifts, Left Right Story
- [x] Current request: Joy AI credits: Free 3, Premium 30 per month
- [x] Current request: all game screens at 1920×1080, phone flows, tests and truthful docs; no publication
- [x] RevenueCat permission recheck: API v2 verification, verified Free for new customer, Sandbox-only Subscribe, actual test purchase and server-confirmed Premium after reload; 127 tests passed, no publication.
- [x] Current request: host AI itinerary — authenticated generation, bilingual agenda integration, 9 focused tests / 122 full-suite tests, mobile end-to-end generation/save/reload and status docs; not published.
- [x] Foundation, design system, landing page
- [x] Lovable Cloud on
- [x] A3: accounts, profiles, roles, app shell, dashboard, profile & settings
- [x] A4/A5: Celebration Hub, guests, token RSVP, guest page, dashboard
- [x] Invitation Studio (8 templates), guest QR codes, Secret Santa
- [x] Magic Cards: implement, verify owner/guest isolation and full editor/share/revoke flow; update status docs.
- [x] Clarified Christmas Cards MVP: 12 categories, duplicate, 4 openings (GiftReveal/envelope/globe/flip), photo only, Studio color pairs, unpublish/regenerate, reveal confetti; verify all four on phone. No later-phase work this session.
- [x] Spline Game Center + Jolly adapters, /design lab, TV Jolly corner; scenes self-hosted and verified in preview
- [x] Mis invitaciones: save from personal link, list, answer, remove (migrations 0012–0013)
- [x] Games hub /app/games: real rooms + groups + join-by-code; unbuilt modes as disabled Próximamente cards
- [x] Close Phase 1: eight invitation templates total; draft/publish/guest rendering verified for all four new designs
- [x] Close Phase 1: read-only admin overview, owner-only role, non-admin/anon security checks (migration 0014)
- [x] Memories albums + in-app notifications (migrations 0015–0016)
- Owner decision: build all phases, then one full owner test round and fixes.
- [x] Phase 2: Trivia live (migration 0017, /app/trivia, /trivia/join|play|screen)
- [x] Phase 2: Christmas Bingo — private cards, server draw/claims, host/guest/screen, ES/EN, phone-size flow + security checks and docs
- [x] Phase 2: Challenge Wheel — build, phone-size test, security and docs
- [x] Phase 2: Voting — build, phone-size test, security and docs
- [x] Phase 2: Leaderboards — real results only, phone-size test and docs
- [x] Phase 2: Party TV — live screen selector + Game Center 3D, phone/TV-size checks and docs
- [x] Phase 3: Wish Tree — collaborative wishes/thanks, private celebration participants, interactive ornaments, phone/security checks
- [x] Phase 3: Time Capsule — shared contributions, server-enforced future opening, phone/security checks
- [x] Phase 3: shared albums — extend existing Memories with photo viewing/download and refresh, keep participant-only access
- [x] Phase 3: Advent calendar — 24 configurable surprises, server-enforced dates, persistent openings, phone/security checks
- [x] Phase 4 v1: plans page + RevenueCat purchase + Premium status (key saved, currently Sandbox)
- [x] Phase 4 v2 implementation: server verification, database Free/Premium gates, safe plans status/checkout
- [x] Phase 4 actual Sandbox provider verification/checkout: saved secret permissions corrected; API v2 and actual test purchase → server Premium → reload verified.
- [ ] Phase 4 release checks: cancellation/expiry and real-device flow; live billing stays disabled until separately authorized and configured.
- [ ] Phase 5: new seasons (theme data), companies — native iOS/Android only if the project allows it
- [ ] Final: owner tests everything on a real phone; fix all failures in one pass; publish + connect joygather.app
- [x] Spline MagicGiftBox behind spline_gift_box flag (on), GiftReveal wrapper, /design demo, SPLINE_LIBRARY note
- [x] src/lib/site.ts SITE_URL=https://joygather.app + publicUrl(); use for share links, canonical, og:url (domain chosen, not connected; record in docs)
- [x] After A4/A5: create docs/ (PROJECT_CONTEXT, ROADMAP, DEVELOPMENT_STATUS, ARCHITECTURE, DESIGN_SYSTEM, SPLINE_LIBRARY, REVENUECAT_SETUP, TESTING_REPORT, CHANGELOG, NEXT_SESSION) per user spec; then update DEVELOPMENT_STATUS, CHANGELOG, TESTING_REPORT, NEXT_SESSION after every task

- [x] Current closeout: reviewed Phase 1–3 gaps, database gates, private verification implementation, cleanup/language fixes, guest phone-size flow, owner checklist
- [x] Legacy gaps built 2026-12-10 (3D for Elephant variants still text-only)

## Cierre web — lote 1 (borrador actual)
- [x] Regreso a la invitación de Amigo Secreto tras login/registro/confirmación en otra pestaña (`?next=` validado)
- [x] Documentos vigentes conciliados (18 módulos)
- [ ] Revisión de Reyna y aceptación del borrador (espera a Reyna)
- [ ] Al aceptar: comprobar direcciones de retorno de autenticación y registro real con correo
- [ ] Siguientes lotes (requieren plan): mensajes anónimos moderados de Santa, administración moderadora, tarjetas con vídeo, conversación Jolly, lista de deseos IA, catálogo de pagos, referidos/analítica
# Roadmap — cierre web, borrador 5
- [x] Pulido root1628832: aviso único traducible, retry/busy/doble clic, guía sin arquitectura interna, UI390 ES/EN y Gratis Santa/WE tras 404 con cuenta propia.
- [ ] Escala de billing: throttling/retención solo production pendientes de revisión antes de lanzamiento amplio (sin cache legado).
- [x] Inspeccionar implementación/SDK/REST v2 y reproducir riesgo lógico con fixtures de protocolo, no compras.
- [x] Exigir evidencia production; falla honesta sin guardar Free; no reutilizar cache sin procedencia; validez acotada.
- [x] Restauración con resultado real y gestión HTTPS segura; checkout real/Sandbox pausados.
- [x] Corregir advertencias Santa ES/EN y guía de roles/QR sin cambiar RPC ni auth4.
- [x] Validar tests focalizados/UI ES/EN 390×844 y escritorio con cuentas/grupos locales propios; documentar límites.
- [x] Mantener intactos borrador4, grupos protegidos, escenas, migraciones, secretos/RevenueCat; checklist de combinación/release.
- [ ] Combinación de borradores4/5: espera autorización y aprobación DB4; preservar auth a016, resolver docs/locales.
- [ ] Correo real de prueba/retorno Santa, teléfono/TV físicos/QR y revisión final de Reyna: dependen de prueba física y versión combinada.
- [ ] Comercio real: requiere lote autorizado DB/secreto para webhook/ledger/segregación, soporte, configuración live/key/precios/Stripe y pruebas.
- [ ] Módulos futuros: referidos/analítica comercial, Cards audio/vídeo, Jolly voz/AI, cápsula3D, marketplace/HeyGen/temporadas/corporativo/nativo; fuera del lote autorizado.
- [ ] Publicación: solo tras autorización expresa y pruebas; no se publica ahora.

## Integración final web (borrador actual)
- [x] Combinar borradores 4 y 5; reaplicar migraciones con revisión
- [x] Mensajes anónimos moderados: endurecer, UI, rls_check 30/30, prueba en teléfono
- [x] Webhook RevenueCat + separación de entorno + pruebas por evento
- [x] Secreto REVENUECAT_WEBHOOK_AUTH guardado
- [ ] Configurar el webhook en RevenueCat tras aceptar (espera a la dueña)
- [ ] Correo real, teléfono y TV físicos, aceptación y publicación (espera a la dueña)

## Acceso público por código — borrador 7
- [x] Resolver público bilingüe con los cuatro catálogos existentes, selección de colisiones y errores recuperables; sin cambios SQL.
- [x] Pruebas focalizadas (64/64) y recorrido real aislado: cinco juegos, reingreso, rechazos y red.
- [x] Documentar evidencias y límites; seis salas propias/cuenta eliminadas; no aceptar, fusionar ni publicar.

- [x] Pulido final borrador 7: solo CTA genérico de Juegos → /join; dos navegaciones reales verificadas, documentación breve, sin nuevas salas ni publicación.
