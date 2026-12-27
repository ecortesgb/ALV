-- 082 — El logro Mano de piedra dice «Digno», el nombre actual de Martillazo (Elías, 27 dic 2026).
-- Aplicada el 27 dic 2026 con autorización de Elías, después de una prueba deshecha. Solo cambia un texto.
do $migracion$
declare n int;
begin
  update public.logros set descripcion = 'Gana 3 veces Digno.'
    where clave = 'mano-de-piedra' and juego = 'mj-martillazo' and descripcion = 'Gana 3 veces Martillazo.';
  get diagnostics n = row_count;
  if n <> 1 then raise exception '082: el logro Mano de piedra no es el esperado'; end if;
end $migracion$;
