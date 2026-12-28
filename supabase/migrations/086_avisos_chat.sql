-- 086 — Avisos del chat con la app cerrada (Elías, 27 dic 2026).
-- APLICADA el 27 dic 2026, con el sí de Elías. La función avisar-chat y su secreto AVISOS_LLAVES ya están en el servidor.
--
-- Cada aparato que acepta avisos guarda aquí la dirección que le dio su navegador. Es de UNA cuenta a la vez: si en ese
-- aparato entra otra, pasa a ser de ella. Las direcciones solo las lee el servidor (avisar-chat). El aviso dice quién
-- escribió, nunca el texto: la pantalla bloqueada la ve cualquiera.

create table public.chat_avisos (
  -- Solo servicios de avisos conocidos: el servidor le habla a esta dirección y no debe poder apuntarse a otro lado.
  endpoint text primary key check (char_length(endpoint) <= 1000 and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[!-~]+$'),
  jugador uuid not null references public.perfiles (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  creado timestamptz not null default now()
);
create index chat_avisos_jugador on public.chat_avisos (jugador, creado);
alter table public.chat_avisos enable row level security;
revoke all on public.chat_avisos from public, anon, authenticated;
grant select, delete on public.chat_avisos to service_role;
alter table public.chat_mensajes add column avisado boolean not null default false;

/** Este aparato recibe los avisos de quien tiene la sesión. Hasta 10 aparatos por cuenta: salen los más viejos. */
create function public.chat_avisos_guardar(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if not privado.chat_cuenta(v_yo) then raise exception 'sin permiso'; end if;
  insert into public.chat_avisos as a (endpoint, jugador, p256dh, auth) values (p_endpoint, v_yo, p_p256dh, p_auth)
    on conflict (endpoint) do update set jugador = excluded.jugador, p256dh = excluded.p256dh, auth = excluded.auth, creado = now();
  delete from public.chat_avisos a where a.jugador = v_yo and a.endpoint <> p_endpoint
    and a.endpoint not in (select x.endpoint from public.chat_avisos x where x.jugador = v_yo and x.endpoint <> p_endpoint order by x.creado desc limit 9);
end $$;
/** Este aparato (o, sin dirección, todos los míos) ya no recibe avisos. */
create function public.chat_avisos_quitar(p_endpoint text default null) returns void language sql security definer set search_path = '' as $$
  delete from public.chat_avisos a where a.jugador = (select auth.uid()) and (p_endpoint is null or a.endpoint = p_endpoint) $$;

/** Solo el servidor: a qué aparatos avisar de lo que acaba de escribir esa persona en ese chat. Cada mensaje avisa una vez.
 *  General y sala no avisan. Quien bloqueó al remitente, o fue bloqueado por él, tampoco recibe nada. */
create function public.chat_avisos_para(p_canal uuid, p_de uuid)
returns table (endpoint text, p256dh text, auth text, de text, grupo text) language plpgsql security definer set search_path = '' as $$
begin
  update public.chat_mensajes m set avisado = true where m.canal = p_canal and m.de = p_de and not m.avisado and m.creado > now() - interval '2 minutes';
  if not found then return; end if;
  return query
    select a.endpoint, a.p256dh, a.auth, p.nombre, c.nombre
      from public.chat_canales c join public.perfiles p on p.id = p_de
      join public.chat_miembros m on m.canal = c.id and m.jugador <> p_de
      join public.chat_avisos a on a.jugador = m.jugador
     where c.id = p_canal and c.tipo in ('directo', 'grupo') and privado.chat_cuenta(m.jugador) and not privado.chat_cortado(m.jugador, p_de)
       and exists (select 1 from public.chat_miembros y where y.canal = c.id and y.jugador = p_de);
end $$;

revoke all on function public.chat_avisos_guardar(text, text, text), public.chat_avisos_quitar(text), public.chat_avisos_para(uuid, uuid) from public, anon, authenticated;
grant execute on function public.chat_avisos_guardar(text, text, text), public.chat_avisos_quitar(text) to authenticated;
grant execute on function public.chat_avisos_para(uuid, uuid) to service_role;
