# RevenueCat — estado factual, borrador 5 (10 diciembre 2026)

## Configuración conocida — auditoría previa, no modificada aquí
JoyGather proj9ce92421; Web Billing + Test Store; entitlement joygather_premium incluye productos web/test. Offering default: $rc_monthly / $rc_annual y productos joygather_premium_monthly / joygather_premium_yearly. Historial Sandbox mostró USD 4.99/29.99; producción no confirmada. Precios visibles siempre vienen del offering SDK, nunca esta documentación. Correos soporte vacíos, webhook inexistente según auditoría anterior. No consultar/modificar otras apps, secretos o Stripe.

## Corrección factual
REST v2 active_entitlements no contiene entorno. subscriptions devuelve environment, gives_access, entitlements y management_url. El nuevo servidor exige corroboración production; mismatch/incompleto/404/403/outage no se guarda como Gratis confirmado. No se reutiliza cache heredada sin entorno. Solo éxito confirmado escribe por 120 segundos; concesiones previas pueden sobrevivir su validez histórica de hasta 5 minutos, sin purga/revocación en este lote.

Sandbox checkout está pausado además del real: no hay almacenamiento segregado ni política server-authorized para pruebas. El cliente isSandbox no autoriza acceso ni checkout. Esto conserva el backend aislado y no revoca/cancela suscripciones reales.

## Restauración/gestión
Actualizar suscripción consulta proveedor con identidad del usuario autenticado, incluso si el offering no carga. Mensajes ES/EN éxito/Free/error/pending. URL HTTPS provista por subscriptions, sin credenciales, noopener/noreferrer; ausencia => instrucciones del correo original, sin inventar soporte ni cancelación. Pruebas de gestión son fixtures; no cancelación real.

## Evidencia
Contrato oficial: https://www.revenuecat.com/docs/api-v2/customer/resources y /docs/api-v2/subscription-data-model. SDK @revenuecat/purchases-js 1.81.0. Fixtures con forma oficial y IDs inventados muestran defecto anterior de Sandbox, no recibos ni compras reales. UI real solo consulta offering/refresh, sin compras. La cuenta temporal nueva devuelve no verificado (404), no Gratis permanente.

## Pendiente separado y autorizado
Webhook autenticado/ledger idempotente (DB + secreto), Sandbox segregado/gates, reconciliación de renovaciones/transferencias/revocados/reembolsos, soporte, live/key/Stripe/precios y gestión real. Requiere formulario seguro cuando corresponda y autorización explícita; no habilitado en este lote. Ver WEB_RELEASE_CHECKLIST.

## Pulido de avisos y costes de lectura
Aviso único traducido desde clave de estado al renderizar; retry sustituye resultado, pendiente bloquea doble clic. management_url normal del subscription puede mostrarse; authenticated_management_url es credencial single-use 5 min, no se solicita/guarda. Cuatro requests RC por refresh exitoso sin paginación, sin reutilización del cache legado: throttling/retención segura solo production pendientes antes de lanzamiento amplio. Cuenta nueva 404 no-verificada no impidió crear grupo Santa y WE clásicos propios en backend aislado dentro de límites Gratis. No riesgo explotado en producción demostrado.

## Webhook (2026-12-10, borrador)
- Ruta: `POST /api/public/revenuecat-webhook`. Cabecera Authorization = valor del secreto `REVENUECAT_WEBHOOK_AUTH` (con o sin `Bearer `), comparación en tiempo constante.
- Cada evento se guarda una vez por `event.id`; reintentos duplicados responden 200 sin efecto. Si la re-verificación falla se responde 503 y se borra el registro para que RevenueCat reintente.
- Solo eventos `PRODUCTION` de acceso (compra, renovación, cancelación, expiración, reembolso, transferencia, etc.) re-verifican con API v2 y escriben `billing_entitlements` con `environment='production'`. Sandbox se registra y se ignora.
