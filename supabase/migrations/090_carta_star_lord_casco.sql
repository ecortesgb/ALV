-- 090 — La carta de Star-Lord con casco sale en los sobres (la de sin casco ya existe desde la 083).
-- SIN APLICAR: pide el sí de Elías y que sus figuras ya estén en el almacén. Antes, un ensayo deshecho.
-- Para apagarla: update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id = 'star-lord-pelicula-casco';
insert into privado.catalogo_cartas (tipo, id, rareza) values ('personaje', 'star-lord-pelicula-casco', 'rara');
