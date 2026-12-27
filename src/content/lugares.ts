// La lista única de escenarios de ALV (Elías, 27 dic 2026): los mismos para los juegos de fiesta, El impostor, Aldeanos, regalos,
// el tablero y los minijuegos. Se dibujan en tools/minifig/escenario.js; cada uno lleva su foto en public/arte/fondos/ (celulares)
// y en public/arte/party/vistas/ (configurador).
export type IdEscena = "azotea" | "barco" | "alberca" | "campamento" | "feria" | "ring" | "teatro" | "concurso" | "cabana" | "nave" | "aldea" | "ciudad" | "playa" | "desierto" | "bosque-nevado" | "volcan";
/** `techo`: bajo techo no llueve ni cambia la hora. `agua`: al expulsado se lo lleva el mar. */
export const LUGARES: { id: IdEscena; nombre: string; texto: string; color: string; techo?: true; agua?: true }[] = [
  { id: "azotea", nombre: "Azotea", texto: "Terraza de fiesta sobre la ciudad.", color: "#7b4fd6" },
  { id: "barco", nombre: "Barco", texto: "Cubierta de un barco pirata.", color: "#168c94", agua: true },
  { id: "alberca", nombre: "Alberca", texto: "Palmeras y agua iluminada.", color: "#23a8d0", agua: true },
  { id: "campamento", nombre: "Campamento", texto: "Tiendas y fogata entre pinos.", color: "#46592f" },
  { id: "feria", nombre: "Feria", texto: "Rueda de la fortuna y puestos.", color: "#e54ca4" },
  { id: "ring", nombre: "Ring", texto: "Arena con público y reflectores.", color: "#e8242f", techo: true },
  { id: "teatro", nombre: "Teatro", texto: "Escenario con telón rojo.", color: "#a8141d", techo: true },
  { id: "concurso", nombre: "Concurso", texto: "Estudio de televisión.", color: "#5a43d6", techo: true },
  { id: "cabana", nombre: "Cabaña", texto: "Chimenea, troncos y nieve afuera.", color: "#1d5432", techo: true },
  { id: "nave", nombre: "Nave", texto: "Puente de mando en el espacio.", color: "#3b6ea8", techo: true },
  { id: "aldea", nombre: "Aldea", texto: "Casas de madera y faroles.", color: "#7c6244" },
  { id: "ciudad", nombre: "Ciudad", texto: "Calle con edificios y neones.", color: "#527da2" },
  { id: "playa", nombre: "Playa", texto: "Arena, muelle y mar.", color: "#e8ba54", agua: true },
  { id: "desierto", nombre: "Desierto", texto: "Dunas, cactus y carreta.", color: "#cf8847" },
  { id: "bosque-nevado", nombre: "Bosque nevado", texto: "Pinos con nieve y cabaña.", color: "#7baac1" },
  { id: "volcan", nombre: "Volcán", texto: "Ríos de lava y rocas.", color: "#e95222" },
];
