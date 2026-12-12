import type { CapacitorConfig } from '@capacitor/cli';

// JoyGather es una web con servidor (TanStack Start en Vercel), así que
// la app nativa carga la web publicada en vez de una copia empaquetada.
// `www/` solo contiene la pantalla de «sin conexión».
const config: CapacitorConfig = {
  appId: 'com.dreameducation.joygather',
  appName: 'JoyGather',
  webDir: 'www',
  backgroundColor: '#103B30',
  server: {
    url: 'https://www.joygather.app',
    errorPath: 'offline.html',
    // www es la dirección principal. Se permite también joygather.app para que un enlace sin www no abra el navegador del teléfono.
    allowNavigation: ['joygather.app', 'www.joygather.app'],
  },
  ios: { contentInset: 'always' },
};

export default config;
