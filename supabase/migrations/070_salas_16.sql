-- 070 — Salas de hasta 16 jugadores (Elías, 18 dic 2026: «Sí, así»; para Aldeanos con 2 y 3 asesinos). APLICADA el 18 dic 2026 (Elías: «Sí, aplícala»).
-- Cambia SOLO los topes de 8 a 16; nada más de cada función. Para no copiar a mano cuerpos largos, cada función se rehace
-- desde su cuerpo vivo con reemplazos exactos, y solo si ese cuerpo es el esperado (md5 del 18 dic 2026: 062, 066 y 068).
-- Si alguna ya cambió, la migración se detiene sin tocar nada. `create or replace` conserva dueño, permisos y SECURITY DEFINER.
-- Los demás juegos siguen con su máximo (lo decide el catálogo en la app). El logro «Casa llena» ya cuenta 8 o más.

do $migracion$
declare
  d text;
begin
  -- 1) unirse_evento (062): la sala se llena con 16.
  d := pg_get_functiondef('public.unirse_evento(text)'::regprocedure);
  if md5(d) <> '40bbfa964666300f69a920ac505c04bb' then raise exception '070: unirse_evento no es la 062'; end if;
  if position('m.evento = v_ev.id) >= 8 then' in d) = 0 then raise exception '070: unirse_evento sin el tope'; end if;
  execute replace(d, 'm.evento = v_ev.id) >= 8 then', 'm.evento = v_ev.id) >= 16 then');

  -- 2) terminar_partida_sala (066): hasta 16 jugadores y 16 resultados.
  d := pg_get_functiondef('public.terminar_partida_sala(uuid,text,integer,jsonb)'::regprocedure);
  if md5(d) <> 'a1e7c6a03499ae42f99706a9e3d48688' then raise exception '070: terminar_partida_sala no es la 066'; end if;
  if position('not between 2 and 8 then' in d) = 0 or position('jsonb_array_length(p_resultados) > 8 then' in d) = 0 then
    raise exception '070: terminar_partida_sala sin los topes'; end if;
  d := replace(d, 'not between 2 and 8 then', 'not between 2 and 16 then');
  d := replace(d, 'jsonb_array_length(p_resultados) > 8 then', 'jsonb_array_length(p_resultados) > 16 then');
  execute d;

  -- 3) privado.guardar_resultados (068): lugares hasta 16.
  d := pg_get_functiondef('privado.guardar_resultados(uuid,uuid,text,jsonb)'::regprocedure);
  if md5(d) <> 'b836fba9b7445b59d14ee2b1bc9c31f4' then raise exception '070: guardar_resultados no es la 068'; end if;
  if position($t$privado.entero(x -> 'lugar', 1, 8)$t$ in d) = 0 or position('-coalesce(r.lug, 8)' in d) = 0
     or position('least(r.ulugar, 8)' in d) = 0 or position($t$privado.entero(r.d -> 'peorLugar', 1, 8)$t$ in d) = 0 then
    raise exception '070: guardar_resultados sin los topes'; end if;
  d := replace(d, $t$privado.entero(x -> 'lugar', 1, 8)$t$, $t$privado.entero(x -> 'lugar', 1, 16)$t$);
  d := replace(d, '-coalesce(r.lug, 8)', '-coalesce(r.lug, 16)');
  d := replace(d, 'least(r.ulugar, 8)', 'least(r.ulugar, 16)');
  d := replace(d, $t$privado.entero(r.d -> 'peorLugar', 1, 8)$t$, $t$privado.entero(r.d -> 'peorLugar', 1, 16)$t$);
  execute d;
end $migracion$;

-- 4) La tabla de resultados acepta lugares y unidades hasta 16.
alter table public.resultados_partida drop constraint resultados_partida_lugar_check;
alter table public.resultados_partida add constraint resultados_partida_lugar_check check (lugar between 1 and 16);
alter table public.resultados_partida drop constraint resultados_partida_unidades_check;
alter table public.resultados_partida add constraint resultados_partida_unidades_check check (unidades between 1 and 16);
