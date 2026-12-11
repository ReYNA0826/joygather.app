# Fase 1 — Magic Cards

## Objetivo
Completar las tarjetas personalizadas de JoyGather antes de avanzar a la siguiente fase, sin reemplazar celebraciones, invitaciones, Secret Santa ni White Elephant.

## Qué construiremos
1. **Mis tarjetas:** listado real de tarjetas guardadas y acceso desde el inicio de la cuenta; crear, editar y eliminar con confirmación.
2. **Editor bilingüe:** destinatario, remitente, título y mensaje; fotografía o video opcional; estilos acordes con JoyGather y vista previa para teléfono y computadora.
3. **Guardado y publicación:** borrador con guardado automático y publicación explícita. Los cambios posteriores no alteran la tarjeta compartida hasta volver a publicar.
4. **Apertura animada:** reutilizar los efectos y las experiencias de apertura existentes, con alternativa accesible y movimiento reducido. No crear ni dar por existentes nuevas escenas de Spline.
5. **Entrega por enlace seguro:** el destinatario abre la tarjeta sin cuenta. Compartir por WhatsApp, SMS, correo, copiar enlace, opciones del teléfono y QR descargable, desde las propias aplicaciones del remitente.
6. **Privacidad:** borradores y archivos privados; el enlace permite ver únicamente la versión publicada de esa tarjeta. El creador puede revocar el enlace, sin envío automático ni acceso a otros datos.

## Orden de trabajo y comprobación
- Primero completar guardado, permisos y archivos; comprobar que una cuenta no accede a tarjetas de otra.
- Después completar editor, publicación y apertura del destinatario; probar el recorrido con una cuenta de prueba y un navegador separado sin sesión.
- Finalmente comprobar compartir, QR, español/inglés, teléfono y computadora, errores y movimiento reducido. Eliminar los datos y archivos de prueba.
- Actualizar los documentos de estado, pruebas, cambios y próxima sesión; corregir los indicadores desactualizados de la hoja de ruta con evidencia de lo que ya existe.

## Fuera de este bloque
- Sin pagos, precios, RevenueCat, IA, videos generados ni publicación de la aplicación.
- Sin Party TV general, trivia, bingo, árbol de deseos ni otras fases.
- La biblioteca 3D adicional seguirá pendiente hasta contar con escenas reales verificadas.

## Detalles técnicos
- Mantener TanStack Router, las rutas delgadas y el módulo independiente `src/features/cards`, con textos en los dos idiomas mediante i18next.
- Añadir estructura de tarjetas, versiones borrador/publicada y enlaces con tokens aleatorios almacenados únicamente como hash; RLS y permisos explícitos para todos los nuevos datos.
- Archivos en almacenamiento privado, con validación de formato/tamaño y acceso limitado al propietario o al enlace válido de la tarjeta publicada.
- Usar las operaciones de servidor y los patrones de acceso existentes; `publicUrl()` para enlaces y QR. Metadatos de las páginas sin exponer mensajes ni nombres privados.
- Añadir pruebas de validación y publicación; ampliar y ejecutar `scripts/security/rls_check.py`, además de las pruebas de regresión pertinentes.

## Criterio de finalización
Una persona puede crear y guardar una tarjeta con contenido real, publicarla, compartirla, abrirla sin cuenta desde otro navegador y revocar el acceso; los permisos y el recorrido completo quedan comprobados antes de marcar el bloque terminado.