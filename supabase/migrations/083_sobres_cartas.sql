-- 083 — Tres sobres (Básico, Épico y Legendario), colección con repetidas y descarte (Elías, 27 dic 2026).
-- ESCRITA Y PROBADA EN LOCAL, SIN APLICAR: espera el «aplícala» de Elías. Se aplica junto con la publicación: apaga los sobres viejos.
--   · Siempre 1 comodín + 1 coleccionable + 1 personaje; el épico y el legendario traen 1 y 2 extras (mitad personaje, mitad coleccionable).
--   · Salen repetidas y personajes que ya usas; nunca dos iguales en el mismo sobre. Se cuenta cuántas tiene cada quien.
--   · La rareza asegurada nunca cae en el comodín. Un comodín con 9 copias se cambia por 10 monedas.
--   · Descartar paga 5, 10, 25 o 75 monedas por carta según su rareza y siempre deja una.
--   · Un traje de los que se venden, si sale, queda desbloqueado; comprarlo suelto también da su carta.
-- Solo agrega: no borra ni cambia nada de lo que ya tienen. Las listas son iguales a src/content (cartas083.test.ts).

-- 1) Catálogo y lo que tiene cada quien. Todo privado: se lee y se escribe solo por las funciones de abajo.
create table privado.catalogo_cartas (
  tipo   text not null check (tipo in ('personaje', 'coleccionable')),
  id     text not null check (id ~ '^[a-z0-9-]{1,60}$'),
  rareza text not null check (rareza in ('comun', 'rara', 'epica', 'legendaria')),
  activo boolean not null default true,
  primary key (tipo, id)
);
-- generado: cartas
insert into privado.catalogo_cartas (tipo, id, rareza) values
  ('coleccionable', 'spider-man-debut', 'comun'), ('coleccionable', 'amazing-fantasy', 'legendaria'), ('coleccionable', 'hulk-340', 'epica'),
  ('coleccionable', 'x-men-1', 'rara'), ('coleccionable', 'civil-war-7', 'rara'), ('coleccionable', 'infinity-gauntlet', 'legendaria'),
  ('coleccionable', 'vengadores-unidos', 'comun'), ('coleccionable', 'endgame', 'epica'), ('coleccionable', 'civil-war', 'comun'),
  ('coleccionable', 'guardianes-2', 'comun'), ('coleccionable', 'moon-knight', 'comun'), ('coleccionable', 'doomsday-grupo', 'epica'),
  ('coleccionable', 'doomsday-doom', 'rara'), ('coleccionable', 'batman-regreso', 'epica'), ('coleccionable', 'action-comics', 'legendaria'),
  ('coleccionable', 'the-batman', 'rara'), ('coleccionable', 'star-wars-esperanza', 'epica'), ('coleccionable', 'harry-potter-reliquias', 'rara'),
  ('coleccionable', 'simpson-familia', 'comun'), ('coleccionable', 'volver-al-futuro', 'rara'),
  ('personaje', 'abominacion', 'epica'), ('personaje', 'anakin-skywalker', 'epica'), ('personaje', 'animal', 'rara'), ('personaje', 'ant-man', 'rara'),
  ('personaje', 'ant-man-pelicula', 'rara'), ('personaje', 'antorcha-humana', 'rara'), ('personaje', 'arcangel', 'rara'), ('personaje', 'avispa', 'rara'),
  ('personaje', 'avispa-pelicula', 'rara'), ('personaje', 'bart-simpson', 'rara'), ('personaje', 'batgirl', 'rara'), ('personaje', 'batman', 'comun'),
  ('personaje', 'batman-excalibur', 'epica'), ('personaje', 'batman-returns', 'epica'), ('personaje', 'baymax', 'epica'),
  ('personaje', 'bellatrix-lestrange', 'epica'), ('personaje', 'bellota', 'rara'), ('personaje', 'bestia', 'rara'), ('personaje', 'black-panther', 'epica'),
  ('personaje', 'black-widow', 'rara'), ('personaje', 'blade', 'rara'), ('personaje', 'bombon', 'rara'), ('personaje', 'bruce-banner', 'rara'),
  ('personaje', 'bruce-wayne', 'rara'), ('personaje', 'bruja-escarlata', 'rara'), ('personaje', 'bugs-bunny', 'comun'), ('personaje', 'buitre', 'rara'),
  ('personaje', 'burbuja', 'rara'), ('personaje', 'c-3po', 'epica'), ('personaje', 'capitan-america', 'comun'), ('personaje', 'capitana-marvel', 'rara'),
  ('personaje', 'carnage', 'epica'), ('personaje', 'centinela', 'rara'), ('personaje', 'chico-bestia', 'rara'), ('personaje', 'ciclope', 'comun'),
  ('personaje', 'coloso', 'epica'), ('personaje', 'coyote', 'rara'), ('personaje', 'craneo-rojo', 'rara'), ('personaje', 'cristiano-ronaldo', 'comun'),
  ('personaje', 'cristiano-ronaldo-madrid-2018', 'legendaria'), ('personaje', 'cristiano-ronaldo-united-2008', 'epica'), ('personaje', 'cyborg', 'rara'),
  ('personaje', 'daisy', 'rara'), ('personaje', 'daredevil', 'rara'), ('personaje', 'darth-maul', 'legendaria'), ('personaje', 'darth-vader', 'comun'),
  ('personaje', 'deadpool', 'epica'), ('personaje', 'dientes-de-sable', 'rara'), ('personaje', 'doc-brown', 'epica'),
  ('personaje', 'doctor-doom', 'legendaria'), ('personaje', 'doctor-octopus', 'rara'), ('personaje', 'doctor-strange', 'epica'),
  ('personaje', 'doctor-strange-pelicula', 'rara'), ('personaje', 'drax', 'rara'), ('personaje', 'drax-pelicula', 'rara'),
  ('personaje', 'duende-verde', 'rara'), ('personaje', 'duende-verde-pelicula', 'rara'), ('personaje', 'duende-verde-ultimate', 'epica'),
  ('personaje', 'electro', 'rara'), ('personaje', 'electro-pelicula', 'rara'), ('personaje', 'elektra', 'rara'), ('personaje', 'elsa', 'legendaria'),
  ('personaje', 'emma-frost', 'rara'), ('personaje', 'emperador-palpatine', 'legendaria'), ('personaje', 'et', 'epica'), ('personaje', 'falcon', 'rara'),
  ('personaje', 'fenix', 'epica'), ('personaje', 'finn', 'rara'), ('personaje', 'flash', 'rara'), ('personaje', 'fozzie', 'rara'),
  ('personaje', 'gambito', 'rara'), ('personaje', 'gamora', 'epica'), ('personaje', 'gamora-pelicula', 'rara'), ('personaje', 'gata-negra', 'rara'),
  ('personaje', 'ghost-rider', 'legendaria'), ('personaje', 'gizmo', 'epica'), ('personaje', 'groot', 'epica'), ('personaje', 'gwen-stacy', 'rara'),
  ('personaje', 'han-solo', 'epica'), ('personaje', 'harley-quinn', 'epica'), ('personaje', 'harry-potter', 'comun'),
  ('personaje', 'harry-potter-quidditch', 'epica'), ('personaje', 'hawkeye', 'rara'), ('personaje', 'hawkeye-pelicula', 'rara'),
  ('personaje', 'hermione-granger', 'comun'), ('personaje', 'hombre-de-arena', 'rara'), ('personaje', 'homelander', 'legendaria'),
  ('personaje', 'homero-simpson', 'comun'), ('personaje', 'hulk', 'comun'), ('personaje', 'hulk-rojo', 'epica'), ('personaje', 'hulkbuster', 'legendaria'),
  ('personaje', 'iceman', 'rara'), ('personaje', 'iron-fist', 'rara'), ('personaje', 'iron-man', 'rara'), ('personaje', 'iron-man-clasico', 'comun'),
  ('personaje', 'iron-man-mk42', 'legendaria'), ('personaje', 'iron-patriot', 'rara'), ('personaje', 'jack-sparrow', 'legendaria'),
  ('personaje', 'jake', 'rara'), ('personaje', 'jango-fett', 'epica'), ('personaje', 'jean-grey', 'rara'), ('personaje', 'joker', 'rara'),
  ('personaje', 'joker-caballero-oscuro', 'legendaria'), ('personaje', 'joker-clasico', 'epica'), ('personaje', 'juggernaut', 'epica'),
  ('personaje', 'kingpin', 'epica'), ('personaje', 'kraven', 'rara'), ('personaje', 'krusty', 'epica'), ('personaje', 'kylian-mbappe', 'epica'),
  ('personaje', 'la-mole', 'epica'), ('personaje', 'lagarto', 'epica'), ('personaje', 'lionel-messi', 'comun'), ('personaje', 'loki', 'epica'),
  ('personaje', 'loki-minifig', 'epica'), ('personaje', 'lola-bunny', 'rara'), ('personaje', 'luke-skywalker', 'comun'),
  ('personaje', 'mace-windu', 'legendaria'), ('personaje', 'magneto', 'legendaria'), ('personaje', 'mandaloriano', 'epica'),
  ('personaje', 'marge-simpson', 'rara'), ('personaje', 'marty-mcfly', 'epica'), ('personaje', 'marvin-marciano', 'epica'),
  ('personaje', 'mary-jane', 'rara'), ('personaje', 'mickey-mouse', 'comun'), ('personaje', 'miles-morales', 'epica'), ('personaje', 'minnie-mouse', 'rara'),
  ('personaje', 'miss-piggy', 'rara'), ('personaje', 'mistica', 'rara'), ('personaje', 'modok', 'rara'), ('personaje', 'moon-knight', 'rara'),
  ('personaje', 'mr-fantastico', 'rara'), ('personaje', 'ms-marvel', 'rara'), ('personaje', 'mujer-invisible', 'rara'),
  ('personaje', 'mujer-maravilla', 'comun'), ('personaje', 'mujer-maravilla-clasica', 'epica'), ('personaje', 'mysterio', 'rara'),
  ('personaje', 'mysterio-pelicula', 'rara'), ('personaje', 'mysterio-pelicula-casco', 'rara'), ('personaje', 'ned-flanders', 'rara'),
  ('personaje', 'nick-fury', 'rara'), ('personaje', 'odin', 'rara'), ('personaje', 'omni-man', 'legendaria'), ('personaje', 'pato-donald', 'rara'),
  ('personaje', 'pato-lucas', 'rara'), ('personaje', 'pedro-picapiedra', 'rara'), ('personaje', 'peter-parker', 'comun'), ('personaje', 'piolin', 'rara'),
  ('personaje', 'profesor-x', 'rara'), ('personaje', 'psylocke', 'rara'), ('personaje', 'punisher', 'rara'), ('personaje', 'raven', 'rara'),
  ('personaje', 'rino', 'epica'), ('personaje', 'robin', 'rara'), ('personaje', 'robin-dimensions', 'epica'), ('personaje', 'rocket', 'epica'),
  ('personaje', 'ron-weasley', 'comun'), ('personaje', 'shaggy', 'rara'), ('personaje', 'she-hulk', 'rara'), ('personaje', 'sheldon-cooper', 'epica'),
  ('personaje', 'silver-surfer', 'legendaria'), ('personaje', 'silvestre', 'rara'), ('personaje', 'soldado-del-invierno', 'rara'),
  ('personaje', 'sonic', 'legendaria'), ('personaje', 'speedy-gonzalez', 'rara'), ('personaje', 'spider-gwen', 'epica'), ('personaje', 'spider-man', 'comun'),
  ('personaje', 'spider-man-negro', 'epica'), ('personaje', 'spider-woman', 'rara'), ('personaje', 'stan-lee', 'rara'), ('personaje', 'star-lord', 'epica'),
  ('personaje', 'star-lord-pelicula', 'rara'), ('personaje', 'starfire', 'rara'), ('personaje', 'superman', 'comun'),
  ('personaje', 'superman-ojos-rojos', 'legendaria'), ('personaje', 'taskmaster', 'rara'), ('personaje', 'taz', 'epica'),
  ('personaje', 'thanos', 'legendaria'), ('personaje', 'thor', 'comun'), ('personaje', 'thor-minifig', 'epica'), ('personaje', 'tony-stark', 'rara'),
  ('personaje', 'tormenta', 'comun'), ('personaje', 'venom', 'epica'), ('personaje', 'venom-grande', 'legendaria'), ('personaje', 'vinicius-junior', 'epica'),
  ('personaje', 'vision', 'rara'), ('personaje', 'voldemort', 'legendaria'), ('personaje', 'war-machine', 'rara'), ('personaje', 'wolverine', 'comun'),
  ('personaje', 'wolverine-mascara', 'epica'), ('personaje', 'yoda', 'comun');
-- fin generado

create table privado.cartas_jugador (
  jugador  uuid not null references public.perfiles (id) on delete cascade,
  tipo     text not null,
  carta    text not null,
  cantidad int not null default 1 check (cantidad between 1 and 999),
  creado   timestamptz not null default now(),
  primary key (jugador, tipo, carta),
  foreign key (tipo, carta) references privado.catalogo_cartas (tipo, id)
);

create table privado.sobres_cartas (
  id      text primary key,
  precio  int not null check (precio > 0),
  extras  int not null check (extras between 0 and 5),
  pesos   numeric[] not null check (cardinality(pesos) = 4),  -- común, rara, épica y legendaria; suman 100
  asegura int check (asegura between 1 and 4),                 -- 3 = épica o mejor, 4 = legendaria
  activo  boolean not null default true
);
-- generado: sobres
insert into privado.sobres_cartas (id, precio, extras, pesos, asegura) values
  ('basico', 100, 0, '{60,30,8.5,1.5}', null),
  ('epico', 200, 1, '{35,42,19,4}', 3),
  ('legendario', 350, 2, '{15,43,32,10}', 4);
-- fin generado

-- Cada compra o descarte se hace una sola vez aunque el teléfono lo mande dos.
create table privado.pedidos_cartas (
  jugador   uuid not null references public.perfiles (id) on delete cascade,
  pedido    uuid not null,
  datos     jsonb not null,
  resultado jsonb not null,
  creado    timestamptz not null default now(),
  primary key (jugador, pedido)
);

alter table privado.catalogo_cartas enable row level security;
alter table privado.cartas_jugador enable row level security;
alter table privado.sobres_cartas enable row level security;
alter table privado.pedidos_cartas enable row level security;
revoke all on privado.catalogo_cartas, privado.cartas_jugador, privado.sobres_cartas, privado.pedidos_cartas from public, anon, authenticated;

-- 2) Quien compra un traje (o lo ganó antes) tiene su carta.
create function privado.carta_de_compra() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into privado.cartas_jugador (jugador, tipo, carta)
    select new.jugador, 'personaje', c.id from privado.catalogo_cartas c where c.tipo = 'personaje' and c.id = new.personaje
    on conflict do nothing;
  return null;
end $$;
revoke all on function privado.carta_de_compra() from public, anon, authenticated;
create trigger carta_de_compra after insert on privado.personajes_comprados for each row execute function privado.carta_de_compra();
insert into privado.cartas_jugador (jugador, tipo, carta)
  select p.jugador, 'personaje', c.id from privado.personajes_comprados p join privado.catalogo_cartas c on c.tipo = 'personaje' and c.id = p.personaje
  on conflict do nothing;

-- 3) Mis cartas
create function public.mis_cartas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('tipo', j.tipo, 'carta', j.carta, 'cantidad', j.cantidad) order by j.tipo, j.carta)
                   from privado.cartas_jugador j where j.jugador = v_uid), '[]'::jsonb);
end $$;

-- 4) Abrir un sobre
create function public.abrir_sobre_cartas(p_sobre text, p_precio int, p_pedido uuid) returns jsonb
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

  -- Comodín: todos salen por igual; con 9 copias se cambia por monedas.
  select * into v_com from public.comodines_tienda c where c.activo order by random() limit 1;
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

-- 5) Descartar repetidas: [{"tipo", "id", "cuantas"}]. O se descartan todas las que pide o ninguna; siempre queda una.
create function public.descartar_repetidas(p_lista jsonb, p_pedido uuid) returns jsonb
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
        returning case when c.especial then 10 else 5 end into v_pago;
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

revoke all on function public.mis_cartas(), public.abrir_sobre_cartas(text, int, uuid), public.descartar_repetidas(jsonb, uuid) from public, anon;
grant execute on function public.mis_cartas(), public.abrir_sobre_cartas(text, int, uuid), public.descartar_repetidas(jsonb, uuid) to authenticated;

-- 6) Los sobres de antes ya no se venden.
update privado.sobres_alv set activo = false where activo;
