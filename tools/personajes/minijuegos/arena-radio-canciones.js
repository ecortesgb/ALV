// La radio de la Arena: cinco estaciones de música original, escrita como datos. Grupos y canciones inventados.
// `acordes`: semitonos sobre `raiz` (un acorde por compás). Patrones de 16 pasos: x suena, o más suave, . calla.
// En `bajo` y `melodia`, cada letra es una nota del acorde: 0 raíz, 1 tercera, 2 quinta, 3 octava, 4 tercera arriba, 5 quinta arriba.
export const ESTACIONES = [
  { nombre: "Ladrillo Rock", dial: "88.1", bpm: 132, onda: "sawtooth", canciones: [
    { titulo: "Tornillo suelto", grupo: "Los Encajados", raiz: 40, acordes: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], bombo: "x.....x.x.......", caja: "....x.......x...", plato: "x.x.x.x.x.x.x.x.", bajo: "0.0.0.0.0.0.0.2.", acorde: "x..x..x.x..x..x.", melodia: "....3...2...1.2." },
    { titulo: "Sin instructivo", grupo: "Los Encajados", raiz: 45, acordes: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 11, 14]], bombo: "x..x....x..x....", caja: "....x.......x..x", plato: "x.x.x.x.x.x.x.x.", bajo: "0..0..0.2..2..0.", acorde: "x.......x.x.....", melodia: "3.2.....4...3.1." },
  ] },
  { nombre: "La Sabrosa Pieza", dial: "92.5", bpm: 96, onda: "square", canciones: [
    { titulo: "El baile del botón", grupo: "Sonora Placa Verde", raiz: 43, acordes: [[0, 3, 7], [0, 3, 7], [7, 11, 14], [0, 3, 7]], bombo: "x...x...x...x...", caja: "..o...o...o...o.", plato: "x.xxx.xxx.xxx.xx", bajo: "0...2...0...2...", acorde: "..x...x...x...x.", melodia: "0.1.2...4.2.1..." },
    { titulo: "Cumbia de la grúa", grupo: "Chavo Tabique y su conjunto", raiz: 45, acordes: [[0, 3, 7], [5, 8, 12], [7, 11, 14], [0, 3, 7]], bombo: "x.......x.......", caja: "..o.o.o...o.o.o.", plato: "x.xxx.xxx.xxx.xx", bajo: "0.....2.0.....2.", acorde: "..x...x...x...x.", melodia: "2..3..4.2..1..0." },
  ] },
  { nombre: "Pulso Plástico", dial: "97.3", bpm: 126, onda: "sawtooth", canciones: [
    { titulo: "Luz de neón", grupo: "Circuito Nueve", raiz: 41, acordes: [[0, 3, 7], [0, 3, 7], [8, 12, 15], [10, 14, 17]], bombo: "x...x...x...x...", caja: "....x.......x...", plato: "..x...x...x...x.", bajo: "..0...0...0..00.", acorde: "x..x..x.........", melodia: "3.5.4.3.5.4.3.2." },
    { titulo: "Autopista azul", grupo: "Circuito Nueve", raiz: 38, acordes: [[0, 3, 7], [3, 7, 10], [10, 14, 17], [8, 12, 15]], bombo: "x...x...x...x...", caja: "....x.......x.o.", plato: "o.x.o.x.o.x.o.x.", bajo: "0.3.0.3.0.3.0.3.", acorde: "......x.......x.", melodia: "0...4...3..5...." },
  ] },
  { nombre: "Corazón de Bloque", dial: "101.9", bpm: 72, onda: "triangle", canciones: [
    { titulo: "Te faltó una pieza", grupo: "Mariana Engrane", raiz: 48, acordes: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bombo: "x.........x.....", caja: "........o.......", plato: "x...x...x...x...", bajo: "0.......2.......", acorde: "x.x.x.x.x.x.x.x.", melodia: "4.......3...2..." },
    { titulo: "Armarte otra vez", grupo: "Mariana Engrane", raiz: 46, acordes: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]], bombo: "x...............", caja: "........o.......", plato: "..o...o...o...o.", bajo: "0.........2.....", acorde: "x...x...x...x...", melodia: "2...4.....3..1.." },
  ] },
  { nombre: "Base Encajada", dial: "106.7", bpm: 90, onda: "square", canciones: [
    { titulo: "Desde el cofre", grupo: "MC Bisagra", raiz: 36, acordes: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [3, 7, 10]], bombo: "x.....x...x.....", caja: "....x.......x...", plato: "x.x.x.xxx.x.x.x.", bajo: "0.....0...2...0.", acorde: "x.........o.....", melodia: "......3.5.......3" },
    { titulo: "Barrio de placas", grupo: "MC Bisagra y La Tuerca", raiz: 39, acordes: [[0, 3, 7], [10, 14, 17], [8, 12, 15], [7, 11, 14]], bombo: "x..x......x..x..", caja: "....x.......x...", plato: "xxxxx.xxxxxxx.xx", bajo: "0..0......2..3..", acorde: "........x.......", melodia: "3...2.1.......0." },
  ] },
];
/** Lo que dice Don ALVur en la radio, solo en texto. */
export const LOCUCIONES = [
  "Don ALVur al aire: si van manejando, no lean esto.",
  "Tráfico: todo tranquilo, salvo el que viene disparando.",
  "Seguimos con pura música armada en casa.",
  "Saludos al transeúnte que se quedó sin coche.",
  "Recuerden: el freno es el otro pedal.",
  "Clima para hoy: lluvia de piezas sueltas.",
  "Esta canción va para quien todavía no abre un cofre.",
  "No le cambien, que la que sigue está igual de buena.",
];
