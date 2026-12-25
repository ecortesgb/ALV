-- Colección más simple (Elías, 24 dic 2026): menos figuras y sin accesorios. Quedan cartas de personajes, comodines y aros.
-- Solo apaga: no borra filas. Quien ya compró algo lo conserva (personajes_comprados no se toca).
-- Para volver a vender algo: update ... set activo = true where id = '...'.
-- La misma lista está en PERSONAJES_OCULTOS (src/personajes/cabezas.ts).
update privado.catalogo_tienda_personajes set activo = false where id in (
  -- se ven mal
  'aquaman', 'moana', 'mr-increible', 'tormenta-minifig', 'monstruo-galletas', 'marceline', 'edna-moda', 'superior-spider-man',
  -- repetidas: queda la mejor de cada una
  'batman-gris-claro', 'batman-gris-oscuro', 'batman-logo-dorado', 'batman-logo-amarillo', 'robin-lego-batman',
  'darth-vader-minifig', 'voldemort-dimensions', 'harry-potter-chamarra-abierta', 'harry-potter-chamarra-azul',
  'harry-potter-dimensions', 'hermione-chamarra', 'spider-man-minifig', 'spider-man-simbionte',
  'soldado-del-invierno-minifig', 'iron-man-mk42-minifig', 'iron-man-mk6', 'fenix-oscura', 'capitan-america-clasico',
  -- secundarios
  'arnim-zola', 'whiplash', 'viper', 'sif', 'malekith', 'maria-hill', 'coulson', 'jane-foster', 'pepper-potts', 'tia-may',
  'hombre-absorbente', 'shocker', 'union-jack', 'capitan-britania', 'sapo', 'pyro', 'polaris', 'havok', 'el-lider',
  'super-skrull', 'rescue', 'howard-el-pato', 'chica-ardilla', 'heimdall', 'mandarin', 'ronan', 'bullseye', 'iron-spider',
  'bruja-malvada', 'vampiro');

-- Capitán América pasa a ser de los libres, en lugar del clásico: los libres no se venden.
update privado.catalogo_tienda_personajes set activo = false where id = 'capitan-america';

-- Accesorios fuera. Con todos apagados, abrir_sobre_alv ya entrega un comodín donde tocaba un accesorio
-- (sobre básico: personaje 40 %, comodín 60 %) y comprar_accesorio los rechaza: no hace falta cambiar funciones.
update privado.accesorios_tienda set activo = false where activo;
update privado.sobres_alv set activo = false where id = 'accesorios';
update privado.sobres_alv set ranuras = array['personaje', 'comodin', 'comodin'] where id = 'mixto';
