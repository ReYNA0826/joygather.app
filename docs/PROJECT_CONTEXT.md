# Project context — estado vigente (2026-12-10)
## Estado vigente — integración final web (borrador «Integración final web — Santa moderado + suscripciones», 2026-12-10, sin aceptar ni publicar)
- Integrados sobre main `1c7c70c`: borrador 4 (`a016b02` regreso al grupo tras login/registro; `25e6537` mensajes anónimos) y borrador 5 (`1628832`, `a6dba87` suscripciones verificadas, avisos, guía para participar). Docs combinados conservando ambos lotes; las secciones de abajo son historial.
- **Amigo Secreto — mensajes anónimos moderados (migración 0028, revisada y endurecida):** el servidor elige destinatario por el sorteo vigente (`drawn_at` como época); solo se entregan aprobados; organizador sin acceso; moderador (rol admin/moderator) no ve ni actúa sobre mensajes propios o dirigidos a él; cola paginada (máx. 50, filtro por grupo) sin nombres ni parejas; `ss_am_moderator()` sin parámetro (no consulta roles ajenos); idempotencia por `client_key`; límites 3 en revisión/10 por día; denuncia; auditoría también del envío; versión + bloqueo para concurrencia. UI en el grupo (enviar, mis mensajes, recibidos, denunciar) y cola en la lista de Amigo Secreto solo para moderadores.
- **RevenueCat (migración 0029):** `billing_entitlements.environment`; `billing_has_premium` exige `production`; webhook `/api/public/revenuecat-webhook` con Authorization en tiempo constante contra `REVENUECAT_WEBHOOK_AUTH`, tabla `billing_webhook_events` (id único → idempotencia), re-verificación API v2 en eventos de acceso, eventos Sandbox registrados y nunca aplicados. Restaurar, `managementUrl` y bloqueo de compra si ya es Premium vienen del borrador 5. **Cobros reales siguen apagados.**
- **Pendiente:** secreto `REVENUECAT_WEBHOOK_AUTH` ya guardado; falta configurar el webhook en RevenueCat tras aceptar; `has_role(uuid, role)` (anterior) sigue siendo invocable por usuarios con sesión — no se tocó porque lo usan las políticas; correo real, teléfono y TV físicos.

# Project context — 10 diciembre 2026
JoyGather — PWA premium bilingüe ES/EN para celebraciones. “Celebrate together. Remember forever.” / “Celebremos juntos. Recordemos para siempre.” Navidad es la única temporada activa.

JoyGather — PWA premium bilingüe (ES/EN) para celebraciones. Eslogan: "Celebrate together. Remember forever." / "Celebremos juntos. Recordemos para siempre." Navidad es la primera temporada; las demás serán archivos de tema.
## Stack vigente
TanStack Start React 19/TypeScript/Vite, TanStack Router file routes, TanStack Query; Tailwind v4/shadcn, i18next, Lovable Cloud con RLS; PWA generateSW registrado únicamente fuera de dev/preview. Escenas Spline originales self-hosted preservadas.

## Stack
- TanStack Start (React 19 + TypeScript, Vite), rutas de archivo en `src/routes`, TanStack Query.
- Tailwind CSS v4 + shadcn/ui, `motion`, i18next.
- vite-plugin-pwa (solo se registra en el sitio publicado).
- Lovable Cloud (Postgres con RLS, correo/contraseña, Google gestionado), Lovable AI Gateway, RevenueCat Web Billing (solo Sandbox).
## Dominio y estado
https://joygather.app conectado y público; última auditoría previa confirmó SHA 1c7c70c a 13:43:38 UTC. Este borrador 5 parte de esa base y no publica. publicUrl usa joygather.app salvo localhost; previews privados pueden pedir login de PLATAFORMA, no confundir con JoyGather.

## Dominio y enlaces
- Dominio elegido: **https://joygather.app** (su conexión no se verificó en este lote).
- `publicUrl()` (`src/lib/site.ts`): enlaces para compartir, QR, canonical y og:url apuntan siempre a joygather.app; solo localhost conserva su origen.
- Retorno tras iniciar sesión: `?next=` validado por `safeNextPath()` (`src/lib/next-path.ts`), con sessionStorage como respaldo de la misma pestaña.
## Alcance factual
Santa exige cuenta privada, WE invitados solo nombre; compartir usa apps del usuario, sin correos automáticos. Tradiciones/Memories/Joy AI y RevenueCat existen con límites: no comercio real habilitado, webhook pendiente, Sandbox no segregado y por eso pausado. No 18 módulos completos; futuras temporadas/marketplace/HeyGen/nativo después. Ver ROADMAP y WEB_RELEASE_CHECKLIST.

## Reglas de producto
Sin testimonios, cifras ni precios inventados; lo no construido dice "Próximamente / Coming soon" y está desactivado; demos etiquetadas "Demo"; sin cobros reales hasta aprobarlo.

Estado por módulo: `docs/DEVELOPMENT_STATUS.md`.
## Reglas
No inventar precios/pruebas sociales ni prometer funciones ausentes. Textos ES/EN, resultados/gates de juego y Premium del servidor, escenas nunca deciden resultados. Borrador 4 auth a016/mensajes moderados independiente y pendiente: no duplicar/revertir sus cambios al combinar docs/locales.
