-- 088 — Las cartas de Mark 1, Mark 7, Cíclope con chamarra y Steve Rogers ya salen en los sobres (Elías, 29 dic 2026: «Sí, dales de alta»).
-- APLICADA el 29 dic 2026 después de un ensayo deshecho; no quedó anotada en schema_migrations.
-- Solo agrega cuatro renglones. La rareza es la de rarezaPersonaje (cartas083.test.ts).
-- Para apagarlas: update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id in (…los 4); nadie pierde lo que tenga.
insert into privado.catalogo_cartas (tipo, id, rareza) values
  ('personaje', 'iron-man-mk1', 'rara'), ('personaje', 'iron-man-mk7', 'rara'),
  ('personaje', 'ciclope-chamarra', 'rara'), ('personaje', 'steve-rogers', 'rara');
