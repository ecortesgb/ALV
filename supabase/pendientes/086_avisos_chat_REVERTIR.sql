-- Deshace la 086: nadie recibe avisos con la app cerrada; el chat sigue igual. Pide su confirmación (lleva drop).
drop function if exists public.chat_avisos_guardar(text, text, text), public.chat_avisos_quitar(text), public.chat_avisos_para(uuid, uuid);
drop table if exists public.chat_avisos;
alter table public.chat_mensajes drop column if exists avisado;
