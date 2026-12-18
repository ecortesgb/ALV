-- 069 — Calificar cartas desde cada celular (Elías, 18 dic 2026: «Sí, así»). APLICADA el 18 dic 2026 («Sí, aplícala»).
-- Cada cuenta da 👍 (+1) o 👎 (-1) a una carta del contenido; un voto por persona y carta, que puede cambiar o quitar (0).
-- Nadie toca la tabla directo: se vota con `votar_carta` y se leen los totales (más el voto propio) con `votos_cartas`.
-- Los totales no dicen quién votó qué. No da XP ni monedas.

create table public.votos_carta (
  perfil uuid not null references public.perfiles(id) on delete cascade,
  carta text not null check (carta ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
  voto smallint not null check (voto in (-1, 1)),
  actualizado timestamptz not null default now(),
  primary key (perfil, carta)
);
alter table public.votos_carta enable row level security;
-- Sin políticas: ni anon ni authenticated leen o escriben la tabla; solo las dos funciones de abajo.
revoke all on table public.votos_carta from public, anon, authenticated;
create index votos_carta_carta on public.votos_carta (carta);

-- Vota (1 o -1) o quita el voto (0). Valida sesión, perfil, carta y voto dentro de la función.
create or replace function public.votar_carta(p_carta text, p_voto integer)
returns void language plpgsql security definer set search_path to '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if v_yo is null then raise exception 'sin sesión'; end if;
  if not exists (select 1 from public.perfiles p where p.id = v_yo) then raise exception 'sin perfil'; end if;
  if p_carta is null or p_carta !~ '^[a-z0-9][a-z0-9_-]{0,79}$' then raise exception 'carta no válida'; end if;
  if p_voto is null or p_voto not in (-1, 0, 1) then raise exception 'voto no válido'; end if;
  if p_voto = 0 then
    delete from public.votos_carta where perfil = v_yo and carta = p_carta;
  else
    insert into public.votos_carta (perfil, carta, voto) values (v_yo, p_carta, p_voto)
    on conflict (perfil, carta) do update set voto = excluded.voto, actualizado = now();
  end if;
end $$;
revoke execute on function public.votar_carta(text, integer) from public, anon;
grant execute on function public.votar_carta(text, integer) to authenticated;

-- Totales por carta (de todas las cuentas) y el voto propio. Solo cartas con algún voto.
create or replace function public.votos_cartas()
returns table (carta text, mas integer, menos integer, mio integer)
language plpgsql stable security definer set search_path to '' as $$
declare v_yo uuid := (select auth.uid());
begin
  if v_yo is null then raise exception 'sin sesión'; end if;
  return query
    select v.carta,
           count(*) filter (where v.voto = 1)::integer,
           count(*) filter (where v.voto = -1)::integer,
           coalesce(max(v.voto) filter (where v.perfil = v_yo), 0)::integer
    from public.votos_carta v
    group by v.carta;
end $$;
revoke execute on function public.votos_cartas() from public, anon;
grant execute on function public.votos_cartas() to authenticated;
