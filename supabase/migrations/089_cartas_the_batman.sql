-- 089 — Las cartas de The Batman, con y sin máscara, salen en los sobres.
-- SIN APLICAR: pide el sí de Elías y que sus figuras ya estén en el almacén. Antes, un ensayo deshecho.
-- Para apagarlas: update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id in ('batman-pattinson', 'bruce-pattinson');
insert into privado.catalogo_cartas (tipo, id, rareza) values
  ('personaje', 'batman-pattinson', 'rara'), ('personaje', 'bruce-pattinson', 'rara');
