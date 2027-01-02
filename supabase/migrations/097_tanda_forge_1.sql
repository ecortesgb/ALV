-- Tanda 1 de Forge: Groot adolescente, Gambito de película y Wolverine de película. Solo agrega cartas.
insert into privado.catalogo_cartas (tipo, id, rareza) values
  ('personaje', 'groot-adolescente', 'epica'),
  ('personaje', 'gambito-pelicula', 'epica'),
  ('personaje', 'wolverine-pelicula', 'epica')
  on conflict (tipo, id) do update set activo = true;
