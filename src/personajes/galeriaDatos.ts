// Galería «Elegir personaje» (ALV_PLAN_PERSONAJES_NUEVO.md §2.2): lógica pura. Categorías por saga, filtros sencillos
// (bando y tamaño), favoritos y páginas que se pasan de lado (sin bajar).
import type { Catalogo } from "./plano";
import type { Bando, Id } from "./tipos";
import { PERSONAJES_OCULTOS } from "./cabezas";
import { cartaDe, trajesDe } from "./formas";

export interface Tarjeta {
  id: Id; nombre: string; saga: Id; grupo: Id; bando: Bando; familia: Id;
  tamano: "normal" | "grande";
  /** URL de la foto de tarjeta, o null si la ficha no trae una que se pueda usar. */
  foto: string | null;
  prueba: boolean;
}

export const NOMBRE_SAGA: Record<string, string> = {
  marvel: "Marvel", dc: "DC", "star-wars": "Star Wars", "harry-potter": "Harry Potter", piratas: "Piratas",
  "senor-de-los-anillos": "El Señor de los Anillos", disney: "Disney", "looney-tunes": "Looney Tunes", simpsons: "Los Simpson",
  "plaza-sesamo": "Plaza Sésamo", muppets: "Los Muppets", "hora-de-aventura": "Hora de Aventura",
  "chicas-superpoderosas": "Las Chicas Superpoderosas", increibles: "Los Increíbles", futbol: "Fútbol", otros: "Otros",
};
const ORDEN_SAGA = ["marvel", "dc", "star-wars", "harry-potter", "disney", "simpsons", "looney-tunes", "muppets", "plaza-sesamo",
  "hora-de-aventura", "chicas-superpoderosas", "futbol", "senor-de-los-anillos", "piratas", "otros"];
/** Sagas chicas (van a «Otros» y su nombre se ve como grupo): solo el nombre bien escrito. */
const NOMBRE_SAGA_CHICA: Record<string, string> = {
  "volver-al-futuro": "Volver al Futuro", et: "E.T.", gremlins: "Gremlins", sonic: "Sonic", "scooby-doo": "Scooby-Doo",
  "mago-de-oz": "El Mago de Oz", monstruos: "Monstruos", invincible: "Invincible", "the-boys": "The Boys",
  picapiedra: "Los Picapiedra", "big-bang-theory": "The Big Bang Theory",
};
export const nombreSaga = (s: string) => NOMBRE_SAGA[s] ?? NOMBRE_SAGA_CHICA[s] ?? s.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());

/** Personajes que necesita una saga para tener su propio botón; con menos va a «Otros». */
export const SAGA_MINIMA = 3;

/** Qué estados de calidad salen en la galería (los «borrador» solo en pruebas). */
const VISIBLES = new Set(["jugable", "revision", "aprobado"]);

const NOMBRES_VISIBLES: Record<string, string> = {
  batman: "Batman gris", "batman-returns": "Batman Returns", "batman-excalibur": "Batman blanco",
  thor: "Thor", "thor-minifig": "Thor con rayos", loki: "Loki", "loki-minifig": "Loki con traje",
  wolverine: "Wolverine", "wolverine-mascara": "Wolverine con máscara",
  superman: "Superman", "superman-ojos-rojos": "Superman clásico",
  "star-lord-pelicula-casco": "Star-Lord (película)", "star-lord-pelicula-abierto": "Star-Lord (película)", // estilos de la misma carta
  "ciclope-chamarra": "Cíclope", "ciclope-ojos-rojos": "Cíclope", "ciclope-doomsday-chaqueta": "Cíclope (Doomsday)", "ciclope-doomsday-ojos": "Cíclope (Doomsday)",
  "spider-man-maguire-rota": "Spider-Man (Tobey Maguire)", "spider-man-maguire-sin-mascara": "Spider-Man (Tobey Maguire)",
  "doctor-doom-doomsday-blanco": "Doctor Doom (Doomsday)", "doctor-doom-doomsday-sin-capucha": "Doctor Doom (Doomsday)", "doctor-doom-doomsday-sin-mascara": "Doctor Doom (Doomsday)",
  "groot-adolescente-sonriente": "Groot adolescente", "groot-adolescente-seis-brazos": "Groot adolescente", "groot-adolescente-gancho": "Groot adolescente",
  "gambito-pelicula-cargado": "Gambito (película)",
  "wolverine-pelicula-sin-mascara": "Wolverine (película)", "wolverine-pelicula-limpio": "Wolverine (película)", "wolverine-pelicula-limpio-sin-mascara": "Wolverine (película)",
  "spider-man-holland-rojo-azul-rostro": "Spider-Man (Tom Holland)", "spider-man-holland-clasico": "Spider-Man (Tom Holland)", "spider-man-holland-clasico-rostro": "Spider-Man (Tom Holland)", "spider-man-holland-golpeado-mascara": "Spider-Man (Tom Holland)", "spider-man-holland-golpeado-lentes": "Spider-Man (Tom Holland)", "spider-man-holland-arana": "Spider-Man (Tom Holland)", "spider-man-holland-arana-rostro": "Spider-Man (Tom Holland)", "spider-man-holland-rojo-negro": "Spider-Man (Tom Holland)", "spider-man-holland-rojo-negro-lentes": "Spider-Man (Tom Holland)", "spider-man-holland-golpeado": "Spider-Man (Tom Holland)",
  "spider-man-cientifico": "Spider-Man (Andrew Garfield)", "spider-man-cientifico-mascara": "Spider-Man (Andrew Garfield)", "spider-man-cientifico-traje": "Spider-Man (Andrew Garfield)",
};
export const nombreVisible = (id: string, nombre: string) => NOMBRES_VISIBLES[id] ?? nombre.replace(/\s*\((?:minifig|Dimensions)\)/gi, "").trim();

export function tarjetas(catalogo: Catalogo, opciones: { conBorradores?: boolean; pruebas?: ReadonlySet<Id> } = {}): Tarjeta[] {
  const fuera: Tarjeta[] = [];
  for (const { ficha: f, base } of catalogo.values()) {
    if (!VISIBLES.has(f.calidad.estado) && !opciones.conBorradores) continue;
    if (PERSONAJES_OCULTOS.has(f.id) && !opciones.conBorradores) continue;
    const foto = /\.webp$|\.png$|\.jpg$/i.test(f.fotos.tarjeta) && !/no-hay/.test(f.fotos.tarjeta) ? new URL(f.fotos.tarjeta, base).href : null;
    fuera.push({ id: f.id, nombre: nombreVisible(f.id, f.nombre), saga: f.saga, grupo: f.grupo, bando: f.bando, familia: f.familia,
      tamano: f.familia === "bigfig" ? "grande" : "normal", foto, prueba: !!opciones.pruebas?.has(f.id) });
  }
  // Una saga sin botón propio (fuera de NOMBRE_SAGA) con 3 personajes o menos va a «Otros», con su nombre como grupo
  // (Elías, 2026-11-27: «como son menos de 3 que salgan en otros de la saga»): Volver al Futuro, E.T., Gremlins, Sonic…
  const cuantos = new Map<string, number>();
  for (const t of fuera) cuantos.set(t.saga, (cuantos.get(t.saga) ?? 0) + 1);
  for (const t of fuera) if (!(t.saga in NOMBRE_SAGA) && (cuantos.get(t.saga) ?? 0) <= SAGA_MINIMA) { t.grupo = t.saga; t.saga = "otros"; }
  const orden = (s: string) => { const i = ORDEN_SAGA.indexOf(s); return i < 0 ? ORDEN_SAGA.length : i; };
  return fuera.sort((a, b) => orden(a.saga) - orden(b.saga) || a.saga.localeCompare(b.saga) || a.nombre.localeCompare(b.nombre, "es"));
}

/** Una por carta: los estilos de un personaje no son cartas aparte. */
export const cartasUnicas = (l: readonly Tarjeta[]): Tarjeta[] => l.filter(t => cartaDe(t.id) === t.id);

/** Un personaje con todos sus trajes y transformaciones (Elías, 27 dic 2026: saga → personaje → traje). */
export interface PersonajeConTrajes { id: Id; nombre: string; /** El traje que lo representa en la lista. */ cara: Tarjeta; trajes: { t: Tarjeta; texto: string }[] }
/** Con qué traje y nombre se reconoce a quien tiene identidad secreta; los demás, con el primero de su guardarropa. */
const CARA: Readonly<Record<Id, string>> = { hulk: "Hulk", "iron-man": "Iron Man", "spider-man": "Spider-Man", "spider-gwen": "Spider-Gwen", batman: "Batman", loki: "Loki",
  "cristiano-ronaldo": "Cristiano Ronaldo" };
export function porPersonaje(lista: readonly Tarjeta[]): PersonajeConTrajes[] {
  const por = new Map(lista.map(t => [t.id, t])), vistos = new Set<Id>(), fuera: PersonajeConTrajes[] = [];
  for (const t of lista) {
    if (vistos.has(t.id)) continue;
    const suyos = trajesDe(t.id).flatMap(([id, texto]) => (por.has(id) ? [{ t: por.get(id)!, texto }] : []));
    const trajes = suyos.length ? suyos : [{ t, texto: t.nombre }];
    trajes.forEach(x => vistos.add(x.t.id));
    const cara = (trajes.find(x => x.t.id in CARA) ?? trajes[0]!).t;
    fuera.push({ id: cara.id, nombre: CARA[cara.id] ?? cara.nombre, cara, trajes });
  }
  const sagas = [...new Set(lista.map(t => t.saga))]; // en el orden en que vienen
  return fuera.sort((a, b) => sagas.indexOf(a.cara.saga) - sagas.indexOf(b.cara.saga) || a.nombre.localeCompare(b.nombre, "es"));
}

/** Los personajes de una saga ordenados por equipo. Solo una saga grande (Marvel) se parte; las demás son un solo equipo. */
export function porEquipo(deSaga: readonly PersonajeConTrajes[], saga: string) {
  const equipoDe = (p: PersonajeConTrajes) => (p.cara.grupo === saga || p.cara.grupo.startsWith("otros") ? "otros" : p.cara.grupo);
  const equipos = deSaga.length > 30 ? [...new Set(deSaga.map(equipoDe))].sort((a, b) => +(a === "otros") - +(b === "otros")) : [];
  return { equipos, equipoDe, lista: equipos.length ? equipos.flatMap(g => deSaga.filter(p => equipoDe(p) === g)) : [...deSaga] };
}

/** Color de fondo de cada saga y quién la representa. */
export const ASPECTO_SAGA: Record<string, { color: string; cara: string }> = {
  marvel: { color: "#b3121d", cara: "spider-man" }, dc: { color: "#8fa3c9", cara: "batman" }, "star-wars": { color: "#3a4056", cara: "darth-vader" },
  "harry-potter": { color: "#74212d", cara: "harry-potter" }, disney: { color: "#e8c65a", cara: "mickey-mouse" }, simpsons: { color: "#2f9fd8", cara: "bart-simpson" },
  "looney-tunes": { color: "#d9571c", cara: "bugs-bunny" }, muppets: { color: "#c9552b", cara: "animal" }, "hora-de-aventura": { color: "#2aa7a1", cara: "finn" },
  "chicas-superpoderosas": { color: "#d6458f", cara: "burbuja" }, futbol: { color: "#1f8a4c", cara: "lionel-messi" }, otros: { color: "#6a49b8", cara: "sonic" },
};

export interface Categoria { id: string; nombre: string; cuantos: number }
/** «Todos», «Favoritos» (si hay) y las sagas que tienen al menos un personaje, en su orden. */
export function categorias(lista: Tarjeta[], favoritos: ReadonlySet<Id>): Categoria[] {
  const porSaga = new Map<string, number>();
  for (const t of lista) porSaga.set(t.saga, (porSaga.get(t.saga) ?? 0) + 1);
  const favs = lista.filter(t => favoritos.has(t.id)).length;
  return [
    { id: "todos", nombre: "Todos", cuantos: lista.length },
    ...(favs ? [{ id: "favoritos", nombre: "Favoritos", cuantos: favs }] : []),
    ...[...porSaga].map(([id, cuantos]) => ({ id, nombre: nombreSaga(id), cuantos })),
  ];
}

export interface Filtro { categoria: string; bando: Bando | null; tamano: Tarjeta["tamano"] | null }
export const SIN_FILTRO: Filtro = { categoria: "todos", bando: null, tamano: null };

export function filtrar(lista: Tarjeta[], f: Filtro, favoritos: ReadonlySet<Id>): Tarjeta[] {
  return lista.filter(t =>
    (f.categoria === "todos" || (f.categoria === "favoritos" ? favoritos.has(t.id) : t.saga === f.categoria))
    && (!f.bando || t.bando === f.bando) && (!f.tamano || t.tamano === f.tamano));
}

/** Parte la lista en páginas de `porPagina` (al menos 1). */
export function paginas<T>(lista: T[], porPagina: number): T[][] {
  const n = Math.max(1, Math.floor(porPagina));
  const fuera: T[][] = [];
  for (let i = 0; i < lista.length; i += n) fuera.push(lista.slice(i, i + n));
  return fuera.length ? fuera : [[]];
}

/** Cuántas tarjetas caben en una caja (columnas × filas), con un tamaño mínimo de tarjeta. */
export function caben(ancho: number, alto: number, tarjeta = { min: 118, proporcion: 1.3, hueco: 10 }): { columnas: number; filas: number } {
  const columnas = Math.max(1, Math.floor((ancho + tarjeta.hueco) / (tarjeta.min + tarjeta.hueco)));
  const anchoReal = (ancho - tarjeta.hueco * (columnas - 1)) / columnas;
  const filas = Math.max(1, Math.floor((alto + tarjeta.hueco) / (anchoReal * tarjeta.proporcion + tarjeta.hueco)));
  return { columnas, filas };
}

// ---------- Favoritos (en este aparato; en la cuenta, después) ----------

const claveFav = (jugador: string) => "alv-personajes-favoritos-" + (jugador.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "local");
export function leerFavoritos(jugador: string): Set<Id> {
  try {
    const x = JSON.parse(localStorage.getItem(claveFav(jugador)) ?? "[]");
    return new Set(Array.isArray(x) ? x.filter((i): i is string => typeof i === "string" && /^[a-z0-9][a-z0-9-]{1,59}$/.test(i)).slice(0, 200) : []);
  } catch { return new Set(); }
}
export function guardarFavoritos(jugador: string, favs: ReadonlySet<Id>) {
  try { localStorage.setItem(claveFav(jugador), JSON.stringify([...favs].slice(0, 200))); } catch { /* sin almacenamiento */ }
}
