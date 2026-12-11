# Development status (estado vigente 2026-12-10)

## Pulido final — enlace genérico de Juegos
- Materializado sobre `99bdb9b`: solo el CTA genérico de `/app/games` cambia a `/join`; resolver/API/formularios, rutas específicas y QR sin cambios.
- Dos recorridos reales confirmados en el borrador: Juegos → CTA → `/join` con sesión temporal, y portada → `/join` sin sesión. Main público `4c1a52c` intacto; no aceptación, fusión ni publicación.

## Estado actual — acceso por código, borrador 7 (2026-12-10)
- Base preservada: `4c1a52cf43ce9d4501d5f4a8860cd62f6eae84d7`. Las aceptaciones previas están incorporadas; este lote no acepta, fusiona, refresca ni publica. Las secciones anteriores heredadas que siguen abajo son historial, incluso cuando se titulan «vigente».
- `/join` sustituye el aviso Próximamente por búsqueda real ES/EN en `we_lookup`, `tq_lookup`, `bg_lookup`, `pg_lookup`. Solo lecturas públicas; normaliza y valida 6 letras/números, espera los cuatro resultados y navega localmente al formulario existente. La página no inicia sesión ni crea plazas.
- Coincidencias múltiples requieren elección explícita por tipo/nombre/estado (incluye terminadas). Fallos parciales, red o espera de 8 s muestran indisponibilidad y reintento, nunca «no encontrado» ni ruta automática. Abortado/versionado evita respuesta vieja, doble envío y navegación tras desmontaje.
- Los formularios existentes mantienen nombre, límites, plaza local y autoridad del servidor. Cabecera/pie compactos sin CTA de login en `/join` y rutas públicas join/play de los cuatro juegos; `/app` y autenticación intactos. Santa/RSVP siguen usando sus enlaces personales y sus reglas actuales.
- Verificado aquí: 64 pruebas focalizadas; cinco juegos creados por UI, invitados nuevos sin cuenta, lectura en anfitrión correcto, recarga/reingreso; rechazo nuevo tras inicio/fin en los cinco y sala WE llena 2/2. UI ES/EN 320/390/1440; red/timeout y elección de colisión simulados explícitamente. Limpieza confirmó seis salas propias y la cuenta temporal eliminadas.
- Sin cambios SQL/RLS/roles/escenas/flags/RevenueCat/HeyGen/producción. No prueba física, SMTP, producción ni colisión real; no se afirma visión comercial completa. Ver `TESTING_REPORT` para evidencia y límites.

## Historial heredado (no sustituye este estado)

## 2026-12-10 — Landing truthfulness and legal drafts (current draft, not published)
- Frontend/content only: eight built experiences link to existing app entry routes; only conversational Jolly remains coming soon. Free limits: one upcoming celebration, four invitation designs, three Joy AI uses/month. Premium benefits and paused purchases are stated without hardcoded prices.
- Privacy and Terms now render ES/EN legal-review templates dated 2026-12-10, with company/contact/jurisdiction placeholders and one shared review-banner flag. Existing SiteFooter and GuestFooter links work. Provider disclosures include Supabase/Lovable Cloud, AI Gateway/OpenAI, RevenueCat/Stripe, fonts/3D resources and enabled Lovable visitor/click analytics. No legal-compliance claim or unverified immediate file-deletion promise.
- Corrected first-load translation registration and the landing demo/heading language mismatch found during browser verification; Spanish initial rendering is retained.
- Verification: 30 new focused tests; final full suite **289/289 in 49 files** with two workers; automatic preview build OK. Chromium at 390×844 and 1440×1000: ES/EN landing/privacy/terms (12 combinations), no page errors or horizontal overflow; eight CTA destinations, existing login guard, guest/footer legal links, dates and banners checked. These are browser layouts, not physical-device tests; no account/production data or purchases were used.
- Remaining: legal review, replace placeholders and approve the final policy/terms before release. No publication, database/RPC/auth/config/permission/payment changes. /join and common join keys untouched.

## Estado vigente — integración final web (borrador «Integración final web — Santa moderado + suscripciones», 2026-12-10, sin aceptar ni publicar)
- Integrados sobre main `1c7c70c`: borrador 4 (`a016b02` regreso al grupo tras login/registro; `25e6537` mensajes anónimos) y borrador 5 (`1628832`, `a6dba87` suscripciones verificadas, avisos, guía para participar). Docs combinados conservando ambos lotes; las secciones de abajo son historial.
- **Amigo Secreto — mensajes anónimos moderados (migración 0028, revisada y endurecida):** el servidor elige destinatario por el sorteo vigente (`drawn_at` como época); solo se entregan aprobados; organizador sin acceso; moderador (rol admin/moderator) no ve ni actúa sobre mensajes propios o dirigidos a él; cola paginada (máx. 50, filtro por grupo) sin nombres ni parejas; `ss_am_moderator()` sin parámetro (no consulta roles ajenos); idempotencia por `client_key`; límites 3 en revisión/10 por día; denuncia; auditoría también del envío; versión + bloqueo para concurrencia. UI en el grupo (enviar, mis mensajes, recibidos, denunciar) y cola en la lista de Amigo Secreto solo para moderadores.
- **RevenueCat (migración 0029):** `billing_entitlements.environment`; `billing_has_premium` exige `production`; webhook `/api/public/revenuecat-webhook` con Authorization en tiempo constante contra `REVENUECAT_WEBHOOK_AUTH`, tabla `billing_webhook_events` (id único → idempotencia), re-verificación API v2 en eventos de acceso, eventos Sandbox registrados y nunca aplicados. Restaurar, `managementUrl` y bloqueo de compra si ya es Premium vienen del borrador 5. **Cobros reales siguen apagados.**
- **Pendiente:** secreto `REVENUECAT_WEBHOOK_AUTH` ya guardado; falta configurar el webhook en RevenueCat tras aceptar; `has_role(uuid, role)` (anterior) sigue siendo invocable por usuarios con sesión — no se tocó porque lo usan las políticas; correo real, teléfono y TV físicos.

## Estado vigente único — cierre web, lote 1 (2026-12-10, borrador «Web navideña — cierre de lanzamiento», sin aceptar ni publicar)

**La versión web NO está completa.** Fases 1–3 construidas; Fase 4 parcial (pagos solo Sandbox); Fase 5 no iniciada. Leyenda: ✅ hecho · 🟡 parcial · ⏳ pendiente · 🔮 futuro.

| # | Módulo | Estado | Evidencia | Límites / falta |
|---|---|---|---|---|
| 1 | Portada / marca / navegación | ✅ | `src/features/landing`, AppShell, nav móvil y barra lateral | Sin testimonios ni cifras (regla) |
| 2 | Cuentas (correo, Google, restablecer, exportar/eliminar) | ✅ | `src/features/auth`, `src/features/account`; **lote 1:** regreso a la invitación tras login/registro/confirmación (`src/lib/next-path.ts`, `src/test/next-path.test.ts`, `scripts/e2e/santa_return.py`) | Confirmación por correo real (SMTP) no probada en este borrador: se simuló (ver abajo) |
| 3 | Celebration Hub (asistente, ficha, agenda, tareas, coanfitriones, portada) | ✅ | `src/features/celebrations` | **Presupuesto:** solo un campo único importe+moneda (`budget_amount`/`budget_currency`); NO hay seguimiento de gastos. Rango min/max existe solo en Amigo Secreto y Elefante Blanco |
| 4 | Invitados + RSVP con enlace personal `/i/<token>` | ✅ | RPC `get_invitation_by_token`/`submit_rsvp` | — |
| 5 | Estudio de invitaciones (8 diseños) + QR + compartir | ✅ | `src/features/invitations`, `src/features/sharing` | 4 diseños gratis, resto Premium |
| 6 | Amigo Secreto | 🟡 | sorteo `ss_run_draw`, editar, reabrir/repetir, avisos en app, unirse con cuenta | Falta **mensajes anónimos moderados**; avisos solo dentro de la app (sin correo/push) |
| 7 | Elefante Blanco en vivo + TV + variantes Premium | ✅ | `we_*`, invitados sin cuenta por QR, Jolly en sala de espera | Animación 3D de variantes limitada; teléfono/TV físicos sin probar |
| 8 | Tarjetas Mágicas | 🟡 | `mc_*`, enlace privado, foto | Falta **tarjetas con vídeo** |
| 9 | Trivia en vivo | ✅ | `tq_*` | — |
| 10 | Bingo navideño | ✅ | `bg_*` | — |
| 11 | Ruleta / Votaciones / Clasificaciones | ✅ | `pg_*` | — |
| 12 | Party TV (+ Centro de Juegos 3D) | ✅ | `pg_screen` con lista blanca | 3D solo escritorio con efectos Full |
| 13 | Recuerdos + notificaciones | 🟡 | `celebration_memories`, `notifications` | Avisos solo dentro de la app |
| 14 | Tradiciones: Árbol de Deseos, Cápsula, Adviento | 🟡 | `jg_*` | Dibujadas, sin 3D; falta **lista de deseos inteligente con IA** |
| 15 | Joy AI (itinerario) + créditos 3/30 | 🟡 | `itinerary`, `ai_take_credit` | Falta **conversación con Jolly** y lista de deseos con IA |
| 16 | Premium / RevenueCat | 🟡 | verificación del servidor v2, compra **Sandbox** probada | Falta **clave de producción**, catálogo maestro de productos (abajo) |
| 17 | Administración | 🟡 | `/app/admin` solo lectura (`admin_overview`) | Falta **administración moderadora** |
| 18 | PWA, ES/EN, temas, efectos, escenas Spline autoalojadas | ✅ | `src/app`, `src/design-system`, `public/scenes` | Solo temporada Navidad |

**Pendiente comercial:** referidos y analítica comercial ⏳. **Futuro (no iniciado, sin compromiso):** 🔮 experiencias HeyGen, marketplace, apps nativas iOS/Android, versión corporativa/empresas, nuevas temporadas.

**Catálogo maestro de productos (propuesta, ⏳ no implementado, sin cobros reales):** hoy solo existen dos suscripciones (mensual/anual, precios tomados de RevenueCat). Propuestos: PartyPass (evento único), tarjeta individual, paquetes de 50 y 150 créditos de IA, beneficios del Premium del anfitrión para sus invitados. Requisitos antes de cobrar: registro contable de créditos (ledger) con idempotencia, restaurar compras, reembolsos y precios siempre leídos del proveedor (nunca en el código del checkout).

### Lote 1 — regreso al grupo tras registro (este borrador)
- **Antes (reproducido):** invitación `/app/secret-santa/join/<code>` → login → crear cuenta → abrir la confirmación en otra pestaña/contexto → caía en `/app` (el destino solo vivía en sessionStorage de la pestaña original; `emailRedirectTo` = `/auth/login`).
- **Cambio:** el guard de `/app` envía a `/auth/login?next=<ruta>`; login↔registro conservan `next`; `emailRedirectTo` y el retorno de Google llevan `?next=`; una única validación (`safeNextPath`) solo acepta `/app` + segmentos simples (rechaza `//`, `\`, `%`, esquemas, `..`, >300 caracteres). sessionStorage queda como respaldo de la misma pestaña. Sin cambios en confirmación de correo, PKCE, guards ni RLS.
- **Después (navegador, ES y EN, 390×844, backend aislado):** A) cuenta existente → vuelve al grupo; B) registro + confirmación en contexto nuevo → llega al grupo; C) login normal sin invitación → `/app`; D) 6 `next` hostiles → `/app`; E) ya con sesión y `?next=` → grupo. `/we/join`, `/i/…`, `/c/…` siguen sin pedir sesión. Evidencia: `docs/evidence/santa-return/{before,after,after-en}`.
- **Diferencia con correo real:** la confirmación se simuló (cuenta creada ya confirmada + inicio de sesión normal; tokens en el fragmento del enlace como hace el servidor tras verificar). El backend local tiene autoconfirmación y no envía correo. Se interceptó la petición de registro de la app para usar exactamente la dirección de retorno que pide.
- **Configuración externa a revisar al aceptar:** la lista de direcciones de retorno permitidas de autenticación debe aceptar `/auth/login?next=…` en joygather.app (y el dominio publicado). Si un enlace de confirmación cae en la portada en lugar del grupo, esa lista es la causa.
- Pruebas: 223/223 (206 previas + 17 nuevas de `next-path`). Datos protegidos (grupo EQUIPO, sala 8AFNXN, celebración 87af…) no tocados: este borrador tiene base de datos propia.

## Historial anterior (no es el estado vigente)

### Entrega previa — primera pasada visual y nueva confirmación QR (2026-12-10)
- Exclusivamente este borrador nuevo. Conservadas conciliación, OrderedDraft, variantes, QR/Jolly y sus escenas; sin cambios en Drizzle, RPC, guards de /app, pagos, secretos o permisos.
- Inicio, AppShell, Juegos y lista/control anfitrión Elefante Blanco: portada navideña original, sidebar separada, ilustraciones y superficies marfil/borgoña/noche/esmeralda; ES/EN, estados vacíos y datos reales. No nuevas escenas Spline. TV sin cambios decorativos.
- Confirmación de Reyna: la pantalla que vio era de **JoyGather**. El recorrido actual no reprodujo un redirect a login; sí tenía una llamada a iniciar sesión en SiteHeader. Se retiró esa llamada y el pie general únicamente en /we/join, /we/play y /we/rejoin. Esto elimina una invitación confusa, pero **no prueba la causa exacta del redirect histórico** sin la URL/captura original.
- QR anfitrión y TV decodificados: mismo origen local soportado, /we/join?code=...; ningún /app o /auth. Unit test adicional asegura origen exacto del nuevo borrador externo. Dos contextos sin sesión: nombre→plaza, recarga y reingreso sin duplicar; ninguna llamada /auth ni sesión JoyGather.
- 203/203 tests; 30 comprobaciones visuales/QR + 6 accesibilidad + 8 controles reales, y 8 pares de contraste AA. Compilación automática OK. TypeScript/build solo mediante la comprobación automática de la plataforma, no una ejecución manual independiente.
- Pendientes: reproducir la URL exacta que vio Reyna; acceso externo del borrador sigue separado de este defecto (401 previo de Lovable); teléfono/TV físicos y revisión del diseño completo. No se publica ni se abre visibilidad como solución.
## Pulido de avisos — revisión posterior a 1628832
Avisos corregidos tras 1628832: clave traducida al render, único error/estado, retry y bloqueo doble clic; guía sin detalles internos. Gratis Santa/WE confirmado con cuenta propia tras 404. Backend/contrato inalterados; 19 tests focalizados y UI390 ES/EN.

## Estado vigente — cierre web aislado, borrador 5
- Base pública 1c7c70c confirmada previamente; sin deploy/aceptación/fusión ni cambios de migraciones/secretos/RevenueCat/roles/escenas. Borrador 4 auth a016 y aprobación santa_anonymous_messages intactos.
- Billing: producción corroborada mediante subscriptions REST v2, no active_entitlements solo; legado cache no evidencia; escritura confirmada 120 s, fallo no escribe Free. Checkout real/Sandbox pausados hasta segregación segura. Restauración real y URL HTTPS del proveedor, sin soporte inventado.
- Copia Santa ES/EN corrige irreversibilidad: reapertura confirmada elimina pares, no lo visto fuera; plazo sigue vigente; avisos dentro de app. Guía cuentas/QR integrada en listas existentes, escenas preservadas.
- Verificación: 48 tests focalizados, UI ES/EN 390×844/1440×1000 con grupo/cuentas temporales propias, 3 participantes, aviso abierto/cancelado, restauración no verificada para cuenta nueva; sin compra/sorteo. Compilación automática OK. Ver WEB_RELEASE_CHECKLIST.
- No comercio real listo: webhook/ledger/segregación/soporte/live/precios externos; SMTP real/retorno auth4/dispositivos físicos y módulos futuros pendientes.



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
- Elefante Blanco: variantes **Dado Mágico, Ruleta Mágica, Regalos Misteriosos, Historia Izquierda-Derecha** (solo Premium, también en base de datos); `we_twist` decide en el servidor y pasa/bloquea/intercambia/abre regalos; la pantalla grande muestra el resultado. En ese hito aún no estaban conectadas; en el estado vigente de este borrador dado/ruleta ya están integrados.
- Joy AI: 3 usos/mes Gratis, 30 Premium; cada itinerario usa 1 y se devuelve si falla; saldo visible en el planificador.
- Pantallas de TV: Trivia, Bingo y Party TV sin cabecera del sitio y con texto escalado a 1920×1080 (mínimo ~21 px, sin desplazamiento); Elefante Blanco ya cabía.
- Pruebas: 130 automáticas; comprobaciones SQL con reversión (sorteo/avisos/permisos, variantes, créditos, borrado de cuenta); navegador a 390×844 (portada, exportación, eliminación real de cuenta de prueba, editar/repetir sorteo, bloqueo Premium) y a 1920×1080 (4 pantallas). No publicado.


## 2026-12-09 — RevenueCat API v2 y compra Sandbox verificados
- La clave existente ya permite leer JoyGather y `joygather_premium` (HTTP 200); no se reemplazó ni se volvió a guardar. Verificación mediante API v2 directamente.
- Cuenta nueva: el proveedor devuelve HTTP 404 `resource_missing`, mensaje `Could not find customer ID associated with this project`. Se reconoce como Gratis verificado solo tras comprobar proyecto y entitlement; no concede Premium ni oculta otros errores.
- «Suscribirme» habilitado exclusivamente cuando el servidor verifica la cuenta y el SDK confirma Sandbox. Compras reales bloqueadas también dentro del botón; aviso de modo de prueba en ES/EN.
- Compra mensual Sandbox completada con cuenta temporal y tarjeta de prueba: RevenueCat mostró «Pago completado»; la API v2 confirmó Premium y la página mostró «Premium activo» tras recargar. 127 pruebas aprobadas. No hubo cobros reales ni publicación.
- Pendiente: cancelación/restauración, expiración real y teléfono físico; facturación de producción sigue desactivada.

## 2026-12-09 — Itinerario personalizado con IA
- Dentro de Celebraciones → Agenda: descripción y duración, generación personalizada en ES/EN, horarios, instrucciones y materiales; revisión y regeneración antes de añadir a la agenda.
- AI Gateway con `openai/gpt-6-astra` (Responses, disponible en el workspace); stream consumido en el servidor. Sesión y condición de anfitrión verificadas antes de consultar el modelo. No se envían registros de invitados, contactos, direcciones ni enlaces privados; el anfitrión decide qué escribe en la descripción.
- Guardado conjunto de actividades en la agenda existente, sin borrar momentos anteriores; persiste tras recargar. Propuestas no guardadas son temporales. No crea partidas automáticamente ni cambia la facturación/créditos de los planes.
- Generación real comprobada en español (60 min) e inglés (30 min), teléfono 390×844 y vista escritorio; guardado/recarga probados en español. 122 pruebas aprobadas. No publicado; teléfono físico y concurrencia quedan sin comprobar.

## 2026-12-09 — Phase 3 (initial versions code-complete)
- Árbol de Deseos `/app/wishes`: participants (host/co-hosts + guests who saved their invitation) hang wishes or thanks (≤500 chars) as ornaments on a drawn tree; tap to highlight; author or host deletes. Refresh every 20 s.
- Cápsula del Tiempo `/app/capsules`: host creates capsules with a future opening date in the celebration time zone; participants add sealed messages; nobody (host included) reads them before the date; after opening, all messages show and additions are refused.
- Álbumes compartidos: existing Recuerdos extended (participant/photo count, open full photo, download, 30 s refresh). Same private access rules.
- Calendario de Adviento `/app/advent`: one per celebration, 24 doors; host prepares surprises; doors unlock at 00:00 of 1–24 December in the celebration time zone (server-checked); openings persist per person; opened surprises cannot be rewritten.
- Links in desktop sidebar and dashboard. Migration 0022. Wishlists remain inside Secret Santa (not duplicated). 3D tree/chest/calendar scenes do not exist yet; drawn versions used.

## 2026-12-09 — Selected Party TV security fix
- `pg_screen` now explicitly validates the exact 24-character hexadecimal screen capability before reading one game. Public TV access remains intentional; account ownership is required for host controls and screen listings, not for viewing a shared TV link.
- Display fields are allowlisted at every level; owner/configuration/seat keys/individual votes cannot be forwarded. Wheel screens no longer receive the full challenge list; voting screens retain current options and reveal-only totals. Join code appears only in the lobby, never the screen capability or a player identity snapshot.
- Verified against the applied database: 92/92 live party security checks; phone-size public TV rendered the actual challenge, participant and 100 points, including reload. Test rooms deleted. Basic security recheck reported no findings; this was not a deep security audit. Only the selected finding was addressed; no publication.

## Spline scenes (2026-12-09)
- Game Center, Jolly and Magic Gift Box all run self-hosted from `public/scenes/*.html` with animations written by JoyGather (the designer's code never arrived). All three report ready and animation-finished in our test browser.
- Flags: `spline_gift_box` **on**, `spline_jolly` **on** (mascot verified on a real big screen), `spline_game_center` **on** — Party TV uses the MagicWheel at Full effects on desktop; phone/Soft/Minimal uses a drawn wheel.
- In `/design` each scene only mounts when its section is scrolled on screen, so the "no ready yet" line means "not shown yet", not broken.

## Working
- Games verified for 30+ participants (White Elephant up to 40 players / 60 gifts, Secret Santa up to 100) — server test + TV layout.
- Landing, design system, PWA shell, ES/EN.
- Accounts: sign up (email confirmation on), log in, reset password, Google, sign out; profile name/language/effects.
- App shell + dashboard with real "Próxima celebración" countdown and "Mis fiestas".
- Celebration Hub: 5-step create wizard, list (upcoming/past), detail tabs Resumen/Invitados/Agenda/Tareas/Ajustes, co-hosts by email, delete with confirmation.
- Guests: add/edit/delete, personal link (shown once), regenerate, revoke, RSVP status + dietary notes.
- Invitation Studio (tab "Invitación"): 8 templates (Magic Envelope, Christmas Gift Box, Golden Ticket, Luxury Christmas, Winter Wreath, Candlelight, Snowflakes, Starlight Night), headline/message/closing, background + accent (only readable combos), mobile/desktop preview, autosaved draft, publish. Guests see only the published version on `/i/:token`; the four new designs show event details and RSVP immediately.
- QR code for each guest link, shown with the link (once) and downloadable as PNG.
- Secret Santa (`/app/secret-santa`, entry from Juegos and dashboard): groups, join link (account required), min/max budget, exchange date, sign-up deadline, exclusions, feasibility check, server-side all-or-nothing draw, animated reveal, wishlists visible only to your giver.
- Sharing (from the organizer's own apps, nothing sent by the backend): WhatsApp, SMS, email, copy, native share sheet and downloadable QR for the Secret Santa join link (message with group name, budget, exchange date, deadline when set) and a second "draw is done" message after the draw (link only). Same WhatsApp/SMS/email/copy/share on the guest link dialog next to its QR; link still shown once.
- Gift Box welcome: on `/i/:token` with the published Christmas Gift Box template, a greeting with the guest and celebration name (outside the iframe) over the Spline gift; the invitation appears when the scene reports "open", with Saltar/Skip; falls back to the SVG gift on no WebGL, error or 15 s timeout.
- Guest page `/i/:token`: envelope opening, event info, agenda, .ics download (UTC), directions / join link, RSVP with confetti and signup CTA, invalid/expired state.

- White Elephant Live (`/app/white-elephant`, entry from Juegos): rooms with owner defaults (2 steals then lock, no immediate steal-back, final swap for seat 1, 60 s timer → random box), players without accounts via code/QR, rejoin same seat (same device or host rejoin link), host pause/resume/skip/end, opener's description + optional photo, phone view with disabled-with-reason actions and steal history, final summary, 16:9 big screen (turn + timer, board, QR/code while joining; no history). Sync is polling every 1.5 s, not push.

- Magic Christmas Cards (`/app/cards`, sidebar "Mis tarjetas", dashboard card): create, edit, duplicate, delete; autosaved draft + explicit Publish; 12 bilingual categories; 4 openings (envelope, gift box via GiftReveal with SVG fallback, CSS/SVG snow globe, flip "surprise message"); recipient, headline, message, signature, one optional photo (JPG/PNG/WebP ≤ 5 MB, private, 60 s signed link); Invitation Studio colour pairs; text sanitised; link `/c/:token` via publicUrl() opened without an account + SharePanel (WhatsApp/SMS/email/copy/share/QR); unpublish and regenerate link (old link stops working); generic Open Graph tags only; soft CTA at the end; confetti only at the reveal, respects effects level.

- Mis invitaciones (`/app/invitations`, sidebar + dashboard): a signed-in guest saves their personal invitation from `/i/:token` ("Guardar en mis invitaciones"), then sees upcoming/past saved invitations with date, place, countdown and status, answers Sí/Quizás/No, or removes it. One account per guest entry; hosts cannot link guests to accounts. Plus-ones/dietary/message still via the personal link.
- Games hub (`/app/games`, sidebar + dashboard "Juegos"): real list of the White Elephant rooms you host (status, join code, gifts) and of your Secret Santa groups (status, exchange date), a link to the no-account join screen `/we/join`, plus real Trivia and Bingo rooms, create/join links for both games, plus real Ruleta/Votaciones rooms and links to Clasificaciones/Party TV; all initial Phase 2 entries are active.
- Dashboard: Juegos → games hub, Mis listas de deseos → Secret Santa groups.
- Minimal admin (`/app/admin`, linked from Settings and desktop sidebar for admins): read-only real totals, 20 recent accounts (names/roles, no emails) and 10 recent celebrations. Migration 0014 grants the admin role only to the owner account; `admin_overview()` rejects anonymous and non-admin callers.

## Partial / not built
- Mis invitaciones: no automatic matching by email (by design, explicit save only); full invitation view from the list is not built.
- Cards: music, voice, video, collaborative signatures and scheduled delivery are not built (no controls shown).
- Privacy "link"/"public": stored, behave as private (labelled Coming soon).
- Portada: construida en main, no es pendiente de este borrador.
- Amigo Secreto: edición/repetición/avisos dentro de la app construidos; correo/push no construidos. Limpieza durable de fotos existente; juegos sincronizados por sondeo, no realtime. Dispositivos físicos pendientes.
- Spline gift box: flag `spline_gift_box` ON (self-hosted scene). `ready` observed in the lab once its section is on screen.
- Spline Game Center and Jolly: adapters, components, lab at `/design` and TV Jolly corner built; `spline_jolly` ON (mascot seen on a real big screen), `spline_game_center` ON for Party TV’s server-driven challenge wheel. Dado y ruleta de White Elephant integrados en este borrador; mystery/story presentan el resultado real sin puertas inventadas.
- Domain joygather.app: chosen, not connected.

## 2026-12-09
- Phase 1 is code-complete: Invitation Studio now has 8 templates and the owner-only read-only admin panel works. All four new templates passed autosave/publish/guest/RSVP phone-size browser checks; admin passed 6 security checks. Full suite 79/79. Real-phone owner check, publishing and domain connection remain open.
- Game Center 3D: self-hosted scene + JoyGather controller works in tests (ready, dice, wheel, doors, show/overview/reset, all pieces). Jolly and the gift box now use the same method and also report ready. `spline_jolly` turned on after the mascot was seen on a real big screen; `spline_game_center` was off at that milestone; it is now used by Party TV below.

## 2026-12-09 — Memories and notifications (Phase 1)
- Recuerdos: private per-celebration photo albums at /app/memories (host + guests who saved their invitation); JPG/PNG/WebP ≤8 MB in private bucket celebration-memories; author or host deletes.
- Notifications at /app/notifications with bell badge: host gets guest RSVP replies (both token and account paths, via trigger); linked guests get date/place changes; participants get new memories. Users only read/mark their own.
- Tests: 83 unit tests; rollback SQL check (host 2, guest 1, stranger 0 rows); phone-size browser flow (notice shown, mark read, upload, delete). Test celebration deleted. Not yet: push/email notifications, video memories.
- Fix: authors can always read/delete their own memory files; delete removes the file before the row. Known gap: deleting a whole celebration leaves its memory photos in storage (no cleanup job yet).

## 2026-12-09 — Phase 2: Live Trivia
- Trivia: done and tested. At that milestone Challenge Wheel, Voting, Leaderboards and Party TV were pending; all four are now completed below.

## 2026-12-09 — Phase 2: Christmas Bingo + Phase 4 correction
- Bingo built: `/app/bingo`, host `/app/bingo/:id`, guest `/bingo/join?code=`, private card `/bingo/play/:gameId`, big screen `/bingo/screen/:code`. Create/delete, sharing/QR, lobby, server draws without repetition, manual marking of called pictures, verified line claims, ranked winners, end game and same-device rejoin.
- Default rules: 40 illustrated pictures, 5×5 card with 24 unique pictures + free centre; any row, column or diagonal wins. Up to 60 players. Host controls pace; no auto-draw or new 3D mode.
- Migrations 0018–0019: owner-only game read/delete, player rows inaccessible directly, hashed seat keys; serialized marks and claims; only the server picks figures and awards ranks. Polling 1.5 s.
- Verified: 91 unit tests, 28 live security/rule checks, complete phone-size host/guest flow, desktop big screen, English join screen, cleanup. Physical-phone and 60-player load checks remain for final verification.
- RevenueCat is already configured; entitlement `joygather_premium`, offering `default`, `$rc_monthly` → `joygather_premium_monthly` ($4.99 USD/mo), `$rc_annual` → `joygather_premium_yearly` ($29.99 USD/yr). Web Billing + Dream Education Stripe; official purchases-js SDK with user UUID planned. Key requested securely only in Phase 4; purchase stays Coming soon until ready.
- Challenge Wheel, Voting, Leaderboards and Party TV subsequently completed below. Continue phases 3–5 before the owner’s full test round; no publishing in this session.

## 2026-12-09 — Phase 2 remaining games (initial versions code-complete)
- Ruleta `/app/challenge-wheel`: eight editable challenges; signed-in host creates/deletes rooms, shares code/QR, starts, spins, confirms (+100 points) or passes (0), ends. Up to 60 no-account players use hashed device seats; server chooses 0..7 segment and cycles players in join order. Challenges cannot overlap or be scored twice.
- Votaciones `/app/voting`: 1–20 custom questions, 2–8 options each; guests vote once per question, own choice retained on refresh; no individual choices published. Host closes/reveals totals, advances, or ends. Tied leaders are all highlighted; no invented winner for zero votes.
- Clasificaciones `/app/leaderboards`: real Trivia scores, Bingo ranks and Ruleta scores, kept separate by game; owner-only query + Refresh. No invented cross-game ranking or client-written scores.
- Party TV `/app/party-tv`: real host-owned screens for White Elephant, Trivia, Bingo, Ruleta and Votaciones. `/party/screen/:code` has fullscreen, live results, join code in lobby only. MagicWheel 3D uses server segment after ready + show framing; no names/messages inside the scene. Full desktop only; phones/Soft/Minimal/reduced-motion and 15 s load failure get drawn wheel without blocking results.
- Migration 0020 adds pg_* protected games/players/rounds/votes and owner-scoped screen/standing queries. All moves serialize on the game row; version checked for host actions; one vote per round/player.
- Verified: 97/97 unit tests; 57/57 security checks; full host/guest phone-size flow, two voting questions, actual scores, selector, fullscreen and live 3D scene at 1280×720, reduced-motion/no-3D and blocked-scene fallback. Final browser run had no page errors or horizontal overflow. All test rooms deleted; seat reads invalid after security cleanup.
- Pending final checks: physical phone/TV, frame rate/sound, 60-player load and whole-app owner test after phases 3–5. Party TV currently selects one game manually, not automated playlists. No publishing or payments.

## Fase 4 (pagos) — primera versión (2026-12-09)
- Hecho: página de planes, compra con RevenueCat, estado Premium. Pendiente: aplicar los límites del plan Gratis (1 celebración activa, diseños y modos premium) con verificación en el servidor; cambiar a la clave de producción.

## Current closeout — 2026-12-09 (supersedes older completion claims)
- Free/Premium rules now enforced by database triggers, not just UI: one upcoming celebration, four original free designs, Premium new designs and full TV selector. Existing data preserved. Expired/stale confirmations cannot unlock Premium.
- Server RevenueCat verification was initially blocked by HTTP 403; the newer API v2/Sandbox check above resolves provider access and test checkout. Cancellation, expiry and production release remain unverified.
- Phases 1–3 core implementations remain working. Fresh guest browser flow passed: wish, sealed capsule → actual timed opening, advent surprise → reload, private photo upload/delete, host notification/read, full celebration deletion → zero files in storage.
- Durable photo cleanup covers future whole-celebration and White Elephant deletion; failures are retryable in Settings. Unknown older orphan files were not deleted.
- Fixed profile-language startup race and deletion paths that could report success while files/rows failed.
- 113 unit tests; live security: 92 party, 21 core invitation/expiration, 18 billing isolation/limits, 10 Premium-fixture checks; billing negative checks repeated after expiry and stale cache. Paid fixture was synthetic, not a purchase.
- Pendientes generales fuera de alcance: Fase 5 temporadas/empresas y dispositivos físicos; correo/push. Portada, edición/repetición/avisos de Amigo Secreto, exportación/eliminación y créditos Joy AI existen en main. Tradiciones dibujadas, sin assets 3D.
- Real-device/GPU, offline/PWA after publication, load and store submission remain unverified. No publication or domain changes.


## Historial recuperado del borrador anterior — no son pruebas de esta entrega

## 2026-12-10 — Pantalla grande de White Elephant desde vistas previas (solo borrador)
- Trivia (pantalla grande y anfitrión): un fallo de conexión muestra error con Reintentar en vez de «no existe»; prueba `trivia-screen-errors.test.tsx`. Suite 167/167 en 34 archivos.
- **Causa:** no reproducida desde la grabación del iPhone (sin URL completa ni red). Confirmado en código y prueba: `isPreviewHost` solo aceptaba `*.lovable.app`, localhost y 127.0.0.1, pero la vista previa embebida de Lovable también se sirve desde `*.lovableproject.com` (zona ya listada en `previewAuthStorage.ts`); ahí `publicUrl` devolvía `https://joygather.app`, que consulta producción, donde el código de pantalla del borrador no existe → «This big-screen link isn't valid.». Es la explicación más probable, no confirmada en el teléfono.
- Corregido: los enlaces compartibles se quedan en el mismo origen también en `*.lovableproject.com`, `*.lovableproject-dev.com`, `*.gpt-eng.com` y `*.gptengineer.run` (solo etiquetas DNS completas; dominios parecidos y producción siguen yendo a joygather.app). Canonical del servidor sin cambios.
- La pantalla distingue cargando, fallo de consulta con Reintentar, enlace inexistente, y avisa «Sin conexión…» atenuando el tablero cuando falla un refresco tras un dato previo.
- El enlace lleva `?lang=es|en`; la pantalla abre en ese idioma sin cambiar el idioma guardado.
- Sin cambios de permisos, RPC, migraciones, Spline, pagos ni conexiones. Sin publicar ni fusionar.

## 2026-12-10 — Borrador reconciliado con la aplicación actual
- Se conservan el primer lote y la corrección de StudioTab junto a los ocho diseños, administración, Recuerdos/notificaciones, juegos de Fase 2, tradiciones, facturación e itinerario con IA ya presentes en la aplicación.
- La eliminación de White Elephant confirma la fila y después ejecuta la limpieza durable; StudioTab mantiene el aviso Premium y la cola de guardado/publicación.
- Verificación de restauración: **0 rutas perdidas**; once combinaciones manuales revisadas. Suite **157/157 en 31 archivos** y compilación automática `build OK`. Sin publicar ni fusionar.

## 2026-12-09 — Reintento de publicación en StudioTab (solo borrador)
- Reintentar conserva la intención de publicar cuando falla la publicación o su guardado previo y repite `draft.afterSave` con el diseño más reciente. Un fallo de autoguardado aislado reintenta únicamente `draft.flush`, sin publicar.
- La intención fallida sobrevive a cambios posteriores y a un autoguardado exitoso. Bloqueo inmediato de operaciones simultáneas y controles deshabilitados durante el reintento para evitar envíos duplicados.
- Tres pruebas nuevas del componente con los hooks de guardado/publicación y la cola existentes: **100/100 pruebas en 18 archivos**; registro automático de compilación `build OK`.
- Chromium 390×844, cuenta temporal del borrador: los tres casos comprobados con fallos HTTP simulados, lectura posterior y capturas; cero errores de ejecución. Eliminadas dos celebraciones temporales, sus invitaciones y la cuenta; comprobación local confirma cero registros para esos IDs.
- Sin cambios de permisos, conexiones, migraciones ni datos de producción; sin publicar ni fusionar. Teléfono físico/Safari y varias pestañas siguen pendientes.

## 2026-12-09 — Cierre Fase 1, primer lote (este borrador)
- Invitaciones y tarjetas: cola compartida de escrituras; salida interna espera el último guardado y se bloquea si falla; publicación espera su diseño correspondiente. Error y reintento visibles. Copia local de cambios pendientes para recuperarlos tras recargar; aviso nativo al cerrar con cambios pendientes. No se garantiza una petición de red después de cerrar el navegador.
- White Elephant: solo navega tras confirmar la fila eliminada; error HTTP o respuesta sin fila conserva la pantalla y muestra el fallo.
- Agenda, tareas y deseos: carga, vacío y error separados; reintento de lectura y de modificaciones/eliminaciones fallidas. Tareas y eliminaciones rechazan cero filas afectadas. Lecturas de estas listas usan reintento manual para evitar esperas acumuladas.
- Amigo Secreto: organizador edita un grupo abierto con el esquema y useUpdateGroup existentes; conserva zona horaria y presupuesto cero. La restricción antigua tras sorteo fue sustituida por la edición existente de main; participantes siguen sin editar.
- Verificación: 97 pruebas en 17 archivos; compilación y TypeScript automáticos correctos. Flujos con cuenta real del borrador en Chromium 390×844 y formulario a 1280×900. Sin errores de ejecución en los flujos verificados.
- No se cambiaron escenas/flags de Spline, conexiones, pagos, permisos ni migraciones. Sin publicación, fusión ni escrituras en producción. Este lote no declara cerrada toda la Fase 1.
- Secret Santa automated notifications/emails and re-drawing: not built; the organizer can edit a group while it is open. White Elephant: confirmed deletion triggers durable photo cleanup; no push/realtime channel (polling). The initial Phase 2 modes are built; physical-device and full-room load checks remain for the final owner test round.
- Remaining older gaps: cover upload; Secret Santa redraw/automated notices; account export/deletion; richer White Elephant variants, Joy AI credits; Phase 5 seasons/companies. Organizer editing of open Secret Santa groups is now available. Drawn traditions are functional; their 3D assets do not exist.


## 2026-12-10 — White Elephant: bienvenida con Jolly en la sala de espera (borrador drft_01m9g0prmvf5gb2phyy3sdyfk1, sin aceptar ni publicar)
- Sala de espera del invitado (`src/features/elephant/LobbyWelcome.tsx`): Jolly protagonista (~260 px), nombre de la sala, «Ya estás dentro, {nombre}», «El anfitrión dará comienzo en un momento», contador real `jugadores de máximo` y nombres sacados de la foto del servidor, aviso de reconexión real. Sin cuenta atrás, sin botón de empezar.
- Jolly 3D en vivo solo con efectos Full/Soft, flag `spline_jolly` y sin movimiento reducido; saluda (`wave`) una vez por partida y pestaña al recibir `ready` (sessionStorage, no se repite con la consulta de 1,5 s ni al recargar). Botón opcional «Saludar a Jolly» solo cuando la escena está lista; no toca la partida.
- Respaldo: retrato fijo renderizado de la misma escena Jolly (`src/assets/jolly-lobby-poster.webp.asset.json`) para Minimal, movimiento reducido, flag apagado, sin WebGL o tiempo agotado; sin textos técnicos. No se modificaron escenas, HTML ni el controlador compartido.
- Cabecera de invitado compacta (una marca, ES/EN y efectos con área táctil de 44×44 px; sin selector de temporada ni Iniciar sesión) y pie mínimo solo con Privacidad/Términos (`src/app/layouts/GuestFooter.tsx`). Solo rutas /we/join, /we/play, /we/rejoin.
- Al empezar la partida la bienvenida y su escena se desmontan; el juego sigue igual.
- Pruebas: `src/test/we-lobby-greeting.test.ts` (saludo único). Navegador en el backend aislado del borrador con anfitrión de prueba y 5 invitados sin sesión en contextos separados: 390×844 ES, 320 EN (sin desbordar), escritorio con movimiento reducido, sin WebGL, escena bloqueada (timeout 15 s); eventos `ready` → `animationStart/End wave` una sola vez tras 4 consultas, saludo manual, recarga sin repetir, contador 5/6 sincronizado, al empezar: sin escena y solo el jugador en turno con «Abrir» habilitado.
- Límites: el flag apagado sigue la misma rama que Minimal (no se cambió el flag para probarlo); no probado en iPhone real (vista previa privada); capturas en Files `jolly-lobby/`.

- Pulido (mismo borrador): contador «N de M jugadores» / «N of M players» sin plural según N; controles de idioma y efectos de la cabecera de invitado medidos a 44×44 px en una sola fila a 320 px; la bienvenida se reinicia por partida (`key={g.id}`), así una sala nueva en la misma pestaña saluda y la recarga de la misma no repite.
