# JoyGather — app nativa (iOS + Android)

Envoltorio **Capacitor** de JoyGather, con el mismo formato que Súper Conciencia:
una sola base, dos proyectos nativos (`ios/` y `android/`).

## En qué se diferencia de Súper Conciencia

Súper Conciencia empaqueta su web dentro de la app (`dist/`). JoyGather se
construye en **Lovable** y necesita su servidor (cuentas, juegos en vivo, IA,
avisos de RevenueCat), así que la app nativa **carga `https://joygather.app`**.
Consecuencias:

- Lo que se publica en Lovable llega a la app sin subir una versión nueva a las tiendas.
- Solo hay que recompilar cuando cambia algo nativo (icono, permisos, plugins, versión).
- Sin internet, la app muestra `www/offline.html`.

## Identidad

| | |
|---|---|
| App ID (iOS y Android) | `com.dreameducation.joygather` |
| Nombre | JoyGather |
| Versión | 1.0.0 (build 1) |
| Plugins nativos | `@capacitor/app`, `@revenuecat/purchases-capacitor` 14.0.0 |

## Compilar (en la Mac)

```bash
npm install
```

```bash
npx cap sync
```

```bash
npx cap open ios
```

```bash
bash scripts/android-release.sh
```

- **iOS:** en Xcode, elegir el equipo de Dream Education en *Signing & Capabilities*, luego *Product → Archive*.
- **Android:** crear `android/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) con un keystore nuevo de JoyGather. No se sube al repo.

## Iconos y pantalla de inicio

Las fuentes están en `assets/`. Para regenerarlos:

```bash
npx @capacitor/assets generate --ios --android
```

## Pendiente antes de enviar a revisión

- [ ] Publicar en joygather.app la versión ya aceptada en Lovable.
- [ ] Cobros dentro de la app: en Lovable, usar el plugin nativo de RevenueCat cuando la app corre en iOS/Android (Apple y Google no aceptan el cobro web para suscripciones).
- [ ] Crear los productos en App Store Connect y Play Console, y las apps iOS/Android en el proyecto JoyGather de RevenueCat.
- [ ] Privacidad y Términos finales (hoy son plantillas con huecos).
- [ ] Enlaces de invitación y QR que abran la app (Universal Links / App Links).
- [ ] Fichas de tienda, capturas y cuenta demo para los revisores.
