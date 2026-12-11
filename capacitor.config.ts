import type { CapacitorConfig } from '@capacitor/cli';

// JoyGather se construye en Lovable (TanStack Start, con servidor), así que
// la app nativa carga la web publicada en vez de una copia empaquetada.
// `www/` solo contiene la pantalla de «sin conexión».
const config: CapacitorConfig = {
  appId: 'com.dreameducation.joygather',
  appName: 'JoyGather',
  webDir: 'www',
  backgroundColor: '#103B30',
  server: {
    url: 'https://joygather.app',
    errorPath: 'offline.html',
  },
  ios: { contentInset: 'always' },
};

export default config;
