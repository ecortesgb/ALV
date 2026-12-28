-- 087 — Las 26 cartas de comodín nuevas: salen en sobres y se usan en los juegos de mesa.
-- ESCRITA Y PROBADA EN TRANSACCIÓN DESHECHA, SIN APLICAR: espera el «aplícala» de Elías. Se aplica junto con la publicación.
--   · Los comodines tienen rareza. Las 18 de siempre quedan igual: comunes y raras, con su precio.
--   · En el sobre, el comodín sale según los pesos de rareza de ese sobre (antes, todos por igual).
--   · Descartar una repetida paga por rareza: 5, 10, 25 o 75, como las demás cartas.
--   · Anillos de Sonic paga 3 monedas al usarla; si la jugada se devuelve, se quitan.
-- Para apagarlas: update public.comodines_tienda set activo = false where id in (…las 26); nadie pierde lo que tenga.
-- Las cartas son iguales a src/content/tienda.ts (tienda036.test.ts). No borra nada; las cuatro funciones conservan sus permisos.

alter table public.comodines_tienda add column rareza text not null default 'comun'
  check (rareza in ('comun', 'rara', 'epica', 'legendaria'));
update public.comodines_tienda set rareza = 'rara' where especial;

insert into public.comodines_tienda (id, especial, precio_reposicion, rareza) values
  ('congelado', true, 180, 'epica'), ('regenera', true, 180, 'epica'), ('velocidad', true, 120, 'rara'), ('thor', true, 180, 'epica'),
  ('furia', true, 120, 'rara'), ('telarana', false, 80, 'comun'), ('chasquido', true, 300, 'legendaria'), ('magnetico', true, 120, 'rara'),
  ('penitencia', true, 180, 'epica'), ('simbiosis', true, 180, 'epica'), ('lado-oscuro', true, 180, 'epica'), ('kriptonita', true, 120, 'rara'),
  ('desaparicion', true, 120, 'rara'), ('repulsor', true, 120, 'rara'), ('pirata', true, 120, 'rara'), ('piedra', false, 80, 'comun'),
  ('cuarta-pared', true, 300, 'legendaria'), ('marejada', true, 180, 'epica'), ('anillos', false, 80, 'comun'), ('humor', true, 120, 'rara'),
  ('kraken', true, 180, 'epica'), ('jumanji', true, 180, 'epica'), ('guantelete', true, 300, 'legendaria'), ('dragon', true, 300, 'legendaria'),
  ('anillo', true, 300, 'legendaria'), ('reliquias', true, 300, 'legendaria');

create or replace function public.abrir_sobre_cartas(p_sobre text, p_precio int, p_pedido uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_datos jsonb := jsonb_build_object('sobre', p_sobre, 'precio', p_precio);
  v_previo privado.pedidos_cartas;
  v_sobre privado.sobres_cartas;
  v_orden constant text[] := array['comun', 'rara', 'epica', 'legendaria'];
  v_tipos text[] := array['coleccionable', 'personaje'];
  v_niveles int[] := '{}';
  v_tiro numeric;
  v_cartas jsonb;
  v_carta privado.catalogo_cartas;
  v_com public.comodines_tienda;
  v_n int;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_sobre is null or p_precio is null or p_pedido is null then raise exception 'pedido inválido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || v_uid::text));
  select * into v_previo from privado.pedidos_cartas where jugador = v_uid and pedido = p_pedido;
  if found then
    if v_previo.datos <> v_datos then raise exception 'pedido inválido'; end if;
    return v_previo.resultado || jsonb_build_object('monedas', privado.monedas_de(v_uid));
  end if;
  if not public.puedo_ver_personajes() then raise exception 'sin acceso a los personajes'; end if;
  select * into v_sobre from privado.sobres_cartas s where s.id = p_sobre and s.activo;
  if not found then raise exception 'sobre no disponible'; end if;
  if v_sobre.precio <> p_precio then raise exception 'el precio cambió'; end if;
  if privado.monedas_de(v_uid) < v_sobre.precio then raise exception 'saldo insuficiente'; end if;
  insert into public.movimientos_monedas (jugador, cantidad, motivo) values (v_uid, -v_sobre.precio, 'sobre-cartas:' || v_sobre.id);

  -- Comodín: su rareza sale con los pesos del sobre, igual que las demás cartas (la asegurada sigue sin caer aquí); con 9 copias se cambia por monedas.
  v_tiro := random()::numeric * 100; v_n := 1;
  while v_n < 4 and v_tiro >= v_sobre.pesos[v_n] loop v_tiro := v_tiro - v_sobre.pesos[v_n]; v_n := v_n + 1; end loop;
  select * into v_com from public.comodines_tienda c where c.activo
    order by abs(array_position(v_orden, c.rareza) - v_n), random() limit 1;
  if v_com.id is null then raise exception 'sin comodines'; end if;
  insert into public.comodines_jugador as j (jugador, comodin, cantidad) values (v_uid, v_com.id, 1)
    on conflict (jugador, comodin) do update set cantidad = j.cantidad + 1 where j.cantidad < 9;
  if found then
    v_cartas := jsonb_build_array(jsonb_build_object('tipo', 'comodin', 'id', v_com.id, 'especial', v_com.especial));
  else
    insert into public.movimientos_monedas (jugador, cantidad, motivo) values (v_uid, 10, 'comodin-tope');
    v_cartas := jsonb_build_array(jsonb_build_object('tipo', 'monedas', 'cantidad', 10, 'comodin', v_com.id));
  end if;

  -- Primero la rareza de cada carta, después la asegurada y al final qué carta es.
  for k in 1 .. v_sobre.extras loop
    v_tipos := v_tipos || case when random() < 0.5 then 'personaje' else 'coleccionable' end;
  end loop;
  for k in 1 .. cardinality(v_tipos) loop
    v_tiro := random()::numeric * 100; v_n := 1;
    while v_n < 4 and v_tiro >= v_sobre.pesos[v_n] loop v_tiro := v_tiro - v_sobre.pesos[v_n]; v_n := v_n + 1; end loop;
    v_niveles := v_niveles || v_n;
  end loop;
  if v_sobre.asegura is not null and (select max(x) from unnest(v_niveles) x) < v_sobre.asegura then
    v_niveles[1 + floor(random() * cardinality(v_niveles))::int] := v_sobre.asegura;
  end if;
  for k in 1 .. cardinality(v_tipos) loop
    -- Si a esa rareza no le quedan cartas, la más cercana.
    select c.* into v_carta from privado.catalogo_cartas c
      where c.tipo = v_tipos[k] and c.activo
        and not v_cartas @> jsonb_build_array(jsonb_build_object('tipo', c.tipo, 'id', c.id))
      order by abs(array_position(v_orden, c.rareza) - v_niveles[k]), random() limit 1;
    if not found then raise exception 'sin cartas'; end if;
    insert into privado.cartas_jugador as j (jugador, tipo, carta) values (v_uid, v_carta.tipo, v_carta.id)
      on conflict (jugador, tipo, carta) do update set cantidad = least(j.cantidad + 1, 999) returning j.cantidad into v_n;
    if v_carta.tipo = 'personaje' then
      insert into privado.personajes_comprados (jugador, personaje, origen)
        select v_uid, t.id, 'compra' from privado.catalogo_tienda_personajes t where t.id = v_carta.id and t.activo
        on conflict do nothing;
    end if;
    v_cartas := v_cartas || jsonb_build_array(jsonb_build_object('tipo', v_carta.tipo, 'id', v_carta.id, 'rareza', v_carta.rareza, 'cantidad', v_n));
  end loop;

  insert into privado.pedidos_cartas (jugador, pedido, datos, resultado) values (v_uid, p_pedido, v_datos, jsonb_build_object('cartas', v_cartas));
  return jsonb_build_object('cartas', v_cartas, 'monedas', privado.monedas_de(v_uid));
end $$;

create or replace function public.descartar_repetidas(p_lista jsonb, p_pedido uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_previo privado.pedidos_cartas;
  v_x record;
  v_pago int;
  v_gano int := 0;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_pedido is null or p_lista is null or jsonb_typeof(p_lista) <> 'array' then raise exception 'pedido inválido'; end if;
  if jsonb_array_length(p_lista) not between 1 and 400 then raise exception 'pedido inválido'; end if;
  if exists (select 1 from jsonb_array_elements(p_lista) e where jsonb_typeof(e) <> 'object'
             or coalesce(e ->> 'tipo', '') not in ('personaje', 'coleccionable', 'comodin') or coalesce(e ->> 'id', '') !~ '^[a-z0-9-]{1,60}$'
             or coalesce(e ->> 'cuantas', '') !~ '^[1-9][0-9]{0,2}$') then raise exception 'pedido inválido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || v_uid::text));
  select * into v_previo from privado.pedidos_cartas where jugador = v_uid and pedido = p_pedido;
  if found then
    if v_previo.datos <> p_lista then raise exception 'pedido inválido'; end if;
    return v_previo.resultado || jsonb_build_object('monedas', privado.monedas_de(v_uid));
  end if;
  for v_x in select e ->> 'tipo' as tipo, e ->> 'id' as id, sum((e ->> 'cuantas')::int)::int as cuantas
             from jsonb_array_elements(p_lista) e group by 1, 2 loop
    v_pago := null;
    if v_x.tipo = 'comodin' then
      update public.comodines_jugador j set cantidad = j.cantidad - v_x.cuantas
        from public.comodines_tienda c
        where j.jugador = v_uid and j.comodin = v_x.id and c.id = j.comodin and j.cantidad > v_x.cuantas
        returning case c.rareza when 'comun' then 5 when 'rara' then 10 when 'epica' then 25 else 75 end into v_pago;
    else
      update privado.cartas_jugador j set cantidad = j.cantidad - v_x.cuantas
        from privado.catalogo_cartas c
        where j.jugador = v_uid and j.tipo = v_x.tipo and j.carta = v_x.id and c.tipo = j.tipo and c.id = j.carta and j.cantidad > v_x.cuantas
        returning case c.rareza when 'comun' then 5 when 'rara' then 10 when 'epica' then 25 else 75 end into v_pago;
    end if;
    if v_pago is null then raise exception 'no tienes esas repetidas'; end if;
    v_gano := v_gano + v_pago * v_x.cuantas;
  end loop;
  -- El límite por movimiento es 100000: se parte si hiciera falta.
  insert into public.movimientos_monedas (jugador, cantidad, motivo)
    select v_uid, least(100000, v_gano - n * 100000), 'descarte' from generate_series(0, (v_gano - 1) / 100000) n;
  insert into privado.pedidos_cartas (jugador, pedido, datos, resultado) values (v_uid, p_pedido, p_lista, jsonb_build_object('gano', v_gano));
  return jsonb_build_object('gano', v_gano, 'monedas', privado.monedas_de(v_uid));
end $$;

create or replace function privado.gastar_comodin(p_uid uuid, p_evento uuid, p_partida uuid, p_accion text, p_comodin text, p_comprar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_cantidad int;
  v_precio int;
  v_pagado int := 0;
  v_previo record;
begin
  perform pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || p_uid::text));
  -- Reintento de la misma jugada: no cobra dos veces.
  select u.jugador, u.comodin into v_previo from privado.comodines_usados u where u.accion = p_accion;
  if found then
    if v_previo.jugador <> p_uid or v_previo.comodin <> p_comodin then raise exception 'pedido inválido'; end if;
    return false;
  end if;
  if not exists (select 1 from public.comodines_tienda c where c.id = p_comodin and c.activo) then
    raise exception 'carta no disponible';
  end if;
  select c.cantidad into v_cantidad from public.comodines_jugador c
    where c.jugador = p_uid and c.comodin = p_comodin for update;
  if coalesce(v_cantidad, 0) > 0 then
    update public.comodines_jugador set cantidad = cantidad - 1 where jugador = p_uid and comodin = p_comodin;
  elsif p_comprar then
    select c.precio_reposicion into v_precio from public.comodines_tienda c where c.id = p_comodin;
    if v_precio is null then raise exception 'carta no disponible'; end if;
    if privado.monedas_de(p_uid) < v_precio then raise exception 'saldo insuficiente'; end if;
    insert into public.movimientos_monedas (jugador, cantidad, motivo, partida) values (p_uid, -v_precio, 'en-partida:' || p_comodin, p_partida);
    -- Comprada sin haberla descubierto: desde ahora sale en su colección (con 0 copias).
    if v_cantidad is null then insert into public.comodines_jugador (jugador, comodin, cantidad) values (p_uid, p_comodin, 0); end if;
    v_pagado := v_precio;
  else
    raise exception 'no te quedan copias';
  end if;
  insert into privado.comodines_usados (accion, partida, evento, jugador, comodin, pagado)
    values (p_accion, p_partida, p_evento, p_uid, p_comodin, v_pagado);
  -- Anillos de Sonic: da 3 monedas al usarla (menos de lo que cuesta reponerla o de lo que paga descartarla).
  if p_comodin = 'anillos' then
    insert into public.movimientos_monedas (jugador, cantidad, motivo, partida) values (p_uid, 3, 'premio:anillos', p_partida);
  end if;
  return true;
end $$;

create or replace function public.devolver_comodin(p_accion text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uso privado.comodines_usados%rowtype;
  v_evento uuid;
begin
  if (select auth.uid()) is null then raise exception 'sin sesión'; end if;
  select * into v_uso from privado.comodines_usados u where u.accion = p_accion for update;
  if not found or v_uso.devuelto then return false; end if;
  v_evento := v_uso.evento;
  -- Solo el anfitrión (o coanfitrión) de esa sala, que es quien corre el motor.
  if v_evento is null or not privado.es_anfitrion(v_evento) then raise exception 'sin permiso'; end if;

  perform pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || v_uso.jugador::text));
  if v_uso.pagado > 0 then
    insert into public.movimientos_monedas (jugador, cantidad, motivo, partida) values (v_uso.jugador, v_uso.pagado, 'devolucion:' || v_uso.comodin, v_uso.partida);
  else
    update public.comodines_jugador set cantidad = least(9, cantidad + 1) where jugador = v_uso.jugador and comodin = v_uso.comodin;
  end if;
  if v_uso.comodin = 'anillos' then
    insert into public.movimientos_monedas (jugador, cantidad, motivo, partida) values (v_uso.jugador, -3, 'devolucion:premio', v_uso.partida);
  end if;
  update privado.comodines_usados set devuelto = true where accion = p_accion;
  return true;
end $$;
