# Cierre web — borrador 5, 10 diciembre 2026

## Entrega y límites
Base `1c7c70cb5e1fea622055d2e6d537e01c26d8df5d`. Este lote no publica, acepta, fusiona ni modifica RevenueCat, secretos, escenas, roles, permisos o migraciones. No toca borrador 4 `thr_un6fa0wr2r84`, su aprobación `santa_anonymous_messages`, ni sus datos. Cuenta y grupos de Reyna/team, e62…, 8AFNXN/Y8DCTQ/87af… intactos.

## Qué cambia
- `billing.server.ts` + `verification.ts`: REST v2 active_entitlements NO contiene entorno. Se contrasta con subscriptions: environment=production, gives_access y pertenencia al entitlement. Entorno desconocido, evidencia incompleta, discrepancia o respuesta fallida => no verificado; no se escribe un negativo como éxito.
- `billing.functions.ts`: no reutiliza filas antiguas sin procedencia de entorno; cada actualización vuelve al proveedor. Solo una respuesta confirmada escribe el acceso, por 120 segundos como máximo. Los errores no alteran filas existentes ni cancelan suscripciones. Una concesión antigua puede durar hasta su valid_until previo (máximo histórico 5 minutos); no se purga en este lote.
- Checkout real permanece apagado. Sandbox TAMBIÉN pausado: el almacenamiento actual no separa entornos. No existe autorización de prueba desde host, query, localStorage ni modo declarado por el SDK. El verificador puro admite política de test para pruebas de contrato, pero ningún servidor la activa ni escribe Sandbox en el acceso compartido.
- Planes: un único aviso guarda la clave/resultado y traduce al renderizar (ES→EN sin recarga); error/mismatch con role=alert, progreso/éxito con role=status. Reintento reemplaza el anterior y bloqueo sincrónico rechaza doble clic. Actualización manual independiente de que cargue el offering; resultados confirmados/error/pending ES/EN. Gestión solo mediante URL HTTPS del proveedor, sin credenciales y con noopener/noreferrer; sin URL se explica usar el enlace del correo original, no se inventa soporte ni se dice que cancelar ocurrió.
- Amigo Secreto: sorteo privado, reapertura con confirmación borra asignaciones y permite cambios; no borra lo visto/guardado fuera de la app. Se respeta plazo de inscripción. Avisos al volver a sortear son dentro de la app, no correos. No cambia ss_run_draw/ss_reopen.
- Guía compacta en listas de Santa/White Elephant: anfitrión inicia WE; invitado WE nombre sin cuenta; Santa cuenta privada; enlaces públicos joygather.app, guía práctica sin detalles internos del borrador; instrucciones de aislamiento solo en esta documentación.

## Evidencia de proveedor, no compra real
Contrato oficial leído el 10 dic: https://www.revenuecat.com/docs/api-v2/customer/resources y https://www.revenuecat.com/docs/api-v2/subscription-data-model; SDK instalado @revenuecat/purchases-js 1.81.0, CustomerInfo.managementURL y isSandbox revisados. Se usa subscription.management_url normal, NO un valor del cliente ni authenticated_management_url. Este último es una credencial de un solo uso con validez de 5 minutos según https://www.revenuecat.com/docs/api-v2/subscription y NO se solicita ni persiste.
Fixtures con IDs inventados y la forma oficial de respuesta reproducen que el verificador anterior aceptaba un active_entitlement sin distinguir Sandbox; el nuevo lo rechaza. Esto demuestra un defecto lógico, NO una compra real afectada ni una revocación real.
Historial: auditoría oficial anterior confirmó proyecto JoyGather, productos Web/Test y entitlement compartido; precios observados eran Sandbox, no producción. No se repitieron compras ni lecturas de otras apps.

## Pulido posterior a 1628832 — evidencia propia
- 19 tests focalizados en cuatro archivos; cinco de integración usan i18next real: error ES→EN sin recarga y único alert, retry exitoso reemplaza error, Free confirmado distinto, pending/botón/doble clic y mismatch traducido.
- Chromium 390×844: un único error real de proveedor tras actualizar y cambio a English desde UI sin recarga. Mismatch ES/EN comprobado con respuesta RPC simulada explícita, NO evidencia de una compra Sandbox ni producción explotada. Sin desbordamiento/errores de página; compras siguen deshabilitadas.
- Cuenta temporal propia en backend aislado: tras no-verificado/404 creó y leyó grupo Santa y partida WE clásicos por UI dentro de límites Gratis, sin Premium/compras; eliminados por UI. No se usó sesión Lucía ni grupos protegidos. Guía no muestra detalles internos del borrador en producto.
- Intentos de script corregidos: selector accesible English (no EN), ?lang fijaba español y cuenta guardaba inglés, ruta exacta de RPC para la respuesta simulada. No se declararon esos intentos como éxitos.
- No sumar las 48 pruebas anteriores como nuevas; siguen a continuación con su alcance original.

## Retención y volumen pendientes antes de lanzamiento amplio
Cada refresh exitoso sin paginación hace cuatro requests RevenueCat (projects, entitlements, active_entitlements, subscriptions); paginación puede añadir más y errores tempranos menos. No se reutiliza cache de estado. Revisar throttling y retención segura únicamente de resultados production con procedencia y validez antes de escala comercial. No recuperar legacy cache como evidencia; no SQL ni configuración nuevos en este pulido.

## Pruebas originales del lote 1628832
- 48 pruebas focalizadas en 9 archivos: verificador/proveedor/persistencia/restauración/Santa/QR; no se presenta la batería de otro borrador como nueva.
- Chromium localhost:8080 contra backend aislado del borrador, 390×844 y 1440×1000, ES/EN. Grupo propio creado por UI, 3 participantes con cuentas temporales propias en contextos separados, aviso de sorteo abierto y CANCELADO en cuatro combinaciones; grupos propios eliminados (UI para recorridos completos; API local restringida por dueño y nombre para el intento interrumpido). No se hizo ningún sorteo.
- Planes mostró offering y precios Sandbox del SDK (4,99 USD / 29,99 USD), dos botones Suscribirme deshabilitados, actualización real del servidor no verificada para cuenta nueva (404 del proveedor), sin URL de gestión inventada, sin desbordamiento horizontal ni errores de página. No prueba activación Premium de producción.
- Respuestas Premium/Free/pending/error y enlace seguro probados con mocks explícitos, no presentados como pagos/reembolsos reales.
- Capturas bajo /tmp/browser/web-close durante comprobación; compilación/TS los verifica el harness automático, no un build manual. No SMTP, dispositivo físico, compra, cancelación o reembolso real probado.

## Aceptar borradores 4 y 5 — consecuencias precisas
1. No aceptar ninguno mientras la dueña no autorice. Aceptar no equivale a publicar.
2. Borrador 4 contiene retorno auth a016 y mensajes moderados con una aprobación de cambio de estructura pendiente; este lote no la responde ni duplica ese retorno. Aceptarlo aplicaría sus cambios de estructura registrados, pero NO copiaría sus datos de prueba a la app.
3. Borrador 5 no contiene migraciones: aceptarlo lleva controles, copia y docs al código de la app; NO lleva sus cuentas/grupos de prueba ni habilita compras.
4. Revisar diferencias de locales Santa y docs DEVELOPMENT_STATUS/TESTING_REPORT/NEXT_SESSION/ROADMAP antes de combinar. Conservar auth a016 de 4, mensajes moderados autorizados de 4, controles de billing y advertencias exactas de 5. No sobrescribir con una versión vieja ni cherry-pick aquí.
5. Publicar solo tras pruebas de la versión combinada y autorización expresa, comprobando luego SHA y bundle realmente servidos en joygather.app.

## Antes de publicación — prioridad equipo y juegos
- Reyna: desde joygather.app crear grupo definitivo, presupuesto/fechas/plazo; enviar SOLO enlace definitivo. Tres cuentas de prueba propias completan login/signup/confirmación por correo real y retoman enlace. El retorno a016 de 4 no está en este lote; SMTP real sigue sin comprobar.
- Invitados Santa: cada uno ve solo su asignación/lista; organizador no ve parejas; confirmar reapertura en grupo de prueba, ajustar participantes/plazo y sortear de nuevo; revisar avisos dentro de la app.
- WE: QR host/TV exacto joygather.app/we/join?code=..., teléfono sin sesión Lovable/JoyGather entra con nombre; 3 teléfonos diferentes, reingreso, abrir/robar/bloquear/fin y sincronización TV 1920×1080. Jolly vivo/fallback con efectos y reduced motion conservados; no se reensayaron escenas aquí.
- Studio/RSVP: guardar/recargar/publicar diseño, invitado sin cuenta responde y anfitrión ve respuesta. Cards: publicar/abrir/revocar. Memorias: acceso privado y foto. No compartir fixture de borrador con producción.
- PWA/ES/EN: instalar, offline de respaldo, guardados/reingreso; accesibilidad y teléfono/TV físicos.

## Bloqueos pagos/comercio — requieren otro lote autorizado
- Webhook autenticado + ledger idempotente requieren estructura y secreto: PENDIENTES, no simulados.
- Entorno Sandbox segregado (incluidos gates DB), procedencia de grants y pruebas de revocación/transferencia/renovación/reembolso.
- Correos soporte proveedor/vendedor vacíos; confirmar Stripe/live, clave pública de producción y moneda/precios consultados al proveedor. Usar formulario seguro cuando corresponda, nunca chat.
- Confirmar management_url con suscripción legítima; no se ha visitado ni cancelado una real.
- No habilitar cargos reales hasta aceptación expresa y pruebas acordadas.
- Referidos/analítica comercial/admin de moderación requieren alcance propio; Cards vídeo/audio, Jolly voz/AI, cápsula 3D, marketplace, HeyGen, nuevas temporadas/corporativo/nativo siguen parciales o futuros. No declarar 18 módulos completos.

## Integración final (2026-12-10)
- [x] Borradores 4 y 5 combinados; migraciones 0028 (mensajes) y 0029 (entorno + webhook) aplicadas en el borrador.
- [x] `REVENUECAT_WEBHOOK_AUTH` guardado.
- [ ] Dueña: tras aceptar, crear el webhook en RevenueCat hacia `https://joygather.app/api/public/revenuecat-webhook` con ese valor en Authorization.
- [ ] Dueña: asignar rol de moderador a quien revisará mensajes (hoy solo admin).
- [ ] Correo real de registro → vuelve al grupo (desde joygather.app).
- [ ] Teléfono real: QR de TV → nombre → sala; ronda completa; movimiento reducido.
- [ ] Cobros reales: siguen apagados; requieren clave de producción, correos de soporte y retirar Test Store del entitlement.
