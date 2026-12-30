-- 089 — Las cartas de The Batman, con y sin máscara, salen en los sobres.
-- APLICADA el 30 dic 2026 después de un ensayo deshecho, con sus figuras ya en el almacén.
-- Para apagarlas: update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id in ('batman-pattinson', 'bruce-pattinson');
insert into privado.catalogo_cartas (tipo, id, rareza) values
  ('personaje', 'batman-pattinson', 'rara'), ('personaje', 'bruce-pattinson', 'rara');
