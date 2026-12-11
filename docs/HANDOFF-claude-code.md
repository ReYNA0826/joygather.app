# JoyGather — relevo para la sesión en la Mac (11-dic-2026)

## Objetivo de Reyna
1. Sacar JoyGather de Lovable y publicarla en **Vercel** con un **Supabase propio** (como sus otras apps).
2. Enviarla a **App Store y Google Play** con el mismo formato que Súper Conciencia (Capacitor).

## Estado comprobado
- El código completo vive en **Lovable** (proyecto `c793f54c-bc8d-440a-aa9d-4ec5baafaee9`). Reyna lo descargó a su Mac.
- Este repositorio (`ReYNA0826/joygather.app`) estaba vacío. La rama `claude/awesome-bell-mpu5jv` contiene **solo el envoltorio nativo** Capacitor (`ios/`, `android/`, `capacitor.config.ts`), no la web.
- `joygather.app` lo sirve Lovable (Cloudflare), y muestra una versión atrasada: `main` de Lovable (`18a1154`) tiene 4 entregas aceptadas sin publicar (portada real, Privacidad/Términos en plantilla, entrada por código en `/join`, arreglos de seguridad de Amigo Secreto y pantallas de TV).
- Base de datos actual: Lovable Cloud (`zclkinubwnvshjtxdilq`), no está en la cuenta de Supabase de Reyna. Casi sin datos: 4 cuentas, 0 celebraciones, 3 salas de Elefante, 3 tarjetas, 1 grupo de Amigo Secreto, 0 archivos. **Se puede empezar limpio.**
- El Supabase `mibshcwufqllgmslozak` es de **MultiCard Pro**, no de JoyGather. No tocarlo.
- Vercel (equipo `reynas-projects-1290dd25`) tiene tres proyectos conectados a este repo: `joygather.app`, `joygather.app-`, `joygather.app-gxux`. Sobran dos. Ninguno tiene el dominio `joygather.app`.

## Stack de la web (lo que hay que adaptar)
TanStack Start + React 19 + Vite 8 + nitro, Tailwind 4, Drizzle (33 migraciones en `drizzle/migrations`, 0000–0032), i18next ES/EN, PWA, Spline, RevenueCat Web Billing.

Piezas atadas a Lovable:
| Pieza | Dónde | Qué hacer |
|---|---|---|
| Compilación | `vite.config.ts` usa `@lovable.dev/vite-tanstack-config` (nitro → Cloudflare) | Configuración propia con preset de Vercel |
| Inicio de sesión OAuth | `src/integrations/lovable/index.ts` (`@lovable.dev/cloud-auth-js`) | Supabase Auth directo |
| IA del itinerario | `src/features/itinerary/generate.server.ts` (`@lovable.dev/ai-gateway`) | Proveedor propio con su clave; apagada hasta tenerla |
| Base de datos | `.env` apunta a `*.lovable.cloud` | Proyecto Supabase nuevo + aplicar las 33 migraciones + buckets de Storage |
| Secretos | En Lovable: `REVENUECAT_WEB_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`, clave de API v2 de RevenueCat | Reyna los vuelve a cargar en Vercel; nunca en el chat |

## Plan
1. Subir el código descargado a la rama `lovable-main` de este repo (sin reescribir historia).
2. Crear el Supabase de JoyGather (confirmar costo con Reyna) y aplicar migraciones; revisar con `scripts/security/rls_check.py`.
3. Adaptar las piezas de la tabla en una rama de trabajo; `npm run build` y `vitest` en verde.
4. Desplegar en un solo proyecto de Vercel, en dirección de prueba; recorrer registro, celebración, juegos y pantallas de TV.
5. Con el visto bueno de Reyna: mover el dominio `joygather.app` a Vercel y actualizar las URLs de retorno de autenticación y el webhook de RevenueCat (`/api/public/revenuecat-webhook`).
6. Tiendas: unir el envoltorio de `claude/awesome-bell-mpu5jv`; cobros nativos con `@revenuecat/purchases-capacitor` (Apple/Google no aceptan el cobro web); productos en App Store Connect y Play Console; Privacidad y Términos finales; pruebas en teléfono real.

## Reglas
- No publicar ni mover el dominio sin autorización expresa de Reyna.
- Cobros reales siguen apagados.
- No tocar los grupos y salas de prueba de Reyna en la base actual.
- Leer `AGENTS.md` y `docs/` del código exportado: explican las reglas de seguridad de cada módulo.
