-- Reversión de la 067. La app sigue funcionando sin ella: si no puede nombrar relevo, la partida espera al anfitrión como antes.
drop trigger if exists miembros_quitar_relevo on public.miembros_evento;
drop function if exists privado.quitar_relevo();
drop function if exists public.nombrar_relevo(uuid, uuid);
update public.eventos set coanfitrion = null where coanfitrion is not null;
