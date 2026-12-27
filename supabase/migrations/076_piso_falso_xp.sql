-- 076 - Piso falso: XP, monedas y resultados; Digno en el texto del logro.
-- NO APLICAR: la sustituye la 081 (aplicada el 27 dic 2026). Antes: Elías debe autorizar su aplicación y la prueba en
-- transacción deshecha. No cambia el límite de jugadores ni los topes de XP.
--
-- BASE de terminar_partida_sala: 066 con 070 (topes de 16), 071 (Tablero)
-- y 073 (regalos y Jeopardy). Se verifica la 073 deshaciendo únicamente
-- su cambio de lista y comparando el md5 de la 071, documentado por la 073.
-- BASE de terminar_solo: 075 (md5 del cuerpo local, recortando solo espacio
-- exterior y normalizando CRLF). No se consultó la base de datos.
--
-- CREATE OR REPLACE a partir de pg_get_functiondef conserva propietario,
-- SECURITY DEFINER, search_path y los permisos vigentes. Los dos cambios
-- y la descripción se ejecutan en un solo bloque: si no coinciden los
-- cuerpos o el logro esperado, se aborta sin modificar ninguno.

do $migracion$
declare
  d_sala text;
  d_solo text;
  cuerpo_solo text;
  n int;
begin
  d_sala := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if position($t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy'];$t$ in d_sala) = 0
     or md5(replace(d_sala, $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy'];$t$,
                    $t$'mejor-respuesta', 'tablero'];$t$)) <> '1169bc1dd63b423750314ca5ae5e2589' then
    raise exception '076: terminar_partida_sala no coincide con la 073';
  end if;

  d_solo := pg_get_functiondef('public.terminar_solo(text,text,integer,integer)'::regprocedure);
  select p.prosrc into cuerpo_solo from pg_catalog.pg_proc p
    where p.oid = 'public.terminar_solo(text,text,integer,integer)'::regprocedure;
  if cuerpo_solo is null
     or md5(btrim(replace(cuerpo_solo, chr(13), ''), E' \t\n')) <> 'd482011b3ec909e45064afc523ea1a49'
     or position('SECURITY DEFINER' in d_solo) = 0
     or position($t$SET search_path TO ''$t$ in d_solo) = 0
     or position($t$'mj-paracaidas', 'mj-plataforma'];$t$ in d_solo) = 0 then
    raise exception '076: terminar_solo no coincide con la 075';
  end if;

  -- Añadir solo un id a cada lista, conservando todas las validaciones.
  execute replace(d_sala, $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy'];$t$,
                  $t$'mejor-respuesta', 'tablero', 'regalos', 'jeopardy', 'mj-piso'];$t$);
  execute replace(d_solo, $t$'mj-paracaidas', 'mj-plataforma'];$t$,
                  $t$'mj-paracaidas', 'mj-plataforma', 'mj-piso'];$t$);

  update public.logros set descripcion = 'Gana 3 veces Digno.'
    where clave = 'mano-de-piedra' and juego = 'mj-martillazo'
      and descripcion = 'Gana 3 veces Martillazo.';
  get diagnostics n = row_count;
  if n <> 1 then raise exception '076: descripción de Mano de piedra no coincide con la 055'; end if;
end $migracion$;
