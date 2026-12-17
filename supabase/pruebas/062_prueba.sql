-- Prueba de la 062 (unirse_evento con sala llena). Se corre entera dentro de una transacción que se deshace: no deja nada.
-- Uso local: docker exec -i supabase_db_alv-fiesta psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/pruebas/062_prueba.sql
-- Necesita al menos 10 perfiles mayores de edad y no invitados. Cada caso imprime «OK …» o detiene todo con un error.
begin;

create temp table t_gente on commit drop as
  select id, row_number() over (order by id) n from public.perfiles where mayor_18 and not invitado order by id limit 10;
do $$ begin if (select count(*) from t_gente) < 10 then raise exception 'faltan perfiles para la prueba'; end if; end $$;

-- Sala llena (8 miembros: gente 1–8) y sala con lugar (7 miembros: gente 1–7). Código de 6 letras/números.
insert into public.eventos (id, codigo, nombre, anfitrion) select '00000000-0000-4000-8000-000000000062', 'PRB062', 'Prueba 062', id from t_gente where n = 1;
insert into public.eventos (id, codigo, nombre, anfitrion) select '00000000-0000-4000-8000-000000000063', 'PRB063', 'Prueba 063', id from t_gente where n = 1;
insert into public.eventos (id, codigo, nombre, anfitrion, cerrado) select '00000000-0000-4000-8000-000000000064', 'PRB064', 'Prueba 064', id, true from t_gente where n = 1;
insert into public.miembros_evento (evento, jugador) select '00000000-0000-4000-8000-000000000062', id from t_gente where n <= 8;
insert into public.miembros_evento (evento, jugador) select '00000000-0000-4000-8000-000000000063', id from t_gente where n <= 7;

-- Llama a unirse_evento como un jugador (rol authenticated con su id en el JWT) y devuelve el resultado o el error.
create or replace function pg_temp.entra(p_n int, p_codigo text) returns text language plpgsql as $$
declare v_id uuid; v_r uuid;
begin
  select id into v_id from t_gente where n = p_n;
  perform set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin v_r := public.unirse_evento(p_codigo); exception when others then execute 'reset role'; return 'error: ' || sqlerrm; end;
  execute 'reset role';
  return 'ok';
end $$;

-- Permisos como en producción (respaldo del 28 nov: solo authenticated y service_role). La copia local trae además anon
-- por los permisos por omisión de Supabase al cargar el respaldo; aquí se quitan para probar contra lo real.
revoke execute on function public.unirse_evento(text) from anon;

-- 1) Con la versión de la 001: un miembro de la sala llena NO puede volver a entrar (el error que se arregla).
\i supabase/pendientes/062_unirse_sala_llena_REVERTIR.sql
create temp table t_acl on commit drop as select proacl::text acl from pg_proc where oid = 'public.unirse_evento(text)'::regprocedure;
do $$ begin
  if pg_temp.entra(3, 'prb062') <> 'error: sala llena' then raise exception 'antes: se esperaba «sala llena» para un miembro'; end if;
  raise notice 'OK antes: un miembro de sala llena recibía «sala llena» (error reproducido)';
end $$;

-- 2) Con la 062.
\i supabase/migrations/062_unirse_sala_llena.sql
do $$ declare n_antes int; begin
  select count(*) into n_antes from public.miembros_evento where evento = '00000000-0000-4000-8000-000000000062';
  if pg_temp.entra(3, 'prb062') <> 'ok' then raise exception 'un miembro de sala llena debe poder volver a entrar'; end if;
  if (select count(*) from public.miembros_evento where evento = '00000000-0000-4000-8000-000000000062') <> n_antes then raise exception 'volver a entrar no debe agregar filas'; end if;
  raise notice 'OK un miembro vuelve a entrar a su sala llena sin duplicarse';
  if pg_temp.entra(9, 'PRB062') <> 'error: sala llena' then raise exception 'quien no es miembro no debe entrar a sala llena'; end if;
  raise notice 'OK quien no es miembro recibe «sala llena»';
  if pg_temp.entra(9, ' prb063 ') <> 'ok' then raise exception 'quien no es miembro debe entrar si hay lugar'; end if;
  if not exists (select 1 from public.miembros_evento m join t_gente g on g.id = m.jugador where m.evento = '00000000-0000-4000-8000-000000000063' and g.n = 9) then raise exception 'no quedó como miembro'; end if;
  raise notice 'OK con lugar entra y queda como miembro (8 de 8)';
  if pg_temp.entra(10, 'PRB063') <> 'error: sala llena' then raise exception 'la sala ya está llena para el décimo'; end if;
  raise notice 'OK al llenarse, el siguiente recibe «sala llena»';
  if pg_temp.entra(1, 'PRB064') <> 'error: código no válido' then raise exception 'sala cerrada debe dar «código no válido»'; end if;
  raise notice 'OK sala cerrada: «código no válido», aunque seas el anfitrión';
end $$;

-- Sin sesión: rol anon no puede ejecutarla.
do $$ begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin perform public.unirse_evento('PRB062'); execute 'reset role'; raise exception 'anon no debe poder ejecutarla';
  exception when insufficient_privilege then execute 'reset role'; raise notice 'OK sin sesión (anon) no tiene permiso';
  end;
end $$;

-- Permisos iguales a la 001: authenticated sí; anon y public no; sigue siendo SECURITY DEFINER con search_path vacío.
do $$ declare f oid := 'public.unirse_evento(text)'::regprocedure; begin
  if not has_function_privilege('authenticated', f, 'execute') then raise exception 'authenticated perdió el permiso'; end if;
  if has_function_privilege('anon', f, 'execute') then raise exception 'anon no debe tener permiso'; end if;
  if not (select prosecdef from pg_proc where oid = f) then raise exception 'debe seguir siendo security definer'; end if;
  if not exists (select 1 from pg_proc where oid = f and 'search_path=""' = any(proconfig)) then raise exception 'search_path debe seguir vacío'; end if;
  if (select proacl::text from pg_proc where oid = f) is distinct from (select acl from t_acl) then raise exception 'la 062 cambió los permisos'; end if;
  raise notice 'OK permisos y SECURITY DEFINER iguales a la 001';
end $$;

rollback;
