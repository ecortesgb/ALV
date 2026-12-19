-- Reversión de la 071: quita 'tablero' y el tope de retos propio del tablero de terminar_partida_sala, con los reemplazos
-- inversos sobre su cuerpo vivo. Si no encuentra exactamente lo que puso la 071, se detiene sin tocar nada.
-- Las filas ya guardadas con 'tablero' (XP, monedas, resultados) se quedan; solo deja de aceptarse el juego.

do $revertir$
declare
  d text;
  lista constant text := $t$'mejor-respuesta', 'tablero'];$t$;
  tope constant text := $t$v_retos > (case when p_juego = 'tablero' then v_rondas else ceil(v_rondas::numeric / p_jugadores) end) then$t$;
begin
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if position(lista in d) = 0 or position(tope in d) = 0 then raise exception '071 revertir: terminar_partida_sala no trae la 071'; end if;
  d := replace(d, lista, $t$'mejor-respuesta'];$t$);
  d := replace(d, tope, 'v_retos > ceil(v_rondas::numeric / p_jugadores) then');
  execute d;
end $revertir$;
