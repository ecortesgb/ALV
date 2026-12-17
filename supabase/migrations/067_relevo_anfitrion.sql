-- 067 — Relevo del anfitrión (Elías, 17 dic 2026). SIN APLICAR: espera su «aplícala».
-- El celular del anfitrión lleva la partida. Con esto nombra por adelantado a otro jugador de la sala para que la lleve si el
-- suyo se cae. Usa `eventos.coanfitrion`, que existe desde la 001 y que hasta hoy nadie podía llenar.
-- Qué puede hacer el relevo (lo que `privado.es_anfitrion` ya permite desde la 001): mandar controles, publicar y terminar la
-- partida, y por eso leer las respuestas de los demás, igual que el anfitrión. NO puede cerrar la sala, sacar gente ni
-- nombrar a otro: esas funciones y esta piden al anfitrión exacto.

create or replace function public.nombrar_relevo(p_evento uuid, p_jugador uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if v_yo is null then raise exception 'sin sesión'; end if;
  if not exists (select 1 from public.eventos e where e.id = p_evento and e.anfitrion = v_yo and not e.cerrado) then
    raise exception 'sin permiso'; end if;
  -- null quita el relevo.
  if p_jugador = v_yo or (p_jugador is not null
    and not exists (select 1 from public.miembros_evento m where m.evento = p_evento and m.jugador = p_jugador)) then
    raise exception 'jugador no válido'; end if;
  update public.eventos set coanfitrion = p_jugador where id = p_evento and coanfitrion is distinct from p_jugador;
end $$;
revoke execute on function public.nombrar_relevo(uuid, uuid) from public, anon;
grant execute on function public.nombrar_relevo(uuid, uuid) to authenticated;

-- Quien sale de la sala (o lo sacan) deja de ser el relevo: si no, conservaría los permisos desde fuera.
create or replace function privado.quitar_relevo() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  update public.eventos set coanfitrion = null where id = old.evento and coanfitrion = old.jugador;
  return old;
end $$;
revoke execute on function privado.quitar_relevo() from public, anon, authenticated;
drop trigger if exists miembros_quitar_relevo on public.miembros_evento;
create trigger miembros_quitar_relevo after delete on public.miembros_evento for each row execute function privado.quitar_relevo();
