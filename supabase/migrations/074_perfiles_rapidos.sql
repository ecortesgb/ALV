-- 074 — Perfiles rápidos (Elías, 22 dic 2026: «conectarse con QR sin registrarse… un usuario simple y ese mismo les sirva
-- de contraseña… como los perfiles de Netflix»). ESCRITA, SIN APLICAR: pide el «aplícala» de Elías.
--
-- El celular crea la cuenta con el correo interno `perfil_<nombre sin acentos ni espacios>@jugadores.alv.invalid` y una
-- contraseña que sale del mismo nombre (la app la arma; el nombre ES la llave, como pidió Elías). Luego llama a
-- crear_perfil_rapido para dejarla lista: nombre visible, `rapida` (sin fecha de nacimiento ni datos de cuenta) y mayor de
-- edad (la persona lo confirma en la pantalla, igual que «Entrar sin cuenta» de la 053/057).
-- Solo sirve para una cuenta `perfil_…` recién creada (15 min) que todavía no es perfil rápido ni tiene datos de cuenta:
-- no convierte cuentas normales ni las de usuarioN.
-- OJO (aceptado por diseño): quien sepa el nombre de un perfil puede entrar a él. Las cuentas con contraseña no cambian.

create or replace function public.crear_perfil_rapido(p_nombre text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_yo uuid := (select auth.uid());
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
begin
  if v_yo is null then raise exception 'sin sesión'; end if;
  if char_length(v_nombre) not between 2 and 20 then raise exception 'nombre no válido'; end if;
  if exists (select 1 from public.datos_cuenta d where d.jugador = v_yo) then raise exception 'no es perfil rápido'; end if;
  if not exists (select 1 from auth.users u where u.id = v_yo and u.email ~ '^perfil_[a-z0-9]{2,16}@jugadores\.alv\.invalid$'
                 and u.created_at > now() - interval '15 minutes') then raise exception 'no es perfil rápido'; end if;
  if exists (select 1 from public.perfiles p where p.id = v_yo and p.rapida) then raise exception 'ya creado'; end if;
  update public.perfiles set rapida = true, mayor_18 = true, nombre = v_nombre where id = v_yo;
end $$;
revoke all on function public.crear_perfil_rapido(text) from public, anon;
grant execute on function public.crear_perfil_rapido(text) to authenticated;
