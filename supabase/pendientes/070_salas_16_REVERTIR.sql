-- Reversión de la 070 (salas de hasta 16): vuelve los topes a 8. Falla si ya hay resultados con lugar o unidades > 8
-- (bórralos o súbelos a mano antes) o salas con más de 8 miembros (esas siguen, pero nadie más entra).
do $rev$
declare d text;
begin
  d := pg_get_functiondef('public.unirse_evento(text)'::regprocedure);
  execute replace(d, 'm.evento = v_ev.id) >= 16 then', 'm.evento = v_ev.id) >= 8 then');
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  d := replace(d, 'not between 2 and 16 then', 'not between 2 and 8 then');
  execute replace(d, 'jsonb_array_length(p_resultados) > 16 then', 'jsonb_array_length(p_resultados) > 8 then');
  d := pg_get_functiondef('privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure);
  d := replace(d, $t$privado.entero(x -> 'lugar', 1, 16)$t$, $t$privado.entero(x -> 'lugar', 1, 8)$t$);
  d := replace(d, '-coalesce(r.lug, 16)', '-coalesce(r.lug, 8)');
  d := replace(d, 'least(r.ulugar, 16)', 'least(r.ulugar, 8)');
  execute replace(d, $t$privado.entero(r.d -> 'peorLugar', 1, 16)$t$, $t$privado.entero(r.d -> 'peorLugar', 1, 8)$t$);
end $rev$;
alter table public.resultados_partida drop constraint resultados_partida_lugar_check;
alter table public.resultados_partida add constraint resultados_partida_lugar_check check (lugar between 1 and 8);
alter table public.resultados_partida drop constraint resultados_partida_unidades_check;
alter table public.resultados_partida add constraint resultados_partida_unidades_check check (unidades between 1 and 8);
