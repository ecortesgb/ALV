-- 081 — Piso falso da XP y monedas, y el logro Sangre fría dice «Centinelas» (Elías, 27 dic 2026).
-- Aplicada el 27 dic 2026 con autorización de Elías, después de una prueba deshecha.
-- Sustituye a la 076, que no se aplicó: esperaba la función de la 075 y la 080 ya la había cambiado.
-- Solo agrega 'mj-piso' a dos listas de la función que está viva: conserva el candado de administrador, los topes de XP,
-- SECURITY DEFINER, search_path y los permisos. Si algo no coincide con lo esperado, se detiene sin cambiar nada.
do $migracion$
declare
  d_sala text := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  d_solo text := pg_get_functiondef('public.terminar_solo(text,text,integer,integer)'::regprocedure);
  a_sala constant text := $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy'];$t$;
  a_solo constant text := $t$'mj-paracaidas', 'mj-plataforma'];$t$;
  n int;
begin
  if (select md5(btrim(replace(p.prosrc, chr(13), ''), E' \t\n')) from pg_catalog.pg_proc p
        where p.oid = 'public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure) <> '3f8c29e11ce3b873c57a01b905a2aa32'
     or position(a_sala in d_sala) = 0 then raise exception '081: terminar_partida_sala no es la esperada'; end if;
  if (select md5(btrim(replace(p.prosrc, chr(13), ''), E' \t\n')) from pg_catalog.pg_proc p
        where p.oid = 'public.terminar_solo(text,text,integer,integer)'::regprocedure) <> 'fc1a272e32c483b4b03326171bea6542'
     or position(a_solo in d_solo) = 0 then raise exception '081: terminar_solo no es la de la 080'; end if;

  execute replace(d_sala, a_sala, $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy', 'mj-piso'];$t$);
  execute replace(d_solo, a_solo, $t$'mj-paracaidas', 'mj-plataforma', 'mj-piso'];$t$);

  update public.logros set descripcion = 'Gana 3 veces Centinelas.'
    where clave = 'sangre-fria' and juego = 'mj-alto-total' and descripcion = 'Gana 3 veces Alto total.';
  get diagnostics n = row_count;
  if n <> 1 then raise exception '081: el logro Sangre fría no es el esperado'; end if;
end $migracion$;
