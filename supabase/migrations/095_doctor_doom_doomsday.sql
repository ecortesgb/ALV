-- 095 — Doctor Doom de Avengers: Doomsday (Elías, 1 ene 2027): carta nueva con cuatro estilos, sin tocar la del Doctor Doom que ya existe.
-- SIN APLICAR: se aplica al publicar, con sus figuras ya en el almacén. La 094 es del Deadpool pistolero.
-- Solo agrega. Para volver atrás: activo = false en 'doctor-doom-doomsday'.
insert into privado.catalogo_cartas (tipo, id, rareza) values ('personaje', 'doctor-doom-doomsday', 'legendaria')
  on conflict (tipo, id) do update set activo = true;
