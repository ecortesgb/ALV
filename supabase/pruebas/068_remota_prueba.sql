-- Prueba de la 068 en la base remota. Termina SIEMPRE con una excepción: nada queda guardado. Se corre con permiso de Elías.
-- Termina partidas de verdad por terminar_partida_sala (como el anfitrión), antes y después de la 068, y lee sus resultados.
do $prueba$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  ev uuid; p uuid; u uuid; r text := ''; t text; n int; n2 int; n3 int; yo text := current_user; caso int; j text; cfg jsonb; a1 text; a2 text;
begin
  foreach u in array array[a, b, c, d] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
      values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba_' || left(u::text, 8) || '@jugadores.alv.invalid', '', now(), now());
  end loop;
  insert into public.perfiles (id, nombre) select x, 'prueba_' || left(x::text, 6) from unnest(array[a, b, c, d]) x on conflict (id) do nothing;
  update public.perfiles set mayor_18 = true, invitado = false where id in (a, b, c, d);
  insert into public.eventos (codigo, nombre, anfitrion) values ('PRB068', 'Prueba 068', a) returning id into ev;
  insert into public.miembros_evento (evento, jugador) select ev, x from unnest(array[a, b, c, d]) x on conflict do nothing;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select proacl::text into a1 from pg_proc where oid = 'privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure;

  -- Equipo x: A, B y C con 2 puntos cada uno (suma 6, promedio 2). Equipo y: D con 4 (promedio 4).
  for caso in 1..4 loop
    if caso = 2 then
      drop table if exists _res;   -- en la vida real cada partida es su propia transacción
      execute $m$-- 068 — Equipos de distinto tamaño en los resultados de la nube (Elías, 17 dic 2026). APLICADA el 2026-12-17 con su permiso.
-- La pantalla cuenta el promedio de cada equipo en los juegos donde todos contestan cada ronda (Maestro 6A, regla 6), pero la
-- nube sumaba: con equipos desiguales el ranking podía guardar a otro ganador. Misma función de la 061; cambia solo cómo se
-- calcula el valor del grupo. `puntos_grupo` sigue siendo la suma. Sin tablas ni permisos nuevos; no toca filas guardadas.
-- Si cambia MOTORES_PROMEDIO hay que cambiar esta lista (lo revisa src/engine/promedioNube.test.ts).
create or replace function privado.guardar_resultados(p_partida uuid, p_evento uuid, p_juego text, p_resultados jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_arr jsonb; v_cfg jsonb; v_plan int; v_mod text; v_drunk boolean; v_herr text; v_temprano boolean;
  v_rondas int; v_registrados int; v_unidades int; v_premiados int; v_cuenta boolean; v_con_puntos boolean; v_n int;
  -- Juegos donde todos contestan cada ronda: los mismos que promedia la pantalla (MOTORES_PROMEDIO, src/engine/partida.ts).
  v_prom boolean := p_juego = any (array['que-prefieres', 'mas-probable', 'yo-nunca', 'impostor', 'trivia', 'verdadera', 'mejor-respuesta']);
begin
  -- Arranque de la partida: la acción «arranque» que mandó el anfitrión o el coanfitrión.
  select a.datos into v_arr from public.acciones a join public.eventos e on e.id = p_evento
    where a.partida = p_partida and coalesce(a.datos ->> '_tipo', a.tipo) = 'control' and a.datos ->> 'que' = 'arranque'
      and a.jugador in (e.anfitrion, e.coanfitrion)
    order by a.n limit 1;
  v_cfg := case when jsonb_typeof(v_arr -> 'cfg') = 'object' then v_arr -> 'cfg' else '{}'::jsonb end;
  v_plan := privado.entero(v_arr -> 'rondas', 1, 40);
  v_mod := case when (v_cfg ->> 'modalidad') in ('parejas', 'equipos', 'sexos') then v_cfg ->> 'modalidad' else 'individual' end;
  v_drunk := coalesce(v_cfg -> 'drunk' = 'true'::jsonb, false);
  v_herr := case when (v_cfg #>> '{verdadReto,herramienta}') ~ '^[a-z]{1,20}$' then v_cfg #>> '{verdadReto,herramienta}' end;
  -- Terminada antes de tiempo = el anfitrión (o el coanfitrión) mandó «terminar».
  select exists (select 1 from public.acciones a join public.eventos e on e.id = p_evento
    where a.partida = p_partida and coalesce(a.datos ->> '_tipo', a.tipo) = 'control' and a.datos ->> 'que' = 'terminar'
      and a.jugador in (e.anfitrion, e.coanfitrion)) into v_temprano;

  create temp table if not exists _res (j uuid primary key, pts int, lug int, ron int, ret int, d jsonb, eq text, reg boolean,
    grp text, suma int, valor numeric, ulugar int, mvp boolean) on commit drop;
  truncate _res;

  insert into _res (j, pts, lug, ron, ret, d, reg)
  select distinct on (s.j) s.j, s.pts, s.lug, s.ron, s.ret, s.d, not coalesce(p.invitado, true)
  from (
    select case when x ->> 'jugador' ~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' then (x ->> 'jugador')::uuid end j,
           privado.entero(x -> 'puntos', -999, 999) pts, privado.entero(x -> 'lugar', 1, 8) lug,
           privado.entero(x -> 'rondas', 0, 40) ron, coalesce(privado.entero(x -> 'retos', 0, 40), 0) ret,
           case when jsonb_typeof(x -> 'datos') = 'object' then x -> 'datos' else '{}'::jsonb end d
    from jsonb_array_elements(p_resultados) x
  ) s
  join public.miembros_evento m on m.evento = p_evento and m.jugador = s.j
  left join public.perfiles p on p.id = s.j
  where s.j is not null;

  get diagnostics v_n = row_count;
  if v_n = 0 then return 0; end if;

  -- Grupo de cada quien, del arranque (solo en parejas, equipos o ALVersus).
  if v_mod <> 'individual' and jsonb_typeof(v_cfg -> 'jugadores') = 'array' then
    update _res r set eq = c.eq from (
      select y ->> 'id' id, nullif(left(y ->> 'equipo', 40), '') eq from jsonb_array_elements(v_cfg -> 'jugadores') y
    ) c where c.id = r.j::text;
  end if;
  update _res r set grp = g.k from (
    select eq, string_agg(j::text, '+' order by j::text) k from _res where eq is not null group by eq
  ) g where g.eq = r.eq;

  -- Valor para ordenar: puntos (propios o del grupo). Si falta algún puntaje (aparato viejo), el lugar que mandó.
  v_con_puntos := not exists (select 1 from _res where pts is null);
  if v_con_puntos then
    update _res r set valor = r.pts where true;
    -- Puntos del grupo, igual que la pantalla (puntosPorEquipo): cuentan todos los del arranque, también quien ya salió de la
    -- sala. En los juegos de v_prom vale el promedio con un decimal (6A del Maestro); en los de turnos, la suma.
    update _res r set suma = g.suma, valor = case when v_prom then floor(g.suma * 10.0 / g.n + 0.5) / 10 else g.suma end
    from (
      select c.eq, coalesce(sum(p.pts), 0)::int suma, count(*)::int n
      from (select distinct on (y ->> 'id') y ->> 'id' id, left(y ->> 'equipo', 40) eq
            from jsonb_array_elements(case when jsonb_typeof(v_cfg -> 'jugadores') = 'array' then v_cfg -> 'jugadores' else '[]'::jsonb end) y) c
      left join (select distinct on (x ->> 'jugador') x ->> 'jugador' id, privado.entero(x -> 'puntos', -999, 999) pts
                 from jsonb_array_elements(p_resultados) x) p on p.id = c.id
      group by c.eq
    ) g where g.eq = r.eq;
  else
    update _res r set valor = -coalesce(r.lug, 8) where true;
  end if;

  -- Lugar por unidad (jugador o grupo), con empates 1, 1, 3 (T1). Las unidades sin grupo son jugadores sueltos.
  with u as (select coalesce(eq, j::text) k, max(valor) v from _res group by 1),
       l as (select k, rank() over (order by v desc) lugar from u)
  update _res r set ulugar = l.lugar from l where l.k = coalesce(r.eq, r.j::text);
  select count(distinct coalesce(eq, j::text)) into v_unidades from _res;
  v_premiados := case when v_unidades >= 6 then 3 when v_unidades >= 4 then 2 else 1 end;   -- T3: misma regla que la XP

  select coalesce(max(ron), 0), count(*) filter (where reg) into v_rondas, v_registrados from _res;
  -- T2, T6, T9: cuenta si no es Bienvenida, hay 2+ cuentas registradas, se jugó al menos 1 ronda y, si se terminó
  -- antes de tiempo, al menos la mitad de lo planeado y un mínimo de 3. Una partida que acaba sola (El impostor al
  -- atrapar a todos) cuenta completa.
  v_cuenta := p_juego <> 'bienvenida' and v_registrados >= 2 and v_rondas >= 1
              and (not v_temprano or v_rondas >= greatest(3, ceil(coalesce(v_plan, 6) / 2.0)));

  -- MVP (D1, T14): el de más puntos; en grupos, entre los integrantes de los grupos en 1.º. Empates: compartido.
  -- En individual, lugar 1 ya es «el de más puntos»; en grupos, son los integrantes de los grupos en 1.º.
  update _res set mvp = false where true;
  if v_con_puntos then
    update _res r set mvp = true
    where r.ulugar = 1 and r.pts > 0 and r.pts = (select max(x.pts) from _res x where x.ulugar = 1);
  end if;

  insert into public.resultados_partida (partida, jugador, evento, juego, modalidad, grupo, puntos, puntos_grupo, lugar, unidades,
    cuenta, puntos_alv, mvp, rondas, rondas_plan, retos, datos)
  select p_partida, r.j, p_evento, p_juego, v_mod, r.grp, r.pts,
         case when r.eq is not null and v_con_puntos then r.suma end,
         least(r.ulugar, 8), v_unidades, v_cuenta,
         case when v_cuenta and r.ulugar <= v_premiados then 4 - r.ulugar else 0 end,
         r.mvp, coalesce(r.ron, v_rondas), v_plan, least(r.ret, 40),
         jsonb_strip_nulls(jsonb_build_object(
           'impostor',     case when jsonb_typeof(r.d -> 'impostor') = 'boolean' then r.d -> 'impostor' end,
           'atrapado',     case when jsonb_typeof(r.d -> 'atrapado') = 'boolean' then r.d -> 'atrapado' end,
           'votoImpostor', privado.entero(r.d -> 'votoImpostor', 0, 40),
           'votosRecibidos', privado.entero(r.d -> 'votosRecibidos', 0, 40),
           'reto',         privado.entero(r.d -> 'reto', 0, 40),
           'peorLugar',    privado.entero(r.d -> 'peorLugar', 1, 8),
           'tomo',         case when v_drunk then privado.entero(r.d -> 'tomo', 0, 40) end,   -- D7: solo con Drunk
           'drunk',        case when v_drunk then true end,
           'herramienta',  v_herr))
  from _res r where r.reg
  on conflict (partida, jugador) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
$m$;
    end if;
    j := case caso when 3 then 'mimica' else 'trivia' end;
    cfg := case when caso = 4 then '{}'::jsonb else jsonb_build_object('modalidad', 'equipos', 'jugadores', jsonb_build_array(
      jsonb_build_object('id', a, 'equipo', 'x'), jsonb_build_object('id', b, 'equipo', 'x'),
      jsonb_build_object('id', c, 'equipo', 'x'), jsonb_build_object('id', d, 'equipo', 'y'))) end;
    insert into public.partidas (evento, juego, semilla) values (ev, j, 0) returning id into p;
    insert into public.acciones (id, partida, jugador, tipo, datos) values ('arr-' || p, p, a, 'control', jsonb_build_object('que', 'arranque', 'rondas', 5, 'cfg', cfg));
    perform set_config('role', 'authenticated', true);
    perform public.terminar_partida_sala(p, j, 4, jsonb_build_array(
      jsonb_build_object('jugador', a, 'rondas', 5, 'retos', 0, 'lugar', 2, 'puntos', 2),
      jsonb_build_object('jugador', b, 'rondas', 5, 'retos', 0, 'lugar', 2, 'puntos', 2),
      jsonb_build_object('jugador', c, 'rondas', 5, 'retos', 0, 'lugar', 2, 'puntos', 2),
      jsonb_build_object('jugador', d, 'rondas', 5, 'retos', 0, 'lugar', 1, 'puntos', 4)));
    perform set_config('role', yo, true);
    select string_agg(case x.jugador when a then 'A' when b then 'B' when c then 'C' else 'D' end || x.lugar || '/' || x.puntos_alv || '/g' || coalesce(x.puntos_grupo::text, '-') || case when x.mvp then 'mvp' else '' end, ' '
      order by array_position(array[a, b, c, d], x.jugador)) into t from public.resultados_partida x where x.partida = p;
    select count(*) into n from public.movimientos_xp m where m.partida = p;
    select count(*) into n2 from public.movimientos_monedas m where m.partida = p;
    select count(*) into n3 from public.logros_jugador l where l.jugador in (a, b, c, d);
    r := r || ' | ' || caso || ') ' || (array['ANTES trivia', 'DESPUES trivia', 'DESPUES mimica', 'DESPUES individual'])[caso] || ': ' || coalesce(t, 'SIN FILAS') || ', XP ' || n || ', monedas ' || n2 || ', logros ' || n3;
  end loop;

  -- Quien no es anfitrión no termina, y nadie llama directo a la función interna.
  insert into public.partidas (evento, juego, semilla) values (ev, 'trivia', 0) returning id into p;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin perform public.terminar_partida_sala(p, 'trivia', 2, '[]'::jsonb); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | 5) B termina: ' || t;
  begin perform privado.guardar_resultados(p, ev, 'trivia', '[]'::jsonb); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | 6) B directo: ' || t;
  select count(*)::text into t from public.resultados_partida;
  r := r || ' | 7) B lee filas: ' || t;
  select count(*)::text into t from public.ranking_jugadores('amigos', false);
  r := r || ' | 8) ranking amigos de B: ' || t;
  perform set_config('role', yo, true);
  select proacl::text into a2 from pg_proc where oid = 'privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure;
  r := r || ' | 9) permisos iguales: ' || (a1 is not distinct from a2);
  raise exception 'PRUEBA 068 (deshecha)%', r;
end $prueba$;
