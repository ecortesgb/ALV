-- 075 — XP y monedas al jugar solo contra rivales del juego (Elías, 24 dic 2026: «debería poder haber juegos individuales
-- que no dependan de otros para poder jugar solo y seguir sumando»). ESCRITA, SIN APLICAR: espera su «Aplícala».
-- terminar_partida_sala exige una sala y de 2 a 8 personas; esto es aparte y no la toca. Sin tablas nuevas.
--   · El navegador solo dice qué minijuego, en qué nivel y en qué lugar quedó. Cuánto vale lo decide esta función.
--   · Como el resultado lo cuenta el propio aparato (no hay otra persona que lo confirme), vale menos que en grupo y tiene
--     su propio tope al día: 150 XP y 60 monedas, dentro de los 600 XP y 300 monedas de siempre.
--   · No guarda resultados de partida: no cuenta para el ranking de victorias ni para los logros de ALV PARTY.
--   · El motivo empieza con 'partida:' para que los topes de siempre también lo cuenten.

create function public.terminar_solo(p_juego text, p_nivel text, p_lugar int, p_rivales int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_juegos text[] := array['mj-bala', 'mj-desenfunda', 'mj-martillazo', 'mj-alto-total', 'mj-paracaidas', 'mj-plataforma'];
  v_dia timestamptz := date_trunc('day', now());
  v_motivo text; v_xp int; v_monedas int; v_hoy int; v_hoy_solo int; v_ultima timestamptz;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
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
