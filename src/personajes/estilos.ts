// Estilo de pelea y rango de los principales (Elías, 29 dic 2026: «categorizar por mayor poder como los X-Men… asignarles un
// nombre a su estilo»). El rango es su poder en la historia, no su ventaja en la partida: esa se compensa con su punto débil.
// Quien no está aquí es de colección: se puede elegir en todo, con golpes y disparo genéricos. Solo datos, sin DOM ni 3D.
import type { Id } from "./tipos";

export type Rango = "omega" | "alfa" | "beta" | "gamma";
export type EstiloPelea = "aracnido" | "titan" | "coloso" | "mente" | "arcano" | "velocista" | "descarga" | "fiera" | "arsenal" | "tactico" | "caos" | "cambia";

export const RANGOS: Readonly<Record<Rango, { nombre: string; letra: string; color: string; que: string }>> = {
  omega: { nombre: "Omega", letra: "Ω", color: "#ffd23f", que: "Rompe una regla del juego y lo paga caro" },
  alfa: { nombre: "Alfa", letra: "α", color: "#ff5a6e", que: "Poder enorme con un límite claro" },
  beta: { nombre: "Beta", letra: "β", color: "#5bb8ff", que: "Un don muy bueno en una cosa" },
  gamma: { nombre: "Gamma", letra: "γ", color: "#7fe08a", que: "Sin poderes: entrenamiento, armas y maña" },
};

/** `icono`: trazo de 24 × 24. */
export const ESTILOS: Readonly<Record<EstiloPelea, { nombre: string; pelea: string; debil: string; icono: string }>> = {
  aracnido: { nombre: "Arácnido", pelea: "Trepa, se columpia y jala con telaraña", debil: "Poca vida", icono: "M12 2v20M2 12h20M5 5l14 14M19 5L5 19M12 7l3.5 1.5L17 12l-1.5 3.5L12 17l-3.5-1.5L7 12l1.5-3.5z" },
  titan: { nombre: "Titán del cielo", pelea: "Vuela, embiste y cae con todo", debil: "Volar cansa y en el aire todos lo ven", icono: "M12 3v18M12 9C8 4 4 5 2 5c1 5 4 9 10 9M12 9c4-5 8-4 10-4-1 5-4 9-10 9" },
  coloso: { nombre: "Coloso", pelea: "Golpea el piso, aplaude y arrasa", debil: "Blanco grande y lento para girar", icono: "M5 11V7h3.5v4M8.5 7V5H12v6M12 5h3.5v6M15.5 7H19v7c0 4-3 7-7 7s-7-3-7-7v-3h8" },
  mente: { nombre: "Mente y Fuerza", pelea: "Levanta, jala y avienta sin tocar", debil: "Por la espalda no se defiende", icono: "M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7z" },
  arcano: { nombre: "Arcano", pelea: "Hechizos a distancia y engaños", debil: "Tarda en recargar", icono: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" },
  velocista: { nombre: "Velocista", pelea: "Pega al pasar y nadie lo alcanza", debil: "Quieto cae con muy poco", icono: "M14 5l7 7-7 7M7 5l7 7-7 7M2 9h4M2 15h4" },
  descarga: { nombre: "Descarga", pelea: "Rayo, fuego o energía de media distancia", debil: "Se queda sin carga", icono: "M13 2L4 14h7l-1 8 9-12h-7z" },
  fiera: { nombre: "Fiera", pelea: "Salta encima y no suelta", debil: "De lejos no pega", icono: "M6 3c0 7-1 12-3 18M12 3c0 7-1 12-3 18M18 3c0 7-1 12-3 18M21 6c0 5-1 9-2 13" },
  arsenal: { nombre: "Arsenal", pelea: "Dispara, se mueve y vuelve a disparar", debil: "Se queda sin energía", icono: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v6M12 16v6M2 12h6M16 12h6" },
  tactico: { nombre: "Táctico", pelea: "Golpes de entrenamiento y sorpresa", debil: "De frente aguanta como cualquiera", icono: "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM8.5 12l2.5 2.5 4.5-5" },
  caos: { nombre: "Caos", pelea: "Trampas y golpes que nadie espera", debil: "Ni ellos saben qué va a salir", icono: "M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" },
  cambia: { nombre: "Cambiaformas", pelea: "Cambia de tamaño, forma o cara", debil: "Cada forma tiene un hueco", icono: "M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5" },
};

const DE: Readonly<Record<EstiloPelea, Partial<Record<Rango, readonly Id[]>>>> = {
  aracnido: { alfa: ["venom"], beta: ["spider-man", "spider-gwen", "miles-morales"] },
  titan: { omega: ["superman", "sentry"], alfa: ["omni-man", "homelander", "mujer-maravilla", "capitana-marvel", "vision"] },
  coloso: { omega: ["hulk", "thanos"], alfa: ["hulkbuster", "centinela", "la-mole"], beta: ["groot", "bestia"] },
  mente: { omega: ["magneto"], alfa: ["darth-vader", "yoda", "luke-skywalker", "profesor-x", "darth-maul"] },
  arcano: { omega: ["doctor-strange-pelicula", "bruja-escarlata"], alfa: ["loki", "doctor-doom"], beta: ["harry-potter"] },
  velocista: { omega: ["flash"], alfa: ["quicksilver"], beta: ["sonic"] },
  descarga: { omega: ["thor", "tormenta"], alfa: ["antorcha-humana", "ghost-rider"], beta: ["ciclope", "gambito"] },
  fiera: { beta: ["wolverine", "black-panther"] },
  arsenal: { alfa: ["iron-man"], beta: ["doctor-octopus"], gamma: ["mandaloriano", "star-lord-pelicula", "rocket"] },
  tactico: { beta: ["capitan-america", "deadpool"], gamma: ["batman", "black-widow", "soldado-del-invierno", "jack-sparrow"] },
  caos: { gamma: ["joker", "harley-quinn"] },
  cambia: { beta: ["ant-man", "mr-fantastico", "mistica"] },
};
/** Aprobados por Elías que todavía no tienen figura. */
export const SIN_FIGURA: readonly Id[] = ["quicksilver", "sentry"];

/** Otras versiones de un principal: siguen siendo personajes aparte, con su cara y su nombre, pero pelean igual. */
export const VERSION_DE: Readonly<Record<Id, Id>> = {
  "ant-man-pelicula": "ant-man", "batman-excalibur": "batman", "batman-returns": "batman", "batman-pattinson": "batman", "bruce-pattinson": "batman", "ciclope-chamarra": "ciclope", "ciclope-ojos-rojos": "ciclope", "ciclope-doomsday": "ciclope", "ciclope-doomsday-chaqueta": "ciclope", "ciclope-doomsday-ojos": "ciclope", "doctor-doom-doomsday": "doctor-doom", "doctor-doom-doomsday-blanco": "doctor-doom", "doctor-doom-doomsday-sin-capucha": "doctor-doom", "doctor-doom-doomsday-sin-mascara": "doctor-doom", "groot-adolescente": "groot", "groot-adolescente-sonriente": "groot", "groot-adolescente-seis-brazos": "groot", "groot-adolescente-gancho": "groot", "gambito-pelicula": "gambito", "gambito-pelicula-cargado": "gambito", "doctor-strange": "doctor-strange-pelicula",
  "harry-potter-quidditch": "harry-potter", "iron-man-clasico": "iron-man", "iron-man-mk1": "iron-man", "iron-man-mk6": "iron-man", "iron-man-mk7": "iron-man", "iron-man-mk42": "iron-man",
  "joker-caballero-oscuro": "joker", "joker-clasico": "joker", "loki-minifig": "loki", "mujer-maravilla-clasica": "mujer-maravilla", "spider-man-negro": "spider-man", "spider-man-maguire": "spider-man", "spider-man-maguire-rota": "spider-man", "spider-man-maguire-sin-mascara": "spider-man", "spider-man-holland": "spider-man", "spider-man-holland-rojo-azul-rostro": "spider-man", "spider-man-holland-clasico": "spider-man", "spider-man-holland-clasico-rostro": "spider-man", "spider-man-holland-golpeado-mascara": "spider-man", "spider-man-holland-golpeado-lentes": "spider-man", "spider-man-holland-arana": "spider-man", "spider-man-holland-arana-rostro": "spider-man", "spider-man-holland-rojo-negro": "spider-man", "spider-man-holland-rojo-negro-lentes": "spider-man", "spider-man-holland-golpeado": "spider-man", "spider-man-cientifico": "spider-man", "spider-man-cientifico-mascara": "spider-man", "spider-man-cientifico-traje": "spider-man",
  "star-lord": "star-lord-pelicula", "star-lord-pelicula-casco": "star-lord-pelicula", "star-lord-pelicula-abierto": "star-lord-pelicula", "steve-rogers": "capitan-america", "superman-ojos-rojos": "superman", "thor-minifig": "thor", "venom-grande": "venom", "wolverine-mascara": "wolverine", "wolverine-pelicula": "wolverine", "wolverine-pelicula-sin-mascara": "wolverine", "wolverine-pelicula-limpio": "wolverine", "wolverine-pelicula-limpio-sin-mascara": "wolverine",
};
export const principalDe = (id: Id): Id => (Object.hasOwn(VERSION_DE, id) ? VERSION_DE[id]! : id);

export interface Sello { estilo: EstiloPelea; rango: Rango }
export const SELLOS: Readonly<Record<Id, Sello>> = Object.fromEntries(Object.entries(DE).flatMap(([estilo, r]) =>
  Object.entries(r).flatMap(([rango, l]) => l.map(id => [id, { estilo, rango } as Sello]))));
/** Su sello, o nulo si es de colección. */
export const selloDe = (id: Id): Sello | null => { const p = principalDe(id); return Object.hasOwn(SELLOS, p) ? SELLOS[p]! : null; };
