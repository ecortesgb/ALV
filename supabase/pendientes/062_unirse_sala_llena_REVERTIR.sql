-- Reversión de la 062: deja unirse_evento como en la 001 (el cupo se revisa antes de ver si ya es miembro).
create or replace function public.unirse_evento(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_ev public.eventos;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  select * into v_ev from public.eventos e where e.codigo = upper(trim(p_codigo)) and not e.cerrado;
  if not found then raise exception 'código no válido'; end if;
  if (select count(*) from public.miembros_evento m where m.evento = v_ev.id) >= 8 then raise exception 'sala llena'; end if;
  insert into public.miembros_evento (evento, jugador) values (v_ev.id, v_uid) on conflict do nothing;
  return v_ev.id;
end $$;
