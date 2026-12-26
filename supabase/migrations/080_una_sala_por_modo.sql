-- 080 — Solo el administrador abre salas, y tiene una sola por modo (Elías, 26 dic 2026).
-- ESCRITA, SIN APLICAR: espera la autorización de Elías. No borra nada.
--
-- crear_evento: solo cuentas administradoras. Si ya hay una sala abierta de ese modo (mismo nombre) la devuelve en vez de abrir
--   otra, así cualquier aparato entra a la misma. Una sala con más de 12 horas sin partidas se cierra y se abre una nueva.
--   La sala espejo de «un aparato» (053) no se comparte: es de ese aparato.
-- mover_sala: al cambiar de modo con todos, la sala cambia de nombre y se cierra la que hubiera de ese modo.
-- lobby_abierto: ya no manda a nadie a una sala olvidada.
-- terminar_solo: la XP de jugar solo queda para el administrador, porque nadie más juega sin su sala.

create or replace function privado.sala_viva(p_evento uuid, p_inicia timestamptz)
returns boolean language sql stable security definer set search_path = '' as $$
  select greatest(p_inicia, coalesce((select max(p.creada) from public.partidas p where p.evento = p_evento), p_inicia)) > now() - interval '12 hours';
$$;
revoke all on function privado.sala_viva(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.crear_evento(p_nombre text, p_adulto boolean, p_drunk boolean)
returns table (id uuid, codigo text)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_nombre text := trim(p_nombre); v_codigo text; v_id uuid; intentos int := 0;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if not public.soy_admin() then raise exception 'solo el administrador abre salas'; end if;
  if v_nombre is null or char_length(v_nombre) not between 1 and 60 then raise exception 'nombre no válido'; end if;
  -- Dos aparatos que abren a la vez: el segundo espera y encuentra la sala del primero.
  perform pg_advisory_xact_lock(hashtext('sala:' || v_uid::text));
  update public.eventos e set cerrado = true, cerrado_en = now()
    where e.anfitrion = v_uid and not e.cerrado and not privado.sala_viva(e.id, e.inicia);
  if v_nombre <> 'ALV en un aparato' then
    select e.id, e.codigo into v_id, v_codigo from public.eventos e
      where e.anfitrion = v_uid and not e.cerrado and e.nombre = v_nombre order by e.inicia desc limit 1;
    if found then
      update public.eventos e set inicia = now() where e.id = v_id;
      insert into public.miembros_evento (evento, jugador) values (v_id, v_uid) on conflict do nothing;
      return query select v_id, v_codigo;
      return;
    end if;
  end if;
  if (select count(*) from public.eventos e where e.anfitrion = v_uid and not e.cerrado) >= 5 then raise exception 'demasiados eventos abiertos'; end if;
  loop
    v_codigo := upper(substr(translate(encode(extensions.gen_random_bytes(8), 'base64'), '+/=0O1IL', ''), 1, 6));
    exit when char_length(v_codigo) = 6 and not exists (select 1 from public.eventos e where e.codigo = v_codigo);
    intentos := intentos + 1;
    if intentos > 20 then raise exception 'no se pudo generar código'; end if;
  end loop;
  insert into public.eventos (codigo, nombre, anfitrion, adulto, drunk)
    values (v_codigo, v_nombre, v_uid, coalesce(p_adulto, false), coalesce(p_drunk, false)) returning eventos.id into v_id;
  insert into public.miembros_evento (evento, jugador) values (v_id, v_uid);
  return query select v_id, v_codigo;
end $$;
revoke execute on function public.crear_evento(text, boolean, boolean) from public, anon;
grant execute on function public.crear_evento(text, boolean, boolean) to authenticated;

create or replace function public.mover_sala(p_evento uuid, p_nombre text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_nombre is null or p_nombre not in ('ALV pantalla', 'ALV sin pantalla', 'ALV juego rápido') then raise exception 'modo no válido'; end if;
  perform pg_advisory_xact_lock(hashtext('sala:' || v_uid::text));
  if not public.soy_admin() or not exists (select 1 from public.eventos e
      where e.id = p_evento and e.anfitrion = v_uid and not e.cerrado and e.nombre <> 'ALV en un aparato') then
    raise exception 'sin permiso'; end if;
  update public.eventos e set cerrado = true, cerrado_en = now()
    where e.anfitrion = v_uid and not e.cerrado and e.nombre = p_nombre and e.id <> p_evento;
  update public.eventos e set nombre = p_nombre, inicia = now() where e.id = p_evento;
end $$;
revoke execute on function public.mover_sala(uuid, text) from public, anon;
grant execute on function public.mover_sala(uuid, text) to authenticated;

create or replace function public.lobby_abierto()
returns table (codigo text, miembros integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'sin sesión'; end if;
  return query
    select e.codigo::text, (select count(*)::integer from public.miembros_evento m where m.evento = e.id)
    from public.eventos e
    where not e.cerrado and e.nombre <> 'ALV en un aparato' and privado.sala_viva(e.id, e.inicia)
      and exists (select 1 from privado.administradores a where a.jugador = e.anfitrion)
    order by e.inicia desc
    limit 1;
end $$;
revoke execute on function public.lobby_abierto() from public, anon;
grant execute on function public.lobby_abierto() to authenticated;

-- Igual que en la 075, más la segunda validación.
create or replace function public.terminar_solo(p_juego text, p_nivel text, p_lugar int, p_rivales int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_juegos text[] := array['mj-bala', 'mj-desenfunda', 'mj-martillazo', 'mj-alto-total', 'mj-paracaidas', 'mj-plataforma'];
  v_dia timestamptz := date_trunc('day', now());
  v_motivo text; v_xp int; v_monedas int; v_hoy int; v_hoy_solo int; v_ultima timestamptz;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if not public.soy_admin() then raise exception 'solo en la sala del administrador'; end if;
  if p_juego is null or not (p_juego = any (v_juegos)) then raise exception 'juego no válido'; end if;
  if p_nivel is null or p_nivel not in ('facil', 'normal', 'dificil') then raise exception 'nivel no válido'; end if;
  if p_rivales is null or p_rivales not between 1 and 7 then raise exception 'rivales no válidos'; end if;
  if p_lugar is null or p_lugar not between 1 and p_rivales + 1 then raise exception 'lugar no válido'; end if;
  v_motivo := 'partida:solo:' || p_juego;

  -- Mismo orden de candados que terminar_partida_sala: primero monedas, luego XP.
  perform pg_advisory_xact_lock(hashtext('monedas:' || v_uid::text));
  perform pg_advisory_xact_lock(hashtext('xp:' || v_uid::text));

  -- Entre dos partidas pasan al menos 10 segundos (la más corta, Alto total, dura unos 15).
  select max(x.creado) into v_ultima from (
    select m.creado from public.movimientos_xp m where m.jugador = v_uid and m.motivo like 'partida:solo:%'
    union all
    select m.creado from public.movimientos_monedas m where m.jugador = v_uid and m.motivo like 'partida:solo:%') x;
  if v_ultima > now() - interval '10 seconds' then raise exception 'muy pronto'; end if;

  v_xp := case p_nivel when 'facil' then 8 when 'normal' then 12 else 16 end
        + case p_lugar when 1 then 6 when 2 then 3 else 0 end;
  v_monedas := case p_nivel when 'facil' then 2 when 'normal' then 3 else 4 end
             + case p_lugar when 1 then 2 when 2 then 1 else 0 end;

  select coalesce(sum(m.xp), 0), coalesce(sum(m.xp) filter (where m.motivo like 'partida:solo:%'), 0) into v_hoy, v_hoy_solo
    from public.movimientos_xp m where m.jugador = v_uid and m.tipo = 'ganada' and m.creado >= v_dia;
  v_xp := greatest(0, least(v_xp, 600 - v_hoy, 150 - v_hoy_solo));

  select coalesce(sum(m.cantidad), 0), coalesce(sum(m.cantidad) filter (where m.motivo like 'partida:solo:%'), 0) into v_hoy, v_hoy_solo
    from public.movimientos_monedas m where m.jugador = v_uid and m.motivo like 'partida:%' and m.creado >= v_dia;
  v_monedas := greatest(0, least(v_monedas, 300 - v_hoy, 60 - v_hoy_solo));

  if v_xp > 0 then
    insert into public.movimientos_xp (jugador, tipo, xp, motivo) values (v_uid, 'ganada', v_xp, v_motivo);
  end if;
  if v_monedas > 0 then
    insert into public.movimientos_monedas (jugador, cantidad, motivo) values (v_uid, v_monedas, v_motivo);
  end if;
  return jsonb_build_object('xp', v_xp, 'monedas', v_monedas);
end $$;
revoke execute on function public.terminar_solo(text, text, int, int) from public, anon;
grant execute on function public.terminar_solo(text, text, int, int) to authenticated;

-- Salas que otras cuentas dejaron abiertas (al 26 dic: cuatro, todas de «un aparato», de noviembre y diciembre).
update public.eventos e set cerrado = true, cerrado_en = now()
  where not e.cerrado and not exists (select 1 from privado.administradores a where a.jugador = e.anfitrion);
