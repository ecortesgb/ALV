-- 078 — Todo desbloqueado, menos los trajes secundarios (Elías, 24 dic 2026: «por hoy vamos a dejar todos los personajes
-- desbloqueados y los aros, solo los trajes secundarios de algunos podrían estar bloqueados … y que esos salgan en la
-- tienda, junto con comodines»). ESCRITA, SIN APLICAR: va después de la 077, al publicar.
--   · Personajes: solo quedan a la venta los trajes secundarios; lo que no se vende lo puede usar cualquiera.
--   · Aros: los marcados como libres los puede elegir cualquiera, sin comprarlos.
-- No borra compras ni aros ganados. Para volver atrás: aros_tienda.libre = false y activo = true a lo que se quiera vender.
-- La misma lista está en TRAJES_SECUNDARIOS (src/content/personajesTienda.ts).

do $guarda$
begin
  if md5(pg_get_functiondef('public.elegir_aro(text)'::regprocedure)) <> '0e27912965cb5630b13c67ee2a96aee1'
    or md5(pg_get_functiondef('public.estado_aros()'::regprocedure)) <> 'b3836cea746249dd9ec48c4e9908c884'
    or md5(pg_get_functiondef('public.niveles_sala(uuid)'::regprocedure)) <> '32329b15b8d538e0ee4087be7faceb71' then
    raise exception '078: las funciones de aros no son las de la 072'; end if;
end $guarda$;

update privado.catalogo_tienda_personajes set activo = false where activo and id not in (
  'superman-ojos-rojos', 'batman-returns', 'batman-excalibur', 'robin-dimensions', 'thor-minifig',
  'loki-minifig', 'wolverine-mascara', 'spider-man-negro', 'iron-man-mk42', 'joker-clasico',
  'joker-caballero-oscuro', 'mujer-maravilla-clasica', 'duende-verde-ultimate', 'venom-grande', 'harry-potter-quidditch',
  'cristiano-ronaldo-madrid-2018', 'cristiano-ronaldo-united-2008');

alter table privado.aros_tienda add column libre boolean not null default false;
update privado.aros_tienda set libre = true where activo;

-- ¿Puede usar este aro? Lo tiene o es libre. Solo la usan las funciones de abajo.
create function privado.puede_aro(p_jugador uuid, p_aro text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.aros_tienda t where t.id = p_aro and t.activo and t.libre)
      or exists (select 1 from privado.aros_jugador j where j.jugador = p_jugador and j.aro = p_aro);
$$;
revoke all on function privado.puede_aro(uuid, text) from public, anon, authenticated;

create or replace function public.estado_aros() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  return jsonb_build_object(
    'precio', (select min(t.precio) from privado.aros_tienda t where t.activo),
    'sagas', coalesce((select jsonb_agg(t.id order by t.id) from privado.aros_tienda t where t.activo), '[]'::jsonb),
    'mios', coalesce((select jsonb_agg(t.id order by t.id) from privado.aros_tienda t where privado.puede_aro(v_uid, t.id)), '[]'::jsonb),
    'elegido', (select e.aro from privado.aro_elegido e where e.jugador = v_uid and privado.puede_aro(v_uid, e.aro)));
end $$;

create or replace function public.elegir_aro(p_aro text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_aro is null then delete from privado.aro_elegido where jugador = v_uid; return; end if;
  if not privado.puede_aro(v_uid, p_aro) then raise exception 'no es tuyo'; end if;
  insert into privado.aro_elegido (jugador, aro) values (v_uid, p_aro)
    on conflict (jugador) do update set aro = excluded.aro;
end $$;

create or replace function public.niveles_sala(p_evento uuid) returns table (jugador uuid, nivel int, aro text)
language sql stable security definer set search_path = '' as $$
  select m.jugador,
         public.nivel_por_xp((select s.acumulada from privado.saldos_de(m.jugador) s limit 1)),
         (select e.aro from privado.aro_elegido e where e.jugador = m.jugador and privado.puede_aro(m.jugador, e.aro))
  from public.miembros_evento m
  where m.evento = p_evento
    and exists (select 1 from public.miembros_evento yo where yo.evento = p_evento and yo.jugador = (select auth.uid()));
$$;
