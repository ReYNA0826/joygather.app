# Roadmap — estado vigente (2026-12-10)
## Estado vigente — integración final web (borrador «Integración final web — Santa moderado + suscripciones», 2026-12-10, sin aceptar ni publicar)
- Integrados sobre main `1c7c70c`: borrador 4 (`a016b02` regreso al grupo tras login/registro; `25e6537` mensajes anónimos) y borrador 5 (`1628832`, `a6dba87` suscripciones verificadas, avisos, guía para participar). Docs combinados conservando ambos lotes; las secciones de abajo son historial.
- **Amigo Secreto — mensajes anónimos moderados (migración 0028, revisada y endurecida):** el servidor elige destinatario por el sorteo vigente (`drawn_at` como época); solo se entregan aprobados; organizador sin acceso; moderador (rol admin/moderator) no ve ni actúa sobre mensajes propios o dirigidos a él; cola paginada (máx. 50, filtro por grupo) sin nombres ni parejas; `ss_am_moderator()` sin parámetro (no consulta roles ajenos); idempotencia por `client_key`; límites 3 en revisión/10 por día; denuncia; auditoría también del envío; versión + bloqueo para concurrencia. UI en el grupo (enviar, mis mensajes, recibidos, denunciar) y cola en la lista de Amigo Secreto solo para moderadores.
- **RevenueCat (migración 0029):** `billing_entitlements.environment`; `billing_has_premium` exige `production`; webhook `/api/public/revenuecat-webhook` con Authorization en tiempo constante contra `REVENUECAT_WEBHOOK_AUTH`, tabla `billing_webhook_events` (id único → idempotencia), re-verificación API v2 en eventos de acceso, eventos Sandbox registrados y nunca aplicados. Restaurar, `managementUrl` y bloqueo de compra si ya es Premium vienen del borrador 5. **Cobros reales siguen apagados.**
- **Pendiente:** secreto `REVENUECAT_WEBHOOK_AUTH` ya guardado; falta configurar el webhook en RevenueCat tras aceptar; `has_role(uuid, role)` (anterior) sigue siendo invocable por usuarios con sesión — no se tocó porque lo usan las políticas; correo real, teléfono y TV físicos.

# Roadmap — estado factual 10 diciembre 2026

Leyenda: ✅ hecho · 🟡 parcial · ⏳ pendiente · 🔮 futuro. Detalle y evidencia por módulo en `docs/DEVELOPMENT_STATUS.md`. **La web no está completa.**
Implementado no significa lanzamiento comercial validado. Fuentes: código vigente y pruebas con alcance en TESTING_REPORT / WEB_RELEASE_CHECKLIST; no checks históricos de otros borradores.

## Fase 1 — base ✅
Portada, cuentas (incl. exportar/eliminar y regreso a la invitación tras registro), Celebration Hub (presupuesto = un campo importe+moneda, sin control de gastos), invitados/RSVP, Estudio con 8 diseños, QR, Amigo Secreto (🟡 faltan mensajes anónimos moderados), Elefante Blanco + TV + variantes, Tarjetas Mágicas (🟡 sin vídeo), admin de solo lectura (🟡 sin moderación), recuerdos y avisos en app.
## Fases 1A / 1B — implementadas con límites
Celebraciones/agenda/tareas/cohosts, Studio 8 diseños, invitados/RSVP por token, QR, Santa con cuentas/asignación privada/exclusiones/wishlist/reapertura y avisos en app; White Elephant clásico/variantes Premium/TV/Jolly y tarjetas con texto/foto. Memorias, exportar/eliminar cuenta, portada y administración mínima existen. Cards vídeo/audio y Jolly voz/AI no están construidos. QR va a joygather.app salvo localhost; no usar fixtures de borrador en producción. Pruebas físicas pendientes.

## Fase 2 — juegos ✅
Trivia, Bingo, Ruleta, Votaciones, Clasificaciones, Party TV con Centro de Juegos 3D.

## Fase 3 — tradiciones 🟡
✅ Árbol de Deseos, Cápsula del Tiempo, álbumes compartidos (Recuerdos), Calendario de Adviento (dibujados, sin 3D). ⏳ Lista de deseos inteligente con IA.

## Fase 4 — monetización e IA 🟡
✅ Joy AI itinerario + créditos (Gratis 3 / Premium 30), límites Gratis/Premium verificados en servidor, compra Sandbox con RevenueCat.
⏳ Clave de producción · catálogo maestro (PartyPass, tarjeta individual, paquetes 50/150 créditos, ledger/idempotencia/restaurar/reembolsos, beneficios para invitados) · conversación con Jolly · referidos · analítica comercial.

## Fase 5 — 🔮 futuro, no iniciada
Nuevas temporadas · versión corporativa · marketplace · apps nativas iOS/Android · experiencias HeyGen.
## Fase 2 — implementada
Trivia, Bingo, ruleta de desafíos, votaciones, clasificación y Party TV. Fuentes src/features/{trivia,bingo,party,elephant}; autoridad del servidor y escenas existentes conservadas. Pruebas históricas de juegos no se repitieron en borrador 5.

## Fase 3 — implementada parcialmente
Árbol, cápsula con fecha protegida, álbumes compartidos y Adviento existen en src/features/traditions y memories. Cápsula/árbol 3D no implementados; no declararlos pendientes completos ni terminados comercialmente.

## Fase 4 — integración, NO comercio real listo
Itinerario Joy AI y créditos 3/30; RevenueCat Web SDK/default offering, Premium verificado por servidor y gates DB. Borrador 5 exige evidencia explícita production, no reutiliza cache sin entorno y pausa checkout Sandbox/real. Webhook/ledger, Sandbox segregado, soporte proveedor, claves/live/precios de producción, gestión/cancelación real y pruebas reales pendientes. Referidos y analítica comercial no implementados. Fuente src/features/billing, itinerary; src/lib/billing.*.

## Fase 5 — futura
Otras temporadas, corporativo, marketplace, HeyGen y nativo iOS/Android/Capacitor/tiendas quedan después del cierre WEB.

## Orden inmediato
1. Revisar sin superseder borrador 4 (auth a016/mensajes moderados, aprobación pendiente) y borrador 5 independiente.
2. Validar recorrido de equipo Santa, QR WE/TV, Studio/RSVP con versión combinada y dispositivos propios.
3. Resolver pagos en lote separado; no activar cargos reales ahora.
4. Publicar exclusivamente con autorización. Base pública confirmada históricamente 1c7c70c a 13:43:38 UTC; este lote no redeploya ni reaudita producción.
