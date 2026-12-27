-- Deshace la 085: se pierden amistades y bloqueos; el chat de la 084 queda como estaba. Pide su confirmación (lleva drop).
drop function if exists public.chat_relaciones(), public.chat_amigo(uuid), public.chat_amigo_quitar(uuid), public.chat_bloquear(uuid, boolean);
alter policy chat_mensajes_leer on public.chat_mensajes using (privado.chat_puede(canal));
create or replace function privado.chat_puede(p_canal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_canales c
    where c.id = p_canal and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.mayor_18) and (
      c.tipo = 'general'
      or (c.tipo = 'sala' and exists (select 1 from public.miembros_evento m where m.evento = c.evento and m.jugador = (select auth.uid())))
      or (c.tipo in ('directo', 'grupo') and exists (select 1 from public.chat_miembros m where m.canal = c.id and m.jugador = (select auth.uid()))))) $$;
create or replace function public.chat_perfiles()
returns table (id uuid, nombre text, figura jsonb, nivel int, visto timestamptz, rapida boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.chat_cuenta((select auth.uid())) then return; end if;
  return query
    select p.id, p.nombre,
           (select to_jsonb(f.figura) from public.figuras_jugador f where f.jugador = p.id and f.activa limit 1),
           public.nivel_por_xp((select s.acumulada from privado.saldos_de(p.id) s limit 1)), v.visto, p.rapida
      from public.perfiles p left join public.chat_visitas v on v.jugador = p.id
     where p.mayor_18 and not p.invitado and p.id <> (select auth.uid())
     order by v.visto desc nulls last, lower(p.nombre)
     limit 200;
end $$;
create or replace function public.chat_lista()
returns table (id uuid, tipo text, nombre text, evento uuid, miembros uuid[], texto text, de uuid, creado timestamptz, sin_leer int)
language plpgsql stable security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if v_yo is null then return; end if;
  return query
    select c.id, c.tipo, c.nombre, c.evento,
           case when c.tipo in ('directo', 'grupo') then (select array_agg(m.jugador) from public.chat_miembros m where m.canal = c.id) end,
           u.texto, u.de, u.creado,
           (select count(*)::int from (select 1 from public.chat_mensajes x where x.canal = c.id and x.de <> v_yo
              and x.creado > coalesce(l.hasta, case when c.tipo = 'general' then now() else '-infinity'::timestamptz end) limit 100) n)
      from public.chat_canales c
      left join public.chat_leidos l on l.canal = c.id and l.jugador = v_yo
      left join lateral (select x.texto, x.de, x.creado from public.chat_mensajes x where x.canal = c.id order by x.creado desc limit 1) u on true
     where privado.chat_puede(c.id)
       and (c.tipo <> 'sala' or exists (select 1 from public.eventos e where e.id = c.evento and not e.cerrado and e.inicia > now() - interval '24 hours'))
       and (c.tipo <> 'directo' or (u.creado is not null and (select count(*) from public.chat_miembros m where m.canal = c.id) = 2))
     order by coalesce(u.creado, c.creado) desc
     limit 100;
end $$;
create or replace function public.chat_directo(p_con uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_par text; v_id uuid;
begin
  if p_con is null or p_con = v_yo or not privado.chat_cuenta(v_yo) or not privado.chat_cuenta(p_con) then raise exception 'sin permiso'; end if;
  v_par := least(v_yo::text, p_con::text) || ':' || greatest(v_yo::text, p_con::text);
  insert into public.chat_canales (tipo, par, creado_por) values ('directo', v_par, v_yo) on conflict (par) do nothing;
  select c.id into v_id from public.chat_canales c where c.par = v_par;
  insert into public.chat_miembros (canal, jugador) values (v_id, v_yo), (v_id, p_con) on conflict do nothing;
  return v_id;
end $$;
create or replace function privado.chat_meter(p_canal uuid, p_gente uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_gente), 0) not between 1 and 13 then raise exception 'grupo no válido'; end if;
  if exists (select 1 from unnest(p_gente) g where not privado.chat_cuenta(g)) then raise exception 'grupo no válido'; end if;
  perform 1 from public.chat_canales c where c.id = p_canal for update;
  insert into public.chat_miembros (canal, jugador) select p_canal, g from unnest(p_gente) g on conflict do nothing;
  if (select count(*) from public.chat_miembros m where m.canal = p_canal) > 14 then raise exception 'grupo lleno'; end if;
end $$;
drop function if exists privado.chat_bloquee(uuid), privado.chat_cortado(uuid, uuid);
drop table if exists public.chat_amigos, public.chat_bloqueos;
