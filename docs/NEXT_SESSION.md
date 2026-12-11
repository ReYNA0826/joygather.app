# Siguiente sesión — estado vigente 2026-12-10 (cierre web, lote 1)

## Entrega final — pulido del acceso genérico
- Juegos → «Entrar con un código» lleva a `/join`, igual que portada; ambos clics comprobados realmente en el borrador. Enlaces específicos y QR intactos; no nuevas salas/plazas.
- Las 64 pruebas anteriores siguen como evidencia de `99bdb9b`, no como una suite repetida para este ajuste. Nota de aviso de idioma de portada en TESTING_REPORT.
- Lista para revisión en el editor: https://id-preview-7--c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovable.app/join ; no aceptar/fusionar/publicar sin nueva autorización. Main público `4c1a52c` permanece sin cambios.

## Próximo paso — revisar acceso por código, borrador 7 (2026-12-10)
- Base main `4c1a52cf43ce9d4501d5f4a8860cd62f6eae84d7`; las seis entregas anteriores ya incorporadas. No volver a aceptar/restaurar/refrescar esos lotes. Las instrucciones antiguas de abajo son historial.
- Entrada lista para revisar en el editor: https://id-preview-7--c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovable.app/join . Este borrador no está aceptado ni publicado; producción conserva su versión previa.
- Criterio: Inicio → Unirme a una fiesta → código del anfitrión → nombre → lobby del juego correcto sin cuenta; mismo navegador retoma su plaza. No encontrado permite revisar código; fallo parcial/red ofrece reintento sin ruta automática; colisión requiere elección (incluye terminadas).
- Verificados cinco juegos/64 tests focalizados/UI320-390-1440 ES/EN; rechazos del servidor y reingreso tras inicio/fin. Los códigos de prueba se eliminaron; crear otra sala propia en este borrador para revisión, nunca usar team/Reyna test/8AFNXN/Y8DCTQ/8T2F65 ni códigos del borrador en joygather.app.
- Pendientes externos: aprobación de esta entrega y cualquier publicación SOLO con autorización expresa; teléfono/TV físicos, SMTP, producción y colisión real no certificados. Santa requiere su enlace y reglas vigentes; no se modifica su autenticación. Pagos reales siguen OFF, escenas/conexiones intactas.

## Historial heredado (no son tareas activas de este lote)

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

## Próxima revisión — estado vigente (cierre web, lote 1)
Estado completo por módulo: `docs/DEVELOPMENT_STATUS.md` (tabla de 18 módulos). Pendientes en orden:
1. Reyna revisa este borrador (regreso a la invitación de Amigo Secreto tras registro); aceptar solo con su visto bueno, sin publicar desde aquí.
2. Al aceptar: confirmar que las direcciones de retorno de autenticación admiten `/auth/login?next=…` y probar un registro real con correo en joygather.app.
3. Amigo Secreto: mensajes anónimos moderados (necesita plan: tabla, moderación, quién lee).
4. Administración moderadora.
5. Tarjetas con vídeo; conversación con Jolly; lista de deseos inteligente con IA.
6. Pagos: clave de producción de RevenueCat y catálogo maestro (PartyPass, tarjeta individual, paquetes 50/150 créditos, ledger/idempotencia/restaurar/reembolsos, beneficios para invitados) — sin cobros reales hasta aprobarlo.
7. Referidos y analítica comercial.
8. Pruebas en teléfono y TV físicos.
Futuro sin iniciar: HeyGen, marketplace, nativo, corporativo, nuevas temporadas.

## Historial anterior (no es el estado vigente)

### Revisión previa
1. Revisar la primera pasada en este borrador: /app, /app/games y /app/white-elephant. No es rediseño completo.
2. Si Reyna vuelve a ver registro tras QR, capturar URL exacta antes/después; comparar origen y /we/join?code=..., no /app o /auth. Eliminar CTA confuso ya hecho; redirect histórico no reproducido. No cambiar visibilidad/publicar como solución.
3. Comprobar teléfono/TV físicos cuando Reyna revise. Navegador a 390/1440 y TV 1280/1920 verificados; no equivalen a dispositivos físicos.
4. Conservar conciliación y límites existentes de variantes (sin puerta inventada para Mystery Gifts, segmentos 3D de rueda con colores repetidos), QR y cola de Jolly.
5. No tocar borrador antiguo, cuenta/celebración de Reyna ni “team”; no copiar auth. No publicar/aceptar/fusionar hasta autorización expresa.
## Pulido de avisos — revisión posterior a 1628832
Pulido de avisos verificado; revisar throttling/retención segura de evidencia production (4 requests por refresh). No reutilizar legacy cache ni persistir authenticated_management_url single-use. Santa/WE Gratis funcionan tras 404 en cuenta propia aislada. Borrador4 sigue pendiente/intacto; pruebas físicas/SMTP/comercio real aún pendientes.

## Próxima revisión — cierre web, borrador 5
1. Reyna revisa suscripciones/guía/advertencia Santa. Comercio real NO listo; este borrador no debe confundirse con auth a016/mensajes moderados de 4.
2. Revisar combinación futura de 4 y 5 sin duplicar/revertir auth a016. Aprobación DB de 4 sigue pendiente y no respondida; 5 no tiene migraciones. Revisar conflictos docs/locales como indica WEB_RELEASE_CHECKLIST.
3. Antes de publicar: correo real de prueba/retorno Santa, asignación privada/wishlist/reapertura/avisos, QR WE desde joygather.app con 3 teléfonos propios y TV, Studio/RSVP/guardados. No usar fixture de borrador en producción ni grupos protegidos de Reyna.
4. Otro lote autorizado para webhook/ledger/segregación Sandbox, soporte/key/live/Stripe/precios/gestión real; no secretos en chat ni cargos reales ahora.
5. Futuro: Cards vídeo/audio, referidos/analítica comercial, Jolly voz/AI, cápsula 3D, marketplace/HeyGen/temporadas/corporativo/nativo. No declarar 18 módulos completos. Pruebas físicas/SMTP reales aún pendientes.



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

## Próximo paso autorizado
Revisión de Reyna en este borrador nuevo, sin publicar/aceptar ni tocar el antiguo. MysteryDoors requeriría propuesta y autorización para ampliar el servidor con una puerta explícita; por ahora se conserva presentación honesta. Revisar DRAFT_RECONCILIATION y evidencia en TESTING_REPORT.

## Historial de sesiones — contiene pendientes ya sustituidos
# Next session — current, 2026-12-09

## 2026-12-10 — Siguiente
- Pendiente: animación 3D para las variantes del Elefante; avisos fuera de la app (correo/push); probar en teléfono y TV reales; Fase 5; clave de pagos de producción; republicar.


## Última entrega — itinerario con IA
Celebraciones → Agenda permite describir la fiesta, elegir duración y generar una propuesta ES/EN con juegos, horarios y materiales. Anfitrión verificado en el servidor; AI Gateway funciona con `openai/gpt-6-astra`. Añadir a la agenda conserva los momentos existentes y persiste tras recargar. Generación real ES/EN en tamaño teléfono y 122 pruebas aprobadas; datos temporales eliminados. No publicado. La descripción/propuesta sin guardar es temporal; no crea partidas ni implanta créditos mensuales de los planes. Prueba de la dueña en teléfono físico sigue al final, junto a los pendientes anteriores.

## RevenueCat: bloqueo resuelto en Sandbox
La dueña corrigió los permisos de la misma clave; no volver a pedirla ni guardarla. API v2 lee JoyGather y su entitlement. Cuenta nueva con resource_missing se verifica como Gratis solo tras leer la configuración correcta. «Suscribirme» exige verificación del servidor y Sandbox; no habilitar pagos reales.

Compra mensual Sandbox real completada con cuenta temporal: «Pago completado», confirmación Premium desde API v2 y «Premium activo» después de recargar. 127 pruebas aprobadas. No hubo cobros reales ni publicación. Pendientes: cancelación/restauración, transición de expiración y comprobación física; las reglas de límites ya tenían pruebas, pero no se repitieron todos los beneficios con esta compra Sandbox.

## What passed
113 unit tests; 92 party, 21 core, 18 billing, 10 Premium-fixture security checks. Guest mobile browser flow: wish, capsule hidden then open on real deadline, Advent open/reload, photo upload/delete, host notice/read, whole-celebration cleanup with zero-storage readback. Wizard/ES/EN preferences and Free limits checked.

## Existing optional gaps (not silently declared done)
Cover upload; Secret Santa editing/redraw/automated notices; account export/deletion; older unknown orphan photos; extra White Elephant variants/AI credits. Phase 5 seasons and companies remains unbuilt. Traditions use working drawings; there are no 3D assets for tree/capsule/advent.

## Release
No publish or domain change. Owner's single real-phone round remains at the end. Use docs/OWNER_PHONE_CHECKLIST.md. Offline/PWA, real GPU/TV, camera QR/share apps, load testing, store billing/native packaging and store policies require separate validation. This is a web PWA, not a completed App Store/Google Play native submission.

## Preserve
Read AGENTS.md and current status; no destructive changes. Update status/changelog/testing/next-session every task. Private server verification and database gate are authority; existing records/published templates remain available. Cleanup jobs are created only by actual deletion and are owner-scoped. Do not delete unknown older orphan files automatically.


## Historial recuperado del borrador anterior — no son pruebas de esta entrega

# Next session — current, 2026-12-10

## 2026-12-10 — Pantalla grande corregida en el borrador
- Pendiente: que la dueña repita en su iPhone desde la vista del borrador «Abrir pantalla grande» y confirme que ya no abre joygather.app; probar en TV física.
- El borrador tiene actualizaciones de la aplicación sin traer (updates_available); no se actualizó ni fusionó en esta tarea. Actualizar solo cuando la dueña lo pida.

## Reconciliación completada
El borrador contiene sus correcciones y todos los cambios nuevos de la aplicación. No hay rutas perdidas; las once combinaciones manuales fueron revisadas. Suite final 157/157 en 31 archivos y compilación automática correcta. La configuración común aísla la verificación de facturación sin modificar los tres escenarios restaurados de StudioTab. No publicar ni fusionar sin petición de la dueña.

## Actualización 2026-12-09 — Reintento StudioTab
- Corregido: publicación fallida (incluido fallo del guardado previo) reintenta el flujo completo por la cola; autoguardado aislado reintenta solo guardar. La intención sobrevive a ediciones posteriores; clics repetidos no duplican las operaciones.
- 3 nuevas pruebas de StudioTab; suite **100/100 en 18 archivos**, compilación automática `build OK`. Los tres casos también pasan en Chromium 390×844 con cuenta temporal y escrituras reales del borrador; capturas revisadas, cero errores de ejecución.
- Dos celebraciones temporales, sus invitaciones y la cuenta eliminadas; lectura local confirma cero registros. Pendientes teléfono físico/Safari y varias pestañas; no se publicó ni fusionó.

## Cierre de Fase 1 — estado al 2026-12-09
1. Leer AGENTS.md, DEVELOPMENT_STATUS y TESTING_REPORT antes de continuar. Trabajar solo en este borrador hasta indicación de la dueña; no publicar ni fusionar.
2. **Primer lote implementado y verificado:** guardado/salida/publicación de invitaciones y tarjetas; eliminación confirmada White Elephant; estados y reintentos agenda/tareas/deseos; edición de grupos abiertos por su organizador. 97 pruebas pasan y compilación/TypeScript automáticos correctos. No volver a proponer la edición de grupo como función ausente.
3. Comprobar en teléfono físico (incluido Safari) salida inmediata y recuperación tras recarga, publicación, reintentos y edición de grupo. No prometer guardado de red después de un cierre forzado; la copia local y el aviso protegen los cambios cuando el navegador lo permite. Edición simultánea desde varias pestañas/dispositivos no verificada.
4. El bloqueo de edición de grupos sorteados/no organizadores fue comprobado en pruebas de UI; no se repitió un sorteo multiusuario ni la suite de aislamiento en esta sesión. Repetir la suite si en otro lote se cambian permisos/RPCs.
5. Los registros y la cuenta creados para este lote fueron eliminados en este borrador y verificados en lectura. Los datos de este borrador nunca se trasladan a la app.
6. Revisar con la dueña el siguiente lote de faltantes: cubierta, alcance de privacidad link/public, nuevo sorteo y avisos automáticos de Amigo Secreto, exportación/eliminación de cuenta y variantes adicionales de White Elephant según el alcance que apruebe.
7. Spline: caja y Jolly encendidos; Centro de Juegos encendido para la ruleta de Party TV en escritorio con efectos Full. Escenas autoalojadas; comprobación de la dueña en teléfono real pendiente. No reconstruirlas ni crear modalidades nuevas sin petición.
8. Juegos disponibles: White Elephant, Amigo Secreto, Trivia, Bingo, Ruleta, Votaciones, Clasificaciones y Party TV. Mis invitaciones, Tarjetas Mágicas, Recuerdos, notificaciones y tradiciones de Fase 3 existentes. Fase 5 no iniciada.
9. Mantener publicUrl() para enlaces. No cambiar conexiones/dominios sin una petición específica; el estado del dominio no se verificó en este lote.
10. Actualizar los cuatro documentos de estado tras cada tarea. No editar migraciones aplicadas ni cambiar permisos en tareas de interfaz.
Cover upload; Secret Santa redraw/automated notices; account export/deletion; older unknown orphan photos; extra White Elephant variants/AI credits. Organizer editing of open Secret Santa groups is built and tested. Phase 5 seasons and companies remains unbuilt. Traditions use working drawings; there are no 3D assets for tree/capsule/advent.

## 2026-12-10 — Integración White Elephant (bloqueada en la actualización del borrador)
- La CLI `lovable drafts` solo ofrece list/plan/restore/status/verify (conciliación posterior); la actualización la hace el botón Actualizar del editor o la herramienta de refresh. El último refresh reconstruyó la base del borrador desde main y volvió a ejecutar migraciones, lo que pondría en riesgo la cuenta de Reyna y la celebración 87af6885-…; no se ejecutó sin su decisión.
- Tras actualizar: `lovable drafts plan` → `restore --all` → combinar a mano; renumerar `0026_retry_pending_draft_migrations` detrás de 0026/0027 de main (idx, tag, snapshot prevId, `when` mayor); `drizzle-kit check`; `lovable drafts verify`; luego Variants.tsx + GameCenterScene con resultados del servidor.
- Hecho ya: texto de Inicio ya no anuncia Trivia como próxima.


## 2026-12-10 — White Elephant: bienvenida con Jolly en la sala de espera (borrador drft_01m9g0prmvf5gb2phyy3sdyfk1, sin aceptar ni publicar)
- Sala de espera del invitado (`src/features/elephant/LobbyWelcome.tsx`): Jolly protagonista (~260 px), nombre de la sala, «Ya estás dentro, {nombre}», «El anfitrión dará comienzo en un momento», contador real `jugadores de máximo` y nombres sacados de la foto del servidor, aviso de reconexión real. Sin cuenta atrás, sin botón de empezar.
- Jolly 3D en vivo solo con efectos Full/Soft, flag `spline_jolly` y sin movimiento reducido; saluda (`wave`) una vez por partida y pestaña al recibir `ready` (sessionStorage, no se repite con la consulta de 1,5 s ni al recargar). Botón opcional «Saludar a Jolly» solo cuando la escena está lista; no toca la partida.
- Respaldo: retrato fijo renderizado de la misma escena Jolly (`src/assets/jolly-lobby-poster.webp.asset.json`) para Minimal, movimiento reducido, flag apagado, sin WebGL o tiempo agotado; sin textos técnicos. No se modificaron escenas, HTML ni el controlador compartido.
- Cabecera de invitado compacta (una marca, ES/EN y efectos con área táctil de 44×44 px; sin selector de temporada ni Iniciar sesión) y pie mínimo solo con Privacidad/Términos (`src/app/layouts/GuestFooter.tsx`). Solo rutas /we/join, /we/play, /we/rejoin.
- Al empezar la partida la bienvenida y su escena se desmontan; el juego sigue igual.
- Pruebas: `src/test/we-lobby-greeting.test.ts` (saludo único). Navegador en el backend aislado del borrador con anfitrión de prueba y 5 invitados sin sesión en contextos separados: 390×844 ES, 320 EN (sin desbordar), escritorio con movimiento reducido, sin WebGL, escena bloqueada (timeout 15 s); eventos `ready` → `animationStart/End wave` una sola vez tras 4 consultas, saludo manual, recarga sin repetir, contador 5/6 sincronizado, al empezar: sin escena y solo el jugador en turno con «Abrir» habilitado.
- Límites: el flag apagado sigue la misma rama que Minimal (no se cambió el flag para probarlo); no probado en iPhone real (vista previa privada); capturas en Files `jolly-lobby/`.

- Pulido (mismo borrador): contador «N de M jugadores» / «N of M players» sin plural según N; controles de idioma y efectos de la cabecera de invitado medidos a 44×44 px en una sola fila a 320 px; la bienvenida se reinicia por partida (`key={g.id}`), así una sala nueva en la misma pestaña saluda y la recarga de la misma no repite.
