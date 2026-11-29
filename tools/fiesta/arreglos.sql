-- Arreglos de la copia de la laptop (Modo Fiesta). Los corre tools/fiesta/supabase-local.mjs al cargar la copia.
-- Producción no se toca desde aquí: si un arreglo también hace falta allá, va como migración con permiso de Elías.

-- 28 nov: quien ya es miembro de una sala llena (8) no podía volver a entrar («La sala está llena (8).»): el cupo se
-- revisaba antes de ver si ya estaba dentro. Ahora un miembro siempre vuelve a entrar.
create or replace function public.unirse_evento(p_codigo text) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_ev public.eventos;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  select * into v_ev from public.eventos e where e.codigo = upper(trim(p_codigo)) and not e.cerrado;
  if not found then raise exception 'código no válido'; end if;
  if exists (select 1 from public.miembros_evento m where m.evento = v_ev.id and m.jugador = v_uid) then return v_ev.id; end if;
  if (select count(*) from public.miembros_evento m where m.evento = v_ev.id) >= 8 then raise exception 'sala llena'; end if;
  insert into public.miembros_evento (evento, jugador) values (v_ev.id, v_uid) on conflict do nothing;
  return v_ev.id;
end $$;
