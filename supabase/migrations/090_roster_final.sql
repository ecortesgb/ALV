-- 090 — Roster final (Elías, 31 dic 2026): salen 22 personajes, Rescue vuelve y Gwen Stacy pasa a ser estilo de Spider-Gwen.
-- SIN APLICAR: se aplica al publicar.
-- Solo apaga y agrega: nadie pierde cartas ni compras. Para volver atrás: activo = true en lo que se quiera.
-- Los 22 ocultos son los de PERSONAJES_OCULTOS; gwen-stacy sigue visible, pero dentro de la carta de Spider-Gwen.
update privado.catalogo_cartas set activo = false where tipo = 'personaje' and id in (
  'mary-jane', 'elektra', 'blade', 'nick-fury', 'gata-negra', 'kingpin',
  'kraven', 'taskmaster', 'baymax', 'craneo-rojo', 'spider-woman', 'iceman',
  'arcangel', 'dientes-de-sable', 'ms-marvel', 'emma-frost', 'psylocke', 'modok',
  'iron-fist', 'bellatrix-lestrange', 'emperador-palpatine', 'odin', 'gwen-stacy');
update privado.catalogo_tienda_personajes set activo = false where id in (
  'mary-jane', 'elektra', 'blade', 'nick-fury', 'gata-negra', 'kingpin',
  'kraven', 'taskmaster', 'baymax', 'craneo-rojo', 'spider-woman', 'iceman',
  'arcangel', 'dientes-de-sable', 'ms-marvel', 'emma-frost', 'psylocke', 'modok',
  'iron-fist', 'bellatrix-lestrange', 'emperador-palpatine', 'odin', 'gwen-stacy');

insert into privado.catalogo_cartas (tipo, id, rareza) values ('personaje', 'rescue', 'rara')
  on conflict (tipo, id) do update set activo = true;
-- Quien ya tenía a Rescue o a Pepper Potts recibe la carta.
insert into privado.cartas_jugador (jugador, tipo, carta)
  select distinct jugador, 'personaje', 'rescue' from privado.personajes_comprados where personaje in ('rescue', 'pepper-potts')
  on conflict do nothing;
