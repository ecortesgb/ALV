-- Prueba de la 071 en la base remota. Termina SIEMPRE con una excepción: nada queda guardado. Se corre con permiso de Elías.
-- Termina partidas de verdad por terminar_partida_sala (como el anfitrión), antes y después de la 071, y cuenta lo que guardó.
do $prueba$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  ev uuid; p uuid; u uuid; r text := ''; t text; n int; n2 int; n3 int; acl1 text; acl2 text; sd1 boolean; sd2 boolean; def text;
  filas jsonb;
begin
  foreach u in array array[a, b, c, d] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
      values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba_' || left(u::text, 8) || '@jugadores.alv.invalid', '', now(), now());
  end loop;
  insert into public.perfiles (id, nombre) select x, 'prueba_' || left(x::text, 6) from unnest(array[a, b, c, d]) x on conflict (id) do nothing;
  update public.perfiles set mayor_18 = true, invitado = false where id in (a, b, c, d);
  insert into public.eventos (codigo, nombre, anfitrion) values ('PRB071', 'Prueba 071', a) returning id into ev;
  insert into public.miembros_evento (evento, jugador) select ev, x from unnest(array[a, b, c, d]) x on conflict do nothing;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select proacl::text, prosecdef into acl1, sd1 from pg_proc where oid = 'public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure;
  -- Ana cumple 5 sociales en 8 rondas con 4 jugadores (el tope de siempre sería 2).
  filas := jsonb_build_array(
    jsonb_build_object('jugador', a, 'rondas', 8, 'retos', 5, 'lugar', 1, 'puntos', 3),
    jsonb_build_object('jugador', b, 'rondas', 8, 'retos', 1, 'lugar', 2, 'puntos', 2),
    jsonb_build_object('jugador', c, 'rondas', 8, 'retos', 0, 'lugar', 3, 'puntos', 1),
    jsonb_build_object('jugador', d, 'rondas', 8, 'retos', 9, 'lugar', 4, 'puntos', 0));

  -- 1) Antes: el tablero no es un juego válido.
  insert into public.partidas (evento, juego, semilla) values (ev, 'tablero', 0) returning id into p;
  insert into public.acciones (id, partida, jugador, tipo, datos) values ('arr-' || p, p, a, 'control', jsonb_build_object('que', 'arranque', 'rondas', 8, 'cfg', '{}'::jsonb));
  begin perform public.terminar_partida_sala(p, 'tablero', 4, filas); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | antes tablero: ' || t;

  -- 2) Aplicar la 071 (mismo texto que supabase/migrations/071_tablero_xp.sql).
  execute $m$
do $migracion$
declare
  d text;
begin
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if md5(d) <> '1811b30493dea93948e2191d09e430cb' then raise exception '071: terminar_partida_sala no es la 066 con la 070'; end if;
  if position($t$'mejor-respuesta'];$t$ in d) = 0 or position('v_retos > ceil(v_rondas::numeric / p_jugadores) then' in d) = 0 then
    raise exception '071: terminar_partida_sala sin los textos esperados'; end if;
  d := replace(d, $t$'mejor-respuesta'];$t$, $t$'mejor-respuesta', 'tablero'];$t$);
  d := replace(d, 'v_retos > ceil(v_rondas::numeric / p_jugadores) then',
    $t$v_retos > (case when p_juego = 'tablero' then v_rondas else ceil(v_rondas::numeric / p_jugadores) end) then$t$);
  execute d;
end $migracion$;
$m$;

  -- 3) Después: el tablero termina; Ana (5 sociales) sí cobra; Dani (9 > 8 rondas) no.
  begin perform public.terminar_partida_sala(p, 'tablero', 4, filas); t := 'PASO'; exception when others then t := sqlerrm; end;
  select count(*), count(*) filter (where jugador = a), count(*) filter (where jugador = d) into n, n2, n3
    from public.movimientos_xp where partida = p and motivo = 'partida:tablero';
  r := r || ' | despues tablero: ' || t || ' xp=' || n || ' ana=' || n2 || ' dani=' || n3;
  select count(*) into n from public.resultados_partida where partida = p;
  r := r || ' resultados=' || n;

  -- 4) Trivia conserva su tope: Ana con 5 retos se descarta.
  insert into public.partidas (evento, juego, semilla) values (ev, 'trivia', 0) returning id into p;
  insert into public.acciones (id, partida, jugador, tipo, datos) values ('arr-' || p, p, a, 'control', jsonb_build_object('que', 'arranque', 'rondas', 8, 'cfg', '{}'::jsonb));
  begin perform public.terminar_partida_sala(p, 'trivia', 4, filas); t := 'PASO'; exception when others then t := sqlerrm; end;
  select count(*), count(*) filter (where jugador = a) into n, n2 from public.movimientos_xp where partida = p;
  r := r || ' | trivia: ' || t || ' xp=' || n || ' ana=' || n2;

  -- 5) Quien no es anfitrión no puede.
  insert into public.partidas (evento, juego, semilla) values (ev, 'tablero', 0) returning id into p;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.terminar_partida_sala(p, 'tablero', 4, filas); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | no anfitrion: ' || t;

  -- 6) Permisos, SECURITY DEFINER, ids de antes y topes de 16.
  select proacl::text, prosecdef into acl2, sd2 from pg_proc where oid = 'public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure;
  def := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  r := r || ' | acl igual: ' || (acl1 = acl2) || ' secdef: ' || sd2 || ' anon puede: ' || has_function_privilege('anon', 'public.terminar_partida_sala(uuid,text,integer,jsonb)', 'execute')
    || ' topes16: ' || (position('not between 2 and 16 then' in def) > 0 and position('jsonb_array_length(p_resultados) > 16 then' in def) > 0)
    || ' ids: ' || (select count(*) from unnest(array['bienvenida', 'verdad-reto', 'conoces', 'mimica', 'prohibida', 'impostor', 'reto-lugar',
       'lista', 'reloj', 'yo-nunca', 'mas-probable', 'que-prefieres', 'ruleta', 'dados-hot', 'fisico', 'mj-bala', 'mj-desenfunda',
       'mj-martillazo', 'mj-alto-total', 'mj-paracaidas', 'mj-plataforma', 'aldeanos', 'trivia', 'verdadera', 'mejor-respuesta', 'tablero']) x
       where position('''' || x || '''' in def) > 0);
  raise exception 'PRUEBA 071 (deshecha)%', r;
end $prueba$;
