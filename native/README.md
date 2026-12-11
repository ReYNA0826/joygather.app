# JoyGather — envoltorio nativo (iOS y Android)

Capacitor. La app abre `https://joygather.app` dentro de una vista web; `www/` solo tiene la pantalla de «sin conexión».
Esta carpeta tiene su propio `package.json`: no forma parte de la compilación web de Vercel.

```bash
cd native
npm install
npx cap sync
npx cap open ios      # o: npx cap open android
```

Identificador en ambas tiendas: `com.dreameducation.joygather`. Versión 1.0.0 (1).

Pendiente antes de enviar a tiendas: cobros nativos con `@revenuecat/purchases-capacitor` (Apple y Google no aceptan el cobro web),
«Iniciar sesión con Apple» si se ofrece Google, y prueba en teléfono real (incluido el micrófono de Jolly).
