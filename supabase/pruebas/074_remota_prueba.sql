-- Prueba de la 074 en la base remota. Termina SIEMPRE con una excepción: nada queda guardado. Se corre con permiso de Elías.
-- Crea cuentas de prueba, aplica la 074 tal cual el archivo (este archivo se arma con un script desde
-- supabase/migrations/074_perfiles_rapidos.sql) y llama a crear_perfil_rapido como cada cuenta.
do $prueba$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  r text := ''; t text; nom text; rap boolean; may boolean; otros int; otros2 int;
begin
  -- a: perfil recién creado · b: perfil de hace 2 días · c: usuarioN · d: perfil recién creado con datos de cuenta
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'perfil_prba' || left(replace(a::text, '-', ''), 8) || '@jugadores.alv.invalid', '', now(), now()),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'perfil_prbb' || left(replace(b::text, '-', ''), 8) || '@jugadores.alv.invalid', '', now() - interval '2 days', now()),
    (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'usuario9' || (floor(random() * 1e8))::bigint || '@jugadores.alv.invalid', '', now(), now()),
    (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'perfil_prbd' || left(replace(d::text, '-', ''), 8) || '@jugadores.alv.invalid', '', now(), now());
  insert into public.perfiles (id, nombre) select x, 'prueba' from unnest(array[a, b, c, d]) x on conflict (id) do nothing;
  insert into public.datos_cuenta (jugador, nacimiento, genero) values (d, date '1990-01-01', 'otro');
  select count(*) filter (where rapida) into otros from public.perfiles where id not in (a, b, c, d);

  -- 1) Antes: la función no existe.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin execute 'select public.crear_perfil_rapido($1)' using 'Ana'; t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | antes: ' || t;

  -- 2) Aplicar la 074 (mismo texto que el archivo).
  execute $m$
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
$m$;

  -- 3) Recién creado: queda perfil rápido, mayor de edad y con su nombre limpio.
  begin perform public.crear_perfil_rapido('  Ana   María '); t := 'PASO'; exception when others then t := sqlerrm; end;
  select nombre, rapida, mayor_18 into nom, rap, may from public.perfiles where id = a;
  r := r || ' | crear: ' || t || ' nombre=' || nom || ' rapida=' || rap || ' mayor=' || may;
  begin perform public.crear_perfil_rapido('Otra'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | repetir: ' || t;
  -- 4) Los que no deben poder.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.crear_perfil_rapido('Beto'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | viejo: ' || t;
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  begin perform public.crear_perfil_rapido('Cata'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | usuarioN: ' || t;
  perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true);
  begin perform public.crear_perfil_rapido('Dani'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | con datos: ' || t;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin perform public.crear_perfil_rapido('A'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | corto: ' || t;
  perform set_config('request.jwt.claims', '', true);
  begin perform public.crear_perfil_rapido('Ana'); t := 'PASO'; exception when others then t := sqlerrm; end;
  r := r || ' | sin sesion: ' || t;
  select rapida into rap from public.perfiles where id = b;
  r := r || ' | viejo intacto=' || (not rap);
  -- 5) Permisos y forma.
  r := r || ' | anon=' || has_function_privilege('anon', 'public.crear_perfil_rapido(text)', 'execute')
         || ' auth=' || has_function_privilege('authenticated', 'public.crear_perfil_rapido(text)', 'execute');
  select prosecdef::text || ' ' || coalesce(array_to_string(proconfig, ','), '-') into t from pg_proc where oid = 'public.crear_perfil_rapido(text)'::regprocedure;
  r := r || ' | secdef y path=' || t;
  select count(*) filter (where rapida) into otros2 from public.perfiles where id not in (a, b, c, d);
  r := r || ' | otros sin cambio=' || (otros = otros2);
  raise exception 'PRUEBA 074 (deshecha)%', r;
end $prueba$;
