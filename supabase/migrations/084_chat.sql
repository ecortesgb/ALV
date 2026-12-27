-- 084 — Chat guardado: general, entre dos, de grupo y de sala, y permisos de la voz (Elías, 27 dic 2026).
-- ESCRITA, SIN APLICAR: pide su «aplícala». Va antes de publicar la app que la usa.
--
-- Nadie escribe directo en las tablas: todo pasa por funciones que toman al remitente de la sesión. Un mensaje solo lo lee
-- quien está en ese canal. Lista de perfiles: id, nombre, personaje, nivel y última visita, nunca el nombre con el que se entra.
-- La voz no pasa por aquí: va de aparato a aparato. Aquí solo se decide quién puede entrar al canal que los conecta.
-- OJO (aceptado en la 074): quien sepa el nombre de un perfil rápido entra a él y leería sus mensajes.

create table public.chat_canales (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('general', 'directo', 'grupo', 'sala')),
  nombre text check (char_length(nombre) between 2 and 30),
  par text unique, -- directo: los dos ids en orden, para que solo haya uno
  evento uuid unique references public.eventos (id) on delete cascade,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado timestamptz not null default now(),
  check ((tipo = 'directo') = (par is not null)),
  check ((tipo = 'sala') = (evento is not null)),
  check ((tipo = 'grupo') = (nombre is not null))
);
create unique index chat_un_general on public.chat_canales (tipo) where tipo = 'general';
create table public.chat_miembros (
  canal uuid not null references public.chat_canales (id) on delete cascade,
  jugador uuid not null references public.perfiles (id) on delete cascade,
  primary key (canal, jugador)
);
create index chat_miembros_jugador on public.chat_miembros (jugador);
create table public.chat_leidos (
  canal uuid not null references public.chat_canales (id) on delete cascade,
  jugador uuid not null references public.perfiles (id) on delete cascade,
  hasta timestamptz not null default now(),
  primary key (canal, jugador)
);
create index chat_leidos_jugador on public.chat_leidos (jugador);
create table public.chat_mensajes (
  id uuid primary key default gen_random_uuid(),
  canal uuid not null references public.chat_canales (id) on delete cascade,
  de uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 200),
  creado timestamptz not null default now()
);
create index chat_mensajes_canal on public.chat_mensajes (canal, creado desc);
create index chat_mensajes_de on public.chat_mensajes (de, creado desc);
create table public.chat_visitas (
  jugador uuid primary key references public.perfiles (id) on delete cascade,
  visto timestamptz not null default now()
);
create index chat_canales_creador on public.chat_canales (creado_por);
insert into public.chat_canales (tipo) values ('general');

alter table public.chat_canales enable row level security;
alter table public.chat_miembros enable row level security;
alter table public.chat_leidos enable row level security;
alter table public.chat_mensajes enable row level security;
alter table public.chat_visitas enable row level security;
revoke all on public.chat_canales, public.chat_miembros, public.chat_leidos, public.chat_mensajes, public.chat_visitas from public, anon, authenticated;

/** ¿Quien tiene la sesión está en ese canal? General: todos con perfil. Sala: quienes están en ella. */
create function privado.chat_puede(p_canal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_canales c
    where c.id = p_canal and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.mayor_18) and (
      c.tipo = 'general'
      or (c.tipo = 'sala' and exists (select 1 from public.miembros_evento m where m.evento = c.evento and m.jugador = (select auth.uid())))
      or (c.tipo in ('directo', 'grupo') and exists (select 1 from public.chat_miembros m where m.canal = c.id and m.jugador = (select auth.uid()))))) $$;
/** Cuenta con sesión, mayor de edad y que no es invitada. */
create function privado.chat_cuenta(p_jugador uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles p where p.id = p_jugador and p.mayor_18 and not p.invitado) $$;
/** Canales en vivo: «alv-hub» solo dice quién está en línea; «voz:<canal>» conecta la voz de quienes están en él (no hay voz general). */
create function privado.chat_vivo(p_tema text, p_tipo text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return false; end if;
  if p_tema = 'alv-hub' then return p_tipo = 'presence'; end if;
  if p_tema !~ '^voz:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or p_tipo not in ('presence', 'broadcast') then return false; end if;
  return privado.chat_puede(substring(p_tema from 5)::uuid)
    and not exists (select 1 from public.chat_canales c where c.id = substring(p_tema from 5)::uuid and c.tipo = 'general');
end $$;
revoke all on function privado.chat_puede(uuid), privado.chat_cuenta(uuid), privado.chat_vivo(text, text) from public, anon, authenticated;
grant execute on function privado.chat_puede(uuid), privado.chat_vivo(text, text) to authenticated;

grant select on public.chat_mensajes to authenticated;
create policy chat_mensajes_leer on public.chat_mensajes for select to authenticated using (privado.chat_puede(canal));
create policy chat_vivo_oir on realtime.messages for select to authenticated using (privado.chat_vivo((select realtime.topic()), extension));
create policy chat_vivo_hablar on realtime.messages for insert to authenticated with check (privado.chat_vivo((select realtime.topic()), extension));
alter publication supabase_realtime add table public.chat_mensajes;

-- ============ Funciones que llama la app ============
create function public.chat_visita() returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfiles p where p.id = (select auth.uid())) then raise exception 'sin sesión'; end if;
  insert into public.chat_visitas (jugador) values ((select auth.uid())) on conflict (jugador) do update set visto = now();
end $$;

create function public.chat_perfiles()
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

create function public.chat_lista()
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

create function public.chat_enviar(p_canal uuid, p_texto text)
returns table (id uuid, creado timestamptz) language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_texto text := trim(regexp_replace(coalesce(p_texto, ''), '[[:space:][:cntrl:]]+', ' ', 'g'));
begin
  if v_yo is null or not privado.chat_puede(p_canal) then raise exception 'sin permiso'; end if;
  if char_length(v_texto) not between 1 and 200 then raise exception 'mensaje no válido'; end if;
  perform pg_advisory_xact_lock(hashtextextended('chat:' || v_yo::text, 0));
  if exists (select 1 from public.chat_mensajes m where m.de = v_yo and m.creado > clock_timestamp() - interval '1 second')
     or (select count(*) from public.chat_mensajes m where m.de = v_yo and m.creado > clock_timestamp() - interval '5 minutes') >= 30
    then raise exception 'muy seguido'; end if;
  delete from public.chat_mensajes m where m.canal = p_canal and m.creado < now() - interval '90 days';
  insert into public.chat_leidos (canal, jugador, hasta) values (p_canal, v_yo, clock_timestamp())
    on conflict (canal, jugador) do update set hasta = excluded.hasta;
  return query insert into public.chat_mensajes as n (canal, de, texto, creado) values (p_canal, v_yo, v_texto, clock_timestamp()) returning n.id, n.creado;
end $$;

create function public.chat_leido(p_canal uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not privado.chat_puede(p_canal) then raise exception 'sin permiso'; end if;
  insert into public.chat_leidos (canal, jugador) values (p_canal, (select auth.uid())) on conflict (canal, jugador) do update set hasta = now();
end $$;

create function public.chat_directo(p_con uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_par text; v_id uuid;
begin
  if p_con is null or p_con = v_yo or not privado.chat_cuenta(v_yo) or not privado.chat_cuenta(p_con) then raise exception 'sin permiso'; end if;
  v_par := least(v_yo::text, p_con::text) || ':' || greatest(v_yo::text, p_con::text);
  insert into public.chat_canales (tipo, par, creado_por) values ('directo', v_par, v_yo) on conflict (par) do nothing;
  select c.id into v_id from public.chat_canales c where c.par = v_par;
  insert into public.chat_miembros (canal, jugador) values (v_id, v_yo), (v_id, p_con) on conflict do nothing;
  return v_id;
end $$;

create function public.chat_de_sala(p_evento uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not privado.es_miembro(p_evento) then raise exception 'sin permiso'; end if;
  insert into public.chat_canales (tipo, evento, creado_por) values ('sala', p_evento, (select auth.uid())) on conflict (evento) do nothing;
  select c.id into v_id from public.chat_canales c where c.evento = p_evento;
  return v_id;
end $$;

/** Mete gente a un grupo. Tope de 14, como el lobby. */
create function privado.chat_meter(p_canal uuid, p_gente uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_gente), 0) not between 1 and 13 then raise exception 'grupo no válido'; end if;
  if exists (select 1 from unnest(p_gente) g where not privado.chat_cuenta(g)) then raise exception 'grupo no válido'; end if;
  perform 1 from public.chat_canales c where c.id = p_canal for update;
  insert into public.chat_miembros (canal, jugador) select p_canal, g from unnest(p_gente) g on conflict do nothing;
  if (select count(*) from public.chat_miembros m where m.canal = p_canal) > 14 then raise exception 'grupo lleno'; end if;
end $$;
revoke all on function privado.chat_meter(uuid, uuid[]) from public, anon, authenticated;

create function public.chat_grupo_crear(p_nombre text, p_gente uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '[[:space:][:cntrl:]]+', ' ', 'g')); v_id uuid;
begin
  if not privado.chat_cuenta(v_yo) then raise exception 'sin permiso'; end if;
  if char_length(v_nombre) not between 2 and 30 then raise exception 'nombre no válido'; end if;
  if (select count(*) from public.chat_canales c where c.creado_por = v_yo and c.tipo = 'grupo') >= 20 then raise exception 'demasiados grupos'; end if;
  insert into public.chat_canales (tipo, nombre, creado_por) values ('grupo', v_nombre, v_yo) returning chat_canales.id into v_id;
  insert into public.chat_miembros (canal, jugador) values (v_id, v_yo);
  perform privado.chat_meter(v_id, array_remove(p_gente, v_yo));
  return v_id;
end $$;

create function public.chat_grupo_agregar(p_canal uuid, p_gente uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not privado.chat_cuenta((select auth.uid())) or not privado.chat_puede(p_canal)
     or not exists (select 1 from public.chat_canales c where c.id = p_canal and c.tipo = 'grupo') then raise exception 'sin permiso'; end if;
  perform privado.chat_meter(p_canal, p_gente);
end $$;

create function public.chat_grupo_salir(p_canal uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.chat_canales c where c.id = p_canal and c.tipo = 'grupo') or not privado.chat_puede(p_canal) then raise exception 'sin permiso'; end if;
  perform 1 from public.chat_canales c where c.id = p_canal for update;
  delete from public.chat_miembros m where m.canal = p_canal and m.jugador = (select auth.uid());
  if not exists (select 1 from public.chat_miembros m where m.canal = p_canal) then delete from public.chat_canales c where c.id = p_canal; end if;
end $$;

revoke all on function public.chat_visita(), public.chat_perfiles(), public.chat_lista(), public.chat_enviar(uuid, text), public.chat_leido(uuid), public.chat_directo(uuid),
  public.chat_de_sala(uuid), public.chat_grupo_crear(text, uuid[]), public.chat_grupo_agregar(uuid, uuid[]), public.chat_grupo_salir(uuid) from public, anon;
grant execute on function public.chat_visita(), public.chat_perfiles(), public.chat_lista(), public.chat_enviar(uuid, text), public.chat_leido(uuid), public.chat_directo(uuid),
  public.chat_de_sala(uuid), public.chat_grupo_crear(text, uuid[]), public.chat_grupo_agregar(uuid, uuid[]), public.chat_grupo_salir(uuid) to authenticated;
