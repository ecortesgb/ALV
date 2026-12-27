-- 085 — Amigos (se piden y se aceptan) y bloqueos del chat (Elías, 27 dic 2026).
-- ESCRITA, SIN APLICAR: pide su «aplícala». Va antes de publicar la app que la usa; la publicada sigue funcionando con ella.
--
-- Bloquear corta en los dos sentidos el chat y la voz entre dos, y borra la amistad. Quien fue bloqueado ya no ve a quien lo
-- bloqueó en su lista de perfiles; no se le avisa. En General, grupos y salas, quien bloquea deja de ver sus mensajes.
-- La solicitud y la respuesta llegan como mensaje del chat de los dos: usan sus avisos, su contador y su tope contra el abuso.

create table public.chat_amigos (
  de uuid not null references public.perfiles (id) on delete cascade,
  para uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(),
  aceptada timestamptz, -- sin fecha: solicitud pendiente
  primary key (de, para),
  check (de <> para)
);
create unique index chat_amigos_par on public.chat_amigos (least(de, para), greatest(de, para));
create index chat_amigos_para on public.chat_amigos (para);
create table public.chat_bloqueos (
  de uuid not null references public.perfiles (id) on delete cascade,
  a uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (de, a),
  check (de <> a)
);
create index chat_bloqueos_a on public.chat_bloqueos (a);
alter table public.chat_amigos enable row level security;
alter table public.chat_bloqueos enable row level security;
revoke all on public.chat_amigos, public.chat_bloqueos from public, anon, authenticated;

/** ¿Alguno de los dos bloqueó al otro? */
create function privado.chat_cortado(p_uno uuid, p_otro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_bloqueos b where (b.de = p_uno and b.a = p_otro) or (b.de = p_otro and b.a = p_uno)) $$;
/** ¿Quien tiene la sesión bloqueó a esa persona? */
create function privado.chat_bloquee(p_a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_bloqueos b where b.de = (select auth.uid()) and b.a = p_a) $$;
revoke all on function privado.chat_cortado(uuid, uuid), privado.chat_bloquee(uuid) from public, anon, authenticated;
grant execute on function privado.chat_bloquee(uuid) to authenticated;

-- ============ Lo de la 084 que ahora toma en cuenta los bloqueos ============
create or replace function privado.chat_puede(p_canal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_canales c
    where c.id = p_canal and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.mayor_18) and (
      c.tipo = 'general'
      or (c.tipo = 'sala' and exists (select 1 from public.miembros_evento m where m.evento = c.evento and m.jugador = (select auth.uid())))
      or (c.tipo in ('directo', 'grupo') and exists (select 1 from public.chat_miembros m where m.canal = c.id and m.jugador = (select auth.uid()))
        and (c.tipo = 'grupo' or not exists (select 1 from public.chat_miembros m where m.canal = c.id and privado.chat_cortado(m.jugador, (select auth.uid()))))))) $$;
alter policy chat_mensajes_leer on public.chat_mensajes using (privado.chat_puede(canal) and not privado.chat_bloquee(de));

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
       and not exists (select 1 from public.chat_bloqueos b where b.de = p.id and b.a = (select auth.uid()))
     order by v.visto desc nulls last, lower(p.nombre)
     limit 200;
end $$;

create or replace function public.chat_lista()
returns table (id uuid, tipo text, nombre text, evento uuid, miembros uuid[], texto text, de uuid, creado timestamptz, sin_leer int)
language plpgsql stable security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_no uuid[];
begin
  if v_yo is null then return; end if;
  select coalesce(array_agg(b.a), '{}') into v_no from public.chat_bloqueos b where b.de = v_yo;
  return query
    select c.id, c.tipo, c.nombre, c.evento,
           case when c.tipo in ('directo', 'grupo') then (select array_agg(m.jugador) from public.chat_miembros m where m.canal = c.id) end,
           u.texto, u.de, u.creado,
           (select count(*)::int from (select 1 from public.chat_mensajes x where x.canal = c.id and x.de <> v_yo and x.de <> all (v_no)
              and x.creado > coalesce(l.hasta, case when c.tipo = 'general' then now() else '-infinity'::timestamptz end) limit 100) n)
      from public.chat_canales c
      left join public.chat_leidos l on l.canal = c.id and l.jugador = v_yo
      left join lateral (select x.texto, x.de, x.creado from public.chat_mensajes x where x.canal = c.id and x.de <> all (v_no) order by x.creado desc limit 1) u on true
     where privado.chat_puede(c.id)
       and (c.tipo <> 'sala' or exists (select 1 from public.eventos e where e.id = c.evento and not e.cerrado and e.inicia > now() - interval '24 hours'))
       and (c.tipo <> 'directo' or (u.creado is not null and (select count(*) from public.chat_miembros m where m.canal = c.id) = 2))
     order by coalesce(u.creado, c.creado) desc
     limit 100;
end $$;

create or replace function public.chat_directo(p_con uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_par text; v_id uuid;
begin
  if p_con is null or p_con = v_yo or not privado.chat_cuenta(v_yo) or not privado.chat_cuenta(p_con) or privado.chat_cortado(v_yo, p_con) then raise exception 'sin permiso'; end if;
  v_par := least(v_yo::text, p_con::text) || ':' || greatest(v_yo::text, p_con::text);
  insert into public.chat_canales (tipo, par, creado_por) values ('directo', v_par, v_yo) on conflict (par) do nothing;
  select c.id into v_id from public.chat_canales c where c.par = v_par;
  insert into public.chat_miembros (canal, jugador) values (v_id, v_yo), (v_id, p_con) on conflict do nothing;
  return v_id;
end $$;

create or replace function privado.chat_meter(p_canal uuid, p_gente uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_gente), 0) not between 1 and 13 then raise exception 'grupo no válido'; end if;
  if exists (select 1 from unnest(p_gente) g where not privado.chat_cuenta(g) or privado.chat_cortado(g, (select auth.uid()))) then raise exception 'grupo no válido'; end if;
  perform 1 from public.chat_canales c where c.id = p_canal for update;
  insert into public.chat_miembros (canal, jugador) select p_canal, g from unnest(p_gente) g on conflict do nothing;
  if (select count(*) from public.chat_miembros m where m.canal = p_canal) > 14 then raise exception 'grupo lleno'; end if;
end $$;

-- ============ Funciones nuevas que llama la app ============
/** Qué es cada quien para mí: amigo, pedida (le pedí), te_pide o bloqueado. Nunca dice quién me bloqueó. */
create function public.chat_relaciones() returns table (jugador uuid, relacion text)
language plpgsql stable security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid());
begin
  return query
    select case when a.de = v_yo then a.para else a.de end, case when a.aceptada is not null then 'amigo' when a.de = v_yo then 'pedida' else 'te_pide' end
      from public.chat_amigos a where v_yo in (a.de, a.para) and not privado.chat_cortado(a.de, a.para)
    union all select b.a, 'bloqueado' from public.chat_bloqueos b where b.de = v_yo;
end $$;

/** Pide amistad o, si la otra persona ya la pidió, la acepta. */
create function public.chat_amigo(p_con uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid()); v_canal uuid := public.chat_directo(p_con); -- revisa las dos cuentas y los bloqueos
begin
  update public.chat_amigos a set aceptada = now() where a.de = p_con and a.para = v_yo and a.aceptada is null;
  if found then perform public.chat_enviar(v_canal, 'Acepté tu solicitud. ¡Ya somos amigos!'); return; end if;
  if (select count(*) from public.chat_amigos a where a.de = v_yo and a.aceptada is null) >= 50 then raise exception 'demasiadas solicitudes'; end if;
  insert into public.chat_amigos (de, para) values (v_yo, p_con) on conflict do nothing;
  if found then perform public.chat_enviar(v_canal, 'Te mandé una solicitud de amistad.'); end if;
end $$;

/** Quita la amistad, rechaza la solicitud o cancela la mía. No avisa. */
create function public.chat_amigo_quitar(p_con uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.chat_amigos a where (a.de = (select auth.uid()) and a.para = p_con) or (a.de = p_con and a.para = (select auth.uid())) $$;

create function public.chat_bloquear(p_con uuid, p_si boolean) returns void language plpgsql security definer set search_path = '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if p_si is null or p_con is null or p_con = v_yo or not privado.chat_cuenta(v_yo) then raise exception 'sin permiso'; end if;
  if not p_si then delete from public.chat_bloqueos b where b.de = v_yo and b.a = p_con; return; end if;
  if not privado.chat_cuenta(p_con) then raise exception 'sin permiso'; end if;
  insert into public.chat_bloqueos (de, a) values (v_yo, p_con) on conflict do nothing;
  perform public.chat_amigo_quitar(p_con);
end $$;

revoke all on function public.chat_relaciones(), public.chat_amigo(uuid), public.chat_amigo_quitar(uuid), public.chat_bloquear(uuid, boolean) from public, anon;
grant execute on function public.chat_relaciones(), public.chat_amigo(uuid), public.chat_amigo_quitar(uuid), public.chat_bloquear(uuid, boolean) to authenticated;
