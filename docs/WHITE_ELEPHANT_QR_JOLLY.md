# QR sin cuenta y Jolly — aceptación del borrador nuevo

**Solo** `drft_01m9ftx742fgrabbqkvhsvbkyw` / `thr_kul8q2lo102m`. Se conservan la conciliación oficial anterior y las variantes existentes; main, el borrador antiguo y la partida “team” de Reyna no se usaron para estas pruebas.

## Comprobación adicional — carga fallida Jolly
- **4/4** verificaciones reales adicionales: lobby temporal con 0 jugadores/25 regalos, iframe bloqueado y descartado a los 15 s, QR/tablero visibles, entrada sin sesión y TV actualizando el primer participante. Captura `jolly-timeout-tv.png`. No se usó la sala “team”. Sumadas al recorrido: **43 comprobaciones reales**, distintas de la suite de 200 tests.

## Resultado comprobado

- Ambos QR reales se decodificaron como `http://localhost:8080/we/join?code=<mismo código temporal>`. El generador compartido `publicUrl()` mantiene el origen de la vista previa; no dirige códigos del borrador a producción. La ruta pública no hereda el guard de `/app`.
- Dos contextos de navegador nuevos, sin sesión de JoyGather: QR TV y QR anfitrión → escribir nombre → entrar → ver el nombre y el mensaje de espera. El botón opcional «Iniciar sesión» de la cabecera no es un requisito de participación.
- Recargar y volver al QR en el mismo dispositivo conserva la misma plaza. La clave privada de plaza no permite leer otra partida ni cambiar sus regalos. No se guardaron claves privadas en la evidencia.
- Jolly emitió `ready` con `missing: []`. Con la carga del iframe retrasada tres segundos, el saludo pendiente `wave` se reprodujo al llegar `ready`.
- En una partida clásica temporal: entrada → `wave`; apertura → `giftOpen`; robo → `steal`; segundo robo y regalo bloqueado → `dance`; cierre → `victory`. Cada prueba recibió `animationStart` y `animationEnd` con el mismo id y comprobó diferencia visual entre capturas intermedia/final. Son reacciones de la escena existente, no comandos simulados.
- Recargar al terminar no volvió a reproducir la victoria. Minimal y reduced motion, incluso con Full guardado, no produjeron movimientos.
- **39/39** comprobaciones del recorrido real. **200/200** pruebas automáticas, 40 archivos; los 16 casos de cola/corner/adaptador son pruebas con mocks explícitos, distintas de la escena Spline real. Build automático `build OK`; no hubo build/typecheck manual.

## Corrección del adaptador

Una reacción pendiente más una activa; la última pertinente reemplaza el backlog, salvo victoria prioritaria. Caducidad pendiente 15 s y timeout de reproducción 8 s. `ready` repetido no dispara de nuevo; la finalización debe corresponder al id activo. Fallo/timeout no bloquea jugadas y no vuelve a ejecutar el comando interrumpido. La limpieza de efectos de desarrollo no descarta el saludo pendiente: el desmontaje real elimina listeners/timer y descarta naturalmente la instancia.

El saludo de primer lobby se recuerda por partida/tab. La primera lectura de una partida empezada o terminada establece una línea base, nunca reconstruye acciones antiguas. No se reconstruyeron Jolly, el regalo o Game Center ni se enviaron nombres personales a las escenas.

## Acceso de Lovable versus cuenta JoyGather

Las peticiones externas sin sesión de Lovable al origen de este borrador devolvieron **HTTP 401 / `Unauthorized` / `text/plain`** tanto en `/`, como en `/we/join?code=ABC123` y `/scenes/jolly.html`. El rechazo ocurre antes de cargar JoyGather: no es una pantalla de registro de JoyGather. El flujo sin cuenta de la app sí se verificó dentro del entorno local soportado, con la app y este borrador de datos reales.

No se cambió visibilidad, no se eludió la barrera ni se publicó. La versión ya publicada figura pública en una consulta de configuración de solo lectura, pero no contiene esta entrega y sus datos no son los de este borrador. **No se afirma que publicar resuelva el 401.** El acceso exterior sin sesión de Lovable y la prueba en dispositivos físicos quedan pendientes.

## Recorrido preparado para Reyna, sin usar “team”

1. Abrir [este borrador nuevo](https://id-preview-2--c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovable.app/app/white-elephant) por el acceso autorizado de Lovable y crear una partida propia de prueba. Solo el anfitrión inicia sesión en JoyGather.
2. Abrir su pantalla TV y comprobar que ambos QR apuntan al **mismo origen del borrador**, a `/we/join?code=...`, nunca a `/app` o `/auth` ni a la versión publicada.
3. Abrir el QR en un navegador sin sesión de **JoyGather**. Si Lovable solicita su propio acceso, detener la prueba exterior y registrar esa pantalla/URL; no desactivar controles ni confundir ambos registros. Un acceso autorizado a Lovable no equivale a iniciar sesión en JoyGather.
4. Dentro del acceso soportado, escribir un nombre y pulsar Entrar. Debe aparecer su nombre y la espera del anfitrión, sin crear una cuenta de JoyGather. Recargar y volver al QR: la cantidad de jugadores no debe aumentar por el reingreso. Otro dispositivo sin clave de plaza requiere el enlace de reingreso que emite el anfitrión.
5. Con tres jugadores temporales y el clásico, abrir un regalo, robarlo, abrir otro por el jugador al que se lo robaron y volver a robar el primero. Ver Jolly y comprobar que el segundo robo bloquea ese regalo. Terminar desde el anfitrión: reacción de victoria; recargar TV no debe repetirla.
6. Repetir con efectos Minimal o movimiento reducido: conservar tablero/resultado sin movimientos. Una carga fallida de Jolly no debe impedir entrar ni continuar.
7. Las cinco variantes y sus resultados autoritativos/Premium conservan la evidencia de la entrega anterior; no conceder Premium a Reyna para ensayarlas. Regalos Misteriosos sigue mostrando la caja real, no una puerta inventada.

No se declara probado un teléfono/TV físico por usar 390×844 y 1920×1080. Jolly no es un asistente conversacional ni de voz. No aceptar, fusionar, refrescar ni publicar ningún borrador automáticamente.

## Evidencia

`docs/evidence/white-elephant/qr-jolly/`: resultados sanitizados, QR decodificados, respuestas externas, capturas de pose y reporte de suite. Las salas temporales se identificaron por id para su limpieza exclusiva; no se copió la cuenta/celebración del borrador antiguo.

## 2026-12-10 — White Elephant: bienvenida con Jolly en la sala de espera (borrador drft_01m9g0prmvf5gb2phyy3sdyfk1, sin aceptar ni publicar)
- Sala de espera del invitado (`src/features/elephant/LobbyWelcome.tsx`): Jolly protagonista (~260 px), nombre de la sala, «Ya estás dentro, {nombre}», «El anfitrión dará comienzo en un momento», contador real `jugadores de máximo` y nombres sacados de la foto del servidor, aviso de reconexión real. Sin cuenta atrás, sin botón de empezar.
- Jolly 3D en vivo solo con efectos Full/Soft, flag `spline_jolly` y sin movimiento reducido; saluda (`wave`) una vez por partida y pestaña al recibir `ready` (sessionStorage, no se repite con la consulta de 1,5 s ni al recargar). Botón opcional «Saludar a Jolly» solo cuando la escena está lista; no toca la partida.
- Respaldo: retrato fijo renderizado de la misma escena Jolly (`src/assets/jolly-lobby-poster.webp.asset.json`) para Minimal, movimiento reducido, flag apagado, sin WebGL o tiempo agotado; sin textos técnicos. No se modificaron escenas, HTML ni el controlador compartido.
- Cabecera de invitado compacta (una marca, ES/EN y efectos con área táctil de 44×44 px; sin selector de temporada ni Iniciar sesión) y pie mínimo solo con Privacidad/Términos (`src/app/layouts/GuestFooter.tsx`). Solo rutas /we/join, /we/play, /we/rejoin.
- Al empezar la partida la bienvenida y su escena se desmontan; el juego sigue igual.
- Pruebas: `src/test/we-lobby-greeting.test.ts` (saludo único). Navegador en el backend aislado del borrador con anfitrión de prueba y 5 invitados sin sesión en contextos separados: 390×844 ES, 320 EN (sin desbordar), escritorio con movimiento reducido, sin WebGL, escena bloqueada (timeout 15 s); eventos `ready` → `animationStart/End wave` una sola vez tras 4 consultas, saludo manual, recarga sin repetir, contador 5/6 sincronizado, al empezar: sin escena y solo el jugador en turno con «Abrir» habilitado.
- Límites: el flag apagado sigue la misma rama que Minimal (no se cambió el flag para probarlo); no probado en iPhone real (vista previa privada); capturas en Files `jolly-lobby/`.

- Pulido (mismo borrador): contador «N de M jugadores» / «N of M players» sin plural según N; controles de idioma y efectos de la cabecera de invitado medidos a 44×44 px en una sola fila a 320 px; la bienvenida se reinicia por partida (`key={g.id}`), así una sala nueva en la misma pestaña saluda y la recarga de la misma no repite.
