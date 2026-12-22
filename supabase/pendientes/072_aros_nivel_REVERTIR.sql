-- Reversión de la 072 (aros de saga, nivel en la sala y nivel máximo 100). Deja nivel_por_xp como la 001 y
-- abrir_sobre_alv como la 058 (quita solo el bloque agregado). Borra lo nuevo: se pierden los aros comprados.
do $revertir$
declare d text; i int; j int;
begin
  d := pg_get_functiondef('public.nivel_por_xp(integer)'::regprocedure);
  execute replace(d, '  while n < 100 and resto >= 100 + 20 * (n - 1) loop', '  while resto >= 100 + 20 * (n - 1) loop');
  d := pg_get_functiondef('public.abrir_sobre_alv(text,integer,uuid)'::regprocedure);
  i := position('    -- 072: un aro de saga' in d);
  j := position('    if v_tipo = ''accesorio'' and v_id is null then' in d);
  if i > 0 and j > i then execute left(d, i - 1) || substr(d, j); end if;
end $revertir$;
drop function if exists public.estado_aros(), public.comprar_aro(text, int, uuid), public.elegir_aro(text), public.niveles_sala(uuid);
drop table if exists privado.pedidos_aros, privado.aro_elegido, privado.aros_jugador, privado.aros_tienda;
