# Reglas del código de ALV

- Ninguna clave en el código ni en comentarios. Al navegador solo la llave publicable de Supabase (`sb_publishable_...`); `tools/revisar-config.mjs` detiene el build si no lo es. Ejemplos en `.env.example`, sin valores reales.
- Tablas con RLS. Las funciones `SECURITY DEFINER` validan permisos dentro. XP, compras y datos secretos (respuestas, palabra del impostor, roles) solo los escriben funciones del servidor.
- Lo que llega del navegador se valida en la base. Nunca concatenar texto en SQL ni usar `dangerouslySetInnerHTML` con texto de jugadores. Errores al usuario: mensaje genérico.
- Un solo motor puro en `src/engine`; Anfitrión, Jugador y Pantalla leen sus vistas (`src/engine/vistas.ts`); la TV solo la vista pública. Contenido en `src/content`, con etiquetas de escenario, nivel (Temperatura o Voltaje, 1 a 5), categoría, esfuerzo y trago.
- Seguridad física: los filtros por lugar no se saltan; pasar solo con comodín; el trago nunca exige alcohol ni da XP; ningún reto de contacto sin consentimiento de los involucrados.
- Arquitectura: `docs/ALV_ARCHITECTURE_MAP.md`; convenciones: `docs/ALV_CODING_STANDARDS.md`.
- Producto: `docs/DOCUMENTO_MAESTRO.md`. Una PROPUESTA no se implementa como aprobada, lo DESCARTADO no se recupera y sus cambios llevan entrada en su historial.
