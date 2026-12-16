-- Volver a entrar a tu propia sala cuando ya está llena (Elías, 28 nov, Modo Fiesta): unirse_evento revisaba el cupo de
-- 8 antes de ver si quien entra ya era miembro, así que al recargar la página o abrir la sala desde otro aparato salía
-- «La sala está llena (8).» aunque fueras parte de ella. Misma función de la 001: solo se revisa primero si ya es
-- miembro (en ese caso no inserta nada y devuelve la sala). Para quien no es miembro, el cupo y lo demás siguen igual.
-- create or replace conserva los permisos de la 001 (solo authenticated puede ejecutarla).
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
