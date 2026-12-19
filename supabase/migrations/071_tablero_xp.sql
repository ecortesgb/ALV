-- 071 — ALV Tablero da XP, monedas y resultados al terminar (diseño aprobado por Elías el 18 dic 2026). APLICADA el 18 dic 2026 (Elías: «Sí, aplícala»).
-- Después de aplicarla, el md5 del cuerpo vivo es 1169bc1dd63b423750314ca5ae5e2589 (para la próxima migración que la rehaga).
-- Cambia SOLO dos cosas de terminar_partida_sala, rehecha desde su cuerpo vivo con reemplazos exactos (como la 070), y solo si
-- ese cuerpo es el esperado: el de la 066 con los topes de 16 de la 070 (md5 leído en producción el 18 dic 2026). Si cambió,
-- se detiene sin tocar nada. `create or replace` conserva dueño, permisos y SECURITY DEFINER.
--   1) Agrega 'tablero' a la lista de juegos (conserva todos los de hoy y los topes de 16).
--   2) Tope de retos: en los demás juegos sigue siendo ceil(rondas / jugadores) (un reto por turno, uno por ronda en la mesa);
--      en el tablero cada quien juega un turno por ronda, así que puede cumplir hasta una casilla social por ronda: el tope es
--      `rondas`. Con el tope de siempre, quien cumpliera más de ceil(rondas / jugadores) perdía su fila entera (sin XP ni monedas).
-- El case va entre paréntesis: dentro de un `if` de PL/pgSQL, sin ellos su `then` cierra la condición del `if`.
-- Si otra migración posterior redefine terminar_partida_sala, debe conservar 'tablero' y este tope.

do $migracion$
declare
  d text;
begin
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if md5(d) <> '1811b30493dea93948e2191d09e430cb' then raise exception '071: terminar_partida_sala no es la 066 con la 070'; end if;
  if position($t$'mejor-respuesta'];$t$ in d) = 0 or position('v_retos > ceil(v_rondas::numeric / p_jugadores) then' in d) = 0 then
    raise exception '071: terminar_partida_sala sin los textos esperados'; end if;
  d := replace(d, $t$'mejor-respuesta'];$t$, $t$'mejor-respuesta', 'tablero'];$t$);
  d := replace(d, 'v_retos > ceil(v_rondas::numeric / p_jugadores) then',
    $t$v_retos > (case when p_juego = 'tablero' then v_rondas else ceil(v_rondas::numeric / p_jugadores) end) then$t$);
  execute d;
end $migracion$;
