-- 072 — Aros de saga, nivel de cada jugador en la sala y nivel máximo 100 (diseño «Círculos de los personajes»,
-- Elías 22 dic 2026: «Apruebo»). ESCRITA, SIN APLICAR: se aplica solo con el «aplícala» de Elías.
--   · Aros de saga: se compran sueltos (250 monedas, sin nivel mínimo) y también salen en los sobres como carta épica.
--   · El jugador elige qué aro usa: el de su rango (null) o una saga que tenga.
--   · niveles_sala: el nivel y el aro de cada miembro de una sala, solo para quien es miembro.
--   · nivel_por_xp topa en 100 (la XP se sigue sumando). Así mis_saldos, ranking_conocidos y reclamar_premios_nivel
--     (que llegan hasta el nivel calculado) tampoco pasan de 100.
--   · abrir_sobre_alv se rehace desde su cuerpo vivo (058; md5 del 22 dic 2026) con un solo agregado: antes de buscar un
--     accesorio, si la rareza que tocó es épica, la mitad de las veces sale un aro de saga que no tengas. Si el cuerpo vivo
--     cambió, la migración se detiene sin tocar nada.

-- 0) Antes de crear nada: las dos funciones que se rehacen deben ser las esperadas (se repite al rehacerlas, en 4).
do $guarda$
begin
  if md5(pg_get_functiondef('public.nivel_por_xp(integer)'::regprocedure)) <> '8c2987639548ee10d39a08343a5d73ad' then
    raise exception '072: nivel_por_xp no es la 001'; end if;
  if md5(pg_get_functiondef('public.abrir_sobre_alv(text,integer,uuid)'::regprocedure)) <> 'c0531a36ee6810c342c3d146bc095d4f' then
    raise exception '072: abrir_sobre_alv no es la 058'; end if;
end $guarda$;

-- 1) Catálogo y compras
create table privado.aros_tienda (
  id     text primary key check (id ~ '^saga-[a-z]+$'),
  precio int not null check (precio > 0),
  activo boolean not null default true
);
revoke all on privado.aros_tienda from public, anon, authenticated;
alter table privado.aros_tienda enable row level security;
insert into privado.aros_tienda (id, precio) values
  ('saga-magia', 250), ('saga-heroes', 250), ('saga-noche', 250), ('saga-galaxia', 250), ('saga-cuento', 250), ('saga-caricatura', 250);

create table privado.aros_jugador (
  jugador uuid not null references public.perfiles (id) on delete cascade,
  aro     text not null references privado.aros_tienda (id),
  origen  text not null check (origen in ('compra', 'sobre', 'regalo')),
  creado  timestamptz not null default now(),
  primary key (jugador, aro)
);
revoke all on privado.aros_jugador from public, anon, authenticated;
alter table privado.aros_jugador enable row level security;

create table privado.aro_elegido (
  jugador uuid primary key references public.perfiles (id) on delete cascade,
  aro     text not null references privado.aros_tienda (id)
);
revoke all on privado.aro_elegido from public, anon, authenticated;
alter table privado.aro_elegido enable row level security;

create table privado.pedidos_aros (
  jugador uuid not null references public.perfiles (id) on delete cascade,
  pedido  uuid not null,
  aro     text not null,
  precio  int not null,
  primary key (jugador, pedido)
);
revoke all on privado.pedidos_aros from public, anon, authenticated;
alter table privado.pedidos_aros enable row level security;

-- 2) Estado, compra y elección
create function public.estado_aros() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  return jsonb_build_object(
    'precio', (select min(t.precio) from privado.aros_tienda t where t.activo),
    'sagas', coalesce((select jsonb_agg(t.id order by t.id) from privado.aros_tienda t where t.activo), '[]'::jsonb),
    'mios', coalesce((select jsonb_agg(j.aro order by j.aro) from privado.aros_jugador j where j.jugador = v_uid), '[]'::jsonb),
    'elegido', (select e.aro from privado.aro_elegido e
                where e.jugador = v_uid and exists (select 1 from privado.aros_jugador j where j.jugador = v_uid and j.aro = e.aro)));
end $$;

create function public.comprar_aro(p_aro text, p_precio int, p_pedido uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_precio int;
  v_previo privado.pedidos_aros;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_pedido is null or p_aro is null or p_precio is null or p_precio <= 0 then raise exception 'pedido inválido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || v_uid::text));
  select * into v_previo from privado.pedidos_aros where jugador = v_uid and pedido = p_pedido;
  if found then
    if (v_previo.aro, v_previo.precio) is distinct from (p_aro, p_precio) then raise exception 'pedido inválido'; end if;
    return jsonb_build_object('monedas', privado.monedas_de(v_uid), 'aro', p_aro, 'repetido', true);
  end if;
  if exists (select 1 from privado.aros_jugador j where j.jugador = v_uid and j.aro = p_aro) then
    return jsonb_build_object('monedas', privado.monedas_de(v_uid), 'aro', p_aro, 'ya', true);
  end if;
  select t.precio into v_precio from privado.aros_tienda t where t.id = p_aro and t.activo;
  if v_precio is null then raise exception 'aro no disponible'; end if;
  if v_precio <> p_precio then raise exception 'el precio cambió'; end if;
  if privado.monedas_de(v_uid) < v_precio then raise exception 'saldo insuficiente'; end if;
  insert into public.movimientos_monedas (jugador, cantidad, motivo) values (v_uid, -v_precio, 'aro:' || left(p_aro, 48));
  insert into privado.aros_jugador (jugador, aro, origen) values (v_uid, p_aro, 'compra');
  insert into privado.pedidos_aros (jugador, pedido, aro, precio) values (v_uid, p_pedido, p_aro, v_precio);
  return jsonb_build_object('monedas', privado.monedas_de(v_uid), 'aro', p_aro);
end $$;

create function public.elegir_aro(p_aro text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_aro is null then delete from privado.aro_elegido where jugador = v_uid; return; end if;
  if not exists (select 1 from privado.aros_jugador j where j.jugador = v_uid and j.aro = p_aro) then raise exception 'no es tuyo'; end if;
  insert into privado.aro_elegido (jugador, aro) values (v_uid, p_aro)
    on conflict (jugador) do update set aro = excluded.aro;
end $$;

-- 3) Nivel y aro de cada miembro de una sala (solo para sus miembros; a los demás, nada).
create function public.niveles_sala(p_evento uuid) returns table (jugador uuid, nivel int, aro text)
language sql stable security definer set search_path = '' as $$
  select m.jugador,
         public.nivel_por_xp((select s.acumulada from privado.saldos_de(m.jugador) s limit 1)),
         (select e.aro from privado.aro_elegido e
          where e.jugador = m.jugador and exists (select 1 from privado.aros_jugador j where j.jugador = m.jugador and j.aro = e.aro))
  from public.miembros_evento m
  where m.evento = p_evento
    and exists (select 1 from public.miembros_evento yo where yo.evento = p_evento and yo.jugador = (select auth.uid()));
$$;

revoke all on function public.estado_aros(), public.comprar_aro(text, int, uuid), public.elegir_aro(text), public.niveles_sala(uuid)
  from public, anon;
grant execute on function public.estado_aros(), public.comprar_aro(text, int, uuid), public.elegir_aro(text), public.niveles_sala(uuid)
  to authenticated;

-- 4) Nivel máximo 100 y aros en los sobres (cuerpos vivos con reemplazos exactos).
do $migracion$
declare
  d text;
begin
  d := pg_get_functiondef('public.nivel_por_xp(integer)'::regprocedure);
  if md5(d) <> '8c2987639548ee10d39a08343a5d73ad' then raise exception '072: nivel_por_xp no es la 001'; end if;
  if position('  while resto >= 100 + 20 * (n - 1) loop' in d) = 0 then raise exception '072: nivel_por_xp sin su ciclo'; end if;
  execute replace(d, '  while resto >= 100 + 20 * (n - 1) loop', '  while n < 100 and resto >= 100 + 20 * (n - 1) loop');

  d := pg_get_functiondef('public.abrir_sobre_alv(text,integer,uuid)'::regprocedure);
  if md5(d) <> 'c0531a36ee6810c342c3d146bc095d4f' then raise exception '072: abrir_sobre_alv no es la 058'; end if;
  if position('    if v_tipo = ''accesorio'' and v_id is null then' in d) = 0 then raise exception '072: abrir_sobre_alv sin la ranura de accesorio'; end if;
  execute replace(d, '    if v_tipo = ''accesorio'' and v_id is null then', $agregado$    -- 072: un aro de saga como carta épica (la mitad de las épicas de accesorio), si te falta alguno.
    if v_tipo = 'accesorio' and v_id is null and v_rar = 'epica' and random() < 0.5 then
      select a.id into v_id from privado.aros_tienda a
      where a.activo and not (a.id = any (v_tomados))
        and not exists (select 1 from privado.aros_jugador j where j.jugador = v_uid and j.aro = a.id)
      order by random() limit 1;
      if v_id is not null then
        insert into privado.aros_jugador (jugador, aro, origen) values (v_uid, v_id, 'sobre') on conflict (jugador, aro) do nothing;
        v_cartas := v_cartas || jsonb_build_array(jsonb_build_object('tipo', 'aro', 'id', v_id, 'rareza', 'epica'));
      end if;
    end if;
    if v_tipo = 'accesorio' and v_id is null then$agregado$);
end $migracion$;
