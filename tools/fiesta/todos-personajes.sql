-- Modo Fiesta: todos los personajes desbloqueados para todas las cuentas (solo la copia de la laptop).
create or replace function privado.fiesta_todos_personajes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into privado.personajes_comprados (jugador, personaje, origen)
    select new.id, c.id, 'regalo' from privado.catalogo_tienda_personajes c where c.activo
    on conflict do nothing;
  return new;
end $$;
drop trigger if exists fiesta_todos_personajes on public.perfiles;
create trigger fiesta_todos_personajes after insert on public.perfiles for each row execute function privado.fiesta_todos_personajes();
insert into privado.personajes_comprados (jugador, personaje, origen)
  select p.id, c.id, 'regalo' from public.perfiles p cross join privado.catalogo_tienda_personajes c where c.activo
  on conflict do nothing;
