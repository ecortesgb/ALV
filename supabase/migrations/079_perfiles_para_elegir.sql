-- 079 — Todos los perfiles para elegir, como en Netflix, y su administración (Elías, 25 dic 2026). 
-- Aplicada el 26 dic 2026 con autorización de Elías.
--
-- perfiles_para_elegir: nombre, personaje, nivel y aro de los perfiles rápidos. Solo los ve quien tiene sesión o quien trae el
-- código de una sala abierta (el QR). Sin código no se listan: el nombre es la llave de cada perfil (074) y la lista completa
-- a la vista de cualquiera en internet dejaría entrar como cualquiera. El id solo se entrega a un administrador.
-- admin_renombrar_perfil: cambia el nombre que se ve; con el que se entra sigue siendo el de siempre.
-- Borrar ya existe (admin_borrar_cuenta, 039) y crear es la misma alta de la 074.

create function public.perfiles_para_elegir(p_codigo text default null)
returns table (id uuid, slug text, nombre text, figura jsonb, nivel int, aro text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null and not exists (
    select 1 from public.eventos e where e.codigo = upper(coalesce(p_codigo, '')) and not e.cerrado and e.inicia > now() - interval '24 hours'
  ) then return; end if;
  return query
    select case when public.soy_admin() then p.id end,
           substring(u.email from '^perfil_([a-z0-9]{2,16})@'),
           p.nombre,
           (select to_jsonb(f.figura) from public.figuras_jugador f where f.jugador = p.id and f.activa limit 1),
           public.nivel_por_xp((select s.acumulada from privado.saldos_de(p.id) s limit 1)),
           (select a.aro from privado.aro_elegido a
             where a.jugador = p.id and exists (select 1 from privado.aros_jugador j where j.jugador = p.id and j.aro = a.aro))
      from public.perfiles p join auth.users u on u.id = p.id
     where p.rapida and u.email ~ '^perfil_[a-z0-9]{2,16}@jugadores\.alv\.invalid$'
     order by lower(p.nombre)
     limit 100;
end $$;
revoke all on function public.perfiles_para_elegir(text) from public;
grant execute on function public.perfiles_para_elegir(text) to anon, authenticated;

create function public.admin_renombrar_perfil(p_jugador uuid, p_nombre text)
returns void language plpgsql security definer set search_path = '' as $$
declare v text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
begin
  if not public.soy_admin() then raise exception 'sin permiso'; end if;
  if char_length(v) not between 2 and 20 then raise exception 'nombre no válido'; end if;
  update public.perfiles set nombre = v where id = p_jugador and rapida;
  if not found then raise exception 'no es perfil rápido'; end if;
end $$;
revoke all on function public.admin_renombrar_perfil(uuid, text) from public, anon;
grant execute on function public.admin_renombrar_perfil(uuid, text) to authenticated;
