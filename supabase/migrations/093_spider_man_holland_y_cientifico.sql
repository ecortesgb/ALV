-- 093 — Spider-Man de Tom Holland y Spider-Man científico, con la carta de Arte de The Amazing Spider-Man (Elías, 31 dic 2026). La 092 está apartada para el tiraje de las cartas.
-- SIN APLICAR: se aplica al publicar, con sus figuras ya en el almacén.
-- Solo agrega. Para volver atrás: activo = false en las tres.
insert into privado.catalogo_cartas (tipo, id, rareza) values ('personaje', 'spider-man-holland', 'rara'), ('personaje', 'spider-man-cientifico', 'epica'),
  ('coleccionable', 'amazing-spider-man', 'epica')
  on conflict (tipo, id) do update set activo = true;
