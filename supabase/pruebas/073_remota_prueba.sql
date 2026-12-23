-- Prueba de la 073 en la base remota. Termina SIEMPRE con una excepción: nada queda guardado. Se corre con permiso de Elías.
-- Termina partidas de verdad por terminar_partida_sala (como el anfitrión), antes y después de la 073, y cuenta lo que guardó.
-- La migración va tal cual el archivo (este archivo se arma con un script desde supabase/migrations/073_navidad_xp.sql).
do $prueba$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  ev uuid; p uuid; u uuid; r text := ''; t text; n int; n2 int; acl1 text; acl2 text; aclg1 text; aclg2 text; sd2 boolean; def text; defg text;
  todos1 jsonb; equipos jsonb; lug text;
begin
  foreach u in array array[a, b, c, d] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
      values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba_' || left(u::text, 8) || '@jugadores.alv.invalid', '', now(), now());
  end loop;
  insert into public.perfiles (id, nombre) select x, 'prueba_' || left(x::text, 6) from unnest(array[a, b, c, d]) x on conflict (id) do nothing;
  update public.perfiles set mayor_18 = true, invitado = false where id in (a, b, c, d);
  insert into public.eventos (codigo, nombre, anfitrion) values ('PRB073', 'Prueba 073', a) returning id into ev;
  insert into public.miembros_evento (evento, jugador) select ev, x from unnest(array[a, b, c, d]) x on conflict do nothing;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select proacl::text into acl1 from pg_proc where oid = 'public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure;
  select proacl::text into aclg1 from pg_proc where oid = 'privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure;
  -- Robo de regalos: todos ganan (lugar 1), sin retos; 4 regalos abiertos.
  todos1 := (select jsonb_agg(jsonb_build_object('jugador', x, 'rondas', 4, 'retos', 0, 'lugar', 1, 'puntos', 0)) from unnest(array[a, b, c, d]) x);
  -- Jeopardy por equipos: Ana sola con 500; Beto, Cata y Dani con 300 cada quien. Con la suma ganaba el equipo de 3 (900).
  equipos := jsonb_build_array(
    jsonb_build_object('jugador', a, 'rondas', 25, 'retos', 0, 'lugar', 1, 'puntos', 500),
    jsonb_build_object('jugador', b, 'rondas', 25, 'retos', 0, 'lugar', 2, 'puntos', 300),
    jsonb_build_object('jugador', c, 'rondas', 25, 'retos', 0, 'lugar', 2, 'puntos', 300),
    jsonb_build_object('jugador', d, 'rondas', 25, 'retos', 0, 'lugar', 2, 'puntos', 300));

  -- 1) Antes: regalos no es un juego válido.
  insert into public.partidas (evento, juego, semilla) values (ev, 'regalos', 0) returning id into p;
  insert into public.acciones (id, partida, jugador, tipo, datos) values ('arr-' || p, p, a, 'control', jsonb_build_object('que', 'arranque', 'rondas', 4, 'cfg', '{}'::jsonb));
  begin perform public.terminar_partida_sala(p, 'regalos', 4, todos1); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | antes regalos: ' || t;

  -- 2) Aplicar la 073 (mismo texto que el archivo).
  execute $m1$
do $migracion$
declare
  d text;
begin
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if md5(d) <> '1169bc1dd63b423750314ca5ae5e2589' then raise exception '073: terminar_partida_sala no es la 071'; end if;
  if position($t$'mejor-respuesta', 'tablero'];$t$ in d) = 0 then raise exception '073: terminar_partida_sala sin la lista esperada'; end if;
  d := replace(d, $t$'mejor-respuesta', 'tablero'];$t$, $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy'];$t$);
  execute d;

  d := pg_get_functiondef('privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure);
  if md5(d) <> '35b569a3731965670ca01543d62c9c1f' then raise exception '073: guardar_resultados no es la 068 con la 070'; end if;
end $migracion$;
$m1$;
  execute $m2$
create or replace function privado.guardar_resultados(p_partida uuid, p_evento uuid, p_juego text, p_resultados jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_arr jsonb; v_cfg jsonb; v_plan int; v_mod text; v_drunk boolean; v_herr text; v_temprano boolean;
  v_rondas int; v_registrados int; v_unidades int; v_premiados int; v_cuenta boolean; v_con_puntos boolean; v_n int;
  -- Juegos donde todos contestan cada ronda: los mismos que promedia la pantalla (MOTORES_PROMEDIO, src/engine/partida.ts).
  v_prom boolean := p_juego = any (array['que-prefieres', 'mas-probable', 'yo-nunca', 'impostor', 'trivia', 'verdadera', 'mejor-respuesta', 'jeopardy']);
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
           privado.entero(x -> 'puntos', -999, 999) pts, privado.entero(x -> 'lugar', 1, 16) lug,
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
    update _res r set valor = -coalesce(r.lug, 16) where true;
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
         least(r.ulugar, 16), v_unidades, v_cuenta,
         case when v_cuenta and r.ulugar <= v_premiados then 4 - r.ulugar else 0 end,
         r.mvp, coalesce(r.ron, v_rondas), v_plan, least(r.ret, 40),
         jsonb_strip_nulls(jsonb_build_object(
           'impostor',     case when jsonb_typeof(r.d -> 'impostor') = 'boolean' then r.d -> 'impostor' end,
           'atrapado',     case when jsonb_typeof(r.d -> 'atrapado') = 'boolean' then r.d -> 'atrapado' end,
           'votoImpostor', privado.entero(r.d -> 'votoImpostor', 0, 40),
           'votosRecibidos', privado.entero(r.d -> 'votosRecibidos', 0, 40),
           'reto',         privado.entero(r.d -> 'reto', 0, 40),
           'peorLugar',    privado.entero(r.d -> 'peorLugar', 1, 16),
           'tomo',         case when v_drunk then privado.entero(r.d -> 'tomo', 0, 40) end,   -- D7: solo con Drunk
           'drunk',        case when v_drunk then true end,
           'herramienta',  v_herr))
  from _res r where r.reg
  on conflict (partida, jugador) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $function$
$m2$;

  -- 3) Después: Robo de regalos termina; XP y resultados para los 4, todos en 1.º.
  begin perform public.terminar_partida_sala(p, 'regalos', 4, todos1); t := 'PASO'; exception when others then t := sqlerrm; end;
  select count(*) into n from public.movimientos_xp where partida = p and motivo = 'partida:regalos';
  select count(*), count(*) filter (where lugar = 1) into n2, n from public.resultados_partida where partida = p;
  r := r || ' | regalos: ' || t || ' resultados=' || n2 || ' en1=' || n;
  select count(*) into n from public.movimientos_xp where partida = p;
  r := r || ' xp=' || n;

  -- 4) Jeopardy por equipos desiguales: gana el equipo de Ana (promedio 500 contra 300).
  insert into public.partidas (evento, juego, semilla) values (ev, 'jeopardy', 0) returning id into p;
  insert into public.acciones (id, partida, jugador, tipo, datos) values ('arr-' || p, p, a, 'control', jsonb_build_object('que', 'arranque', 'rondas', 25,
    'cfg', jsonb_build_object('modalidad', 'equipos', 'jugadores', jsonb_build_array(
      jsonb_build_object('id', a, 'equipo', 'a'), jsonb_build_object('id', b, 'equipo', 'b'), jsonb_build_object('id', c, 'equipo', 'b'), jsonb_build_object('id', d, 'equipo', 'b')))));
  begin perform public.terminar_partida_sala(p, 'jeopardy', 4, equipos); t := 'PASO'; exception when others then t := sqlerrm; end;
  select string_agg(case jugador when a then 'ana' when b then 'beto' when c then 'cata' else 'dani' end || '=' || lugar, ' ' order by lugar, jugador) into lug
    from public.resultados_partida where partida = p;
  select count(*) into n from public.movimientos_xp where partida = p and motivo = 'partida:jeopardy';
  r := r || ' | jeopardy equipos: ' || t || ' lugares ' || coalesce(lug, '-') || ' xp=' || n;

  -- 5) Quien no es anfitrión no puede.
  insert into public.partidas (evento, juego, semilla) values (ev, 'jeopardy', 0) returning id into p;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.terminar_partida_sala(p, 'jeopardy', 4, equipos); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | no anfitrion: ' || t;

  -- 6) Permisos, SECURITY DEFINER, ids de antes, topes de 16 y promedio de los demás.
  select proacl::text, prosecdef into acl2, sd2 from pg_proc where oid = 'public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure;
  select proacl::text into aclg2 from pg_proc where oid = 'privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure;
  def := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  defg := pg_get_functiondef('privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure);
  r := r || ' | acl igual: ' || (acl1 = acl2) || ' acl guardar igual: ' || (coalesce(aclg1, '') = coalesce(aclg2, '')) || ' secdef: ' || sd2
    || ' anon puede: ' || has_function_privilege('anon', 'public.terminar_partida_sala(uuid,text,integer,jsonb)', 'execute')
    || ' topes16: ' || (position('not between 2 and 16 then' in def) > 0 and position('jsonb_array_length(p_resultados) > 16 then' in def) > 0)
    || ' ids: ' || (select count(*) from unnest(array['bienvenida', 'verdad-reto', 'conoces', 'mimica', 'prohibida', 'impostor', 'reto-lugar',
       'lista', 'reloj', 'yo-nunca', 'mas-probable', 'que-prefieres', 'ruleta', 'dados-hot', 'fisico', 'mj-bala', 'mj-desenfunda',
       'mj-martillazo', 'mj-alto-total', 'mj-paracaidas', 'mj-plataforma', 'aldeanos', 'trivia', 'verdadera', 'mejor-respuesta', 'tablero',
       'regalos', 'jeopardy']) x where position('''' || x || '''' in def) > 0) || '/28'
    || ' promedio: ' || (position($t$'trivia', 'verdadera', 'mejor-respuesta', 'jeopardy']$t$ in defg) > 0);
  raise exception 'PRUEBA 073 (deshecha)%', r;
end $prueba$;
