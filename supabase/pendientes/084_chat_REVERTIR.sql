-- Deshace la 084. Borra todos los mensajes: pide el sí de Elías.
drop policy if exists chat_vivo_oir on realtime.messages;
drop policy if exists chat_vivo_hablar on realtime.messages;
drop function if exists public.chat_visita(), public.chat_perfiles(), public.chat_lista(), public.chat_enviar(uuid, text), public.chat_leido(uuid), public.chat_directo(uuid),
  public.chat_de_sala(uuid), public.chat_grupo_crear(text, uuid[]), public.chat_grupo_agregar(uuid, uuid[]), public.chat_grupo_salir(uuid), privado.chat_meter(uuid, uuid[]);
drop table if exists public.chat_mensajes, public.chat_leidos, public.chat_miembros, public.chat_visitas, public.chat_canales;
drop function if exists privado.chat_vivo(text, text), privado.chat_puede(uuid), privado.chat_cuenta(uuid);
