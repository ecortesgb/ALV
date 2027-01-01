-- 091 — Cíclope de Avengers: Doomsday y Spider-Man de Tobey Maguire (Elías, 31 dic 2026). La chaqueta de Cíclope pasa a ser estilo de su carta.
-- SIN APLICAR: se aplica al publicar, con sus figuras ya en el almacén.
-- Solo apaga y agrega: nadie pierde cartas ni compras. Para volver atrás: activo = true en ciclope-chamarra y false en las dos nuevas.
insert into privado.catalogo_cartas (tipo, id, rareza) values ('personaje', 'ciclope-doomsday', 'rara'), ('personaje', 'spider-man-maguire', 'rara')
  on conflict (tipo, id) do update set activo = true;
update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id = 'ciclope-chamarra';
-- Quien ya tenía la carta de la chaqueta recibe la de Cíclope.
insert into privado.cartas_jugador (jugador, tipo, carta)
  select distinct jugador, 'personaje', 'ciclope' from privado.cartas_jugador where tipo = 'personaje' and carta = 'ciclope-chamarra'
  on conflict do nothing;
