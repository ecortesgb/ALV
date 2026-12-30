// ALV PARTY (Competitivo, decisión de Elías, 27 nov 2026): los Mini-Juegos dentro de su propio configurador.
// Solo datos. Las reglas viven en src/personajes/minijuegos/*.ts y la TV en tools/personajes/minijuegos/tv-*.html.
// XP y monedas: las da el servidor con terminar_partida_sala (049) cuando el anfitrión de la sala tiene sesión.

import { LUGARES, type IdEscena } from "./lugares";
import type { NivelRival } from "./rivales";
import { mapaValido, type MapaId } from "./arenaMapas";
import { escribeReglas, leerReglas, type ReglasArena } from "./arenaReglas";

/** Lo que se elige en «Escenario»: cualquier lugar de la lista común. En ALVacío hay además tres plataformas de altura, y varios
 * lugares traen su propia plataforma (las losas, en personajes/minijuegos/escenarios.ts). «mezcla»: al azar; en ALVacío, uno por ronda. */
export type IdLugar = "mezcla" | IdEscena | "rascacielos" | "avion" | "tren";
type LugarParty = { id: IdLugar; nombre: string; texto: string; color: string };
const MEZCLA: LugarParty = { id: "mezcla", nombre: "Mezcla", texto: "Uno distinto cada vez.", color: "#ffcf2e" };
const PLATAFORMAS: Partial<Record<IdLugar, string>> = {
  azotea: "Plataforma redonda que se encoge.", ring: "Las cuerdas te rebotan.", rascacielos: "Ráfagas de viento y el techo se cae.", avion: "Volando, con el viento en contra.",
  alberca: "Balsas flotantes que se hunden hacia el centro.", feria: "La plataforma gira y sus sectores pueden caer.", volcan: "Rocas que caen sobre la lava.",
  barco: "La cubierta se ladea con el viento.", tren: "Tira a los demás a las vías: el tren se los lleva.",
};
const ALTURA: LugarParty[] = [{ id: "rascacielos", nombre: "Rascacielos", texto: "", color: "#2f7bff" }, { id: "avion", nombre: "Avión", texto: "", color: "#1fb35c" }, { id: "tren", nombre: "Tren", texto: "", color: "#88714d" }];
/** Los de todos los minijuegos. */
export const LUGARES_CIUDAD: LugarParty[] = [MEZCLA, ...LUGARES];
/** Los de ALVacío, con lo que hace su plataforma. */
export const ESCENARIOS_PISTA: LugarParty[] = [MEZCLA, ...[...LUGARES, ...ALTURA].map(l => ({ ...l, texto: PLATAFORMAS[l.id] ?? `Plataforma redonda. ${l.texto}` }))];
export const LUGARES_PARTY = ESCENARIOS_PISTA;
const lugarDe = (id: unknown): IdLugar | null => LUGARES_PARTY.find(l => l.id === id)?.id ?? null;
const paramsLugar = (c: { juego: IdMini; lugar?: IdLugar }): Record<string, string> => {
  const lugar = lugarDe(c.lugar);
  if (!lugar) return {};
  if (!miniDe(c.juego)?.lugares) return { lugar: ALTURA.some(l => l.id === lugar) ? "mezcla" : lugar };
  // ALVacío: la plataforma del lugar, o la redonda si no tiene una; y siempre el lugar que se ve abajo.
  return lugar === "mezcla" ? { escenario: lugar } : { escenario: lugar in PLATAFORMAS ? lugar : "azotea", lugar: ALTURA.some(l => l.id === lugar) ? "alturas" : lugar };
};

export type IdMini = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "plataforma" | "piso" | "arena";

export interface Minijuego {
  id: IdMini;
  /** Id en la base (terminar_partida_sala y logros). */
  idBase: string;
  nombre: string;
  descripcion: string;
  /** Qué botón usa en el mando. */
  mando: string;
  /** Página de la TV, relativa a tools/personajes/minijuegos/. */
  tv: string;
  categoria: IdCategoria;
  /** Duración aproximada de una partida. */
  duracion: string;
  color: string;
  emoji: string;
  /** Portada (arte de Elías, 800×598) en public/arte/party/. */
  portada: string;
  /** Mini tutorial de la pantalla de carga: 3 pasos cortos. */
  tutorial: string[];
  /** Qué hace cada botón, por su lugar en el mando. Sale en la carga y en el 3, 2, 1. */
  acciones: [LugarAccion, string][];
  /** Botones del mando que usa (public/arte/ui/mando/x-<b>.webp). */
  botones: BotonMando[];
  /** Si se juega solos o por equipos (la TV lo lee de ?modalidad=). Sin esto, cada quien para sí. */
  modalidades?: ModalidadParty[];
  /** Se elige en qué escenario se pelea (LUGARES_PARTY). */
  lugares?: boolean;
}

export type LugarAccion = "x" | "o" | "c" | "t" | "r1" | "palanca" | "libre";
export type BotonMando = "a" | "b" | "x" | "y" | "rt" | "stick" | "stick2" | "equis" | "circulo" | "cuadro" | "triangulo";
export type ModalidadParty = "solos" | "equipos" | "parejas";
export const MODALIDADES_PARTY: { id: ModalidadParty; nombre: string; texto: string }[] = [
  { id: "solos", nombre: "Individual", texto: "Cada quien para sí. Gana el último en pie." },
  { id: "equipos", nombre: "Equipos", texto: "Dos equipos. Gana el que deje a alguien en pie." },
  { id: "parejas", nombre: "Parejas", texto: "De dos en dos, hasta cuatro parejas." },
];

export type IdCategoria = "reflejos" | "punteria" | "nervios" | "pelea";
export interface CategoriaParty { id: IdCategoria; nombre: string; texto: string; color: string }

export const CATEGORIAS_PARTY: CategoriaParty[] = [
  { id: "reflejos", nombre: "Reflejos", texto: "Gana el más rápido.", color: "#e8412c" },
  { id: "punteria", nombre: "Puntería", texto: "Gana el que atina al momento exacto.", color: "#1d8fe0" },
  { id: "nervios", nombre: "Nervios", texto: "Gana el que se aguanta.", color: "#3cb043" },
  { id: "pelea", nombre: "Pelea", texto: "Gana el último en pie.", color: "#c2185b" },
];

export const MINIJUEGOS: Minijuego[] = [
  { id: "desenfunda", idBase: "mj-desenfunda", nombre: "¡Desenfunda!", descripcion: "Espera el ¡YA! y dispara cuando la mira pase por el blanco. 7 duelos.",
    mando: "Dispara", tv: "tv-desenfunda.html", categoria: "reflejos", duracion: "2 min", color: "#e8412c", emoji: "🤠",
    portada: "party/desenfunda.webp", acciones: [["libre", "Espera el ¡YA!"], ["o", "Dispara al blanco"]], botones: ["circulo"],
    tutorial: ["Quietos hasta el ¡YA! Hay avisos falsos: si disparas antes, pierdes ese duelo.", "Con el ¡YA! la mira corre de lado a lado. Toca {o} cuando pase por el blanco: solo tienes una bala.", "Centro 3 puntos, cerca 2, orilla 1, y uno más para el más rápido que atine. Son 7 duelos y el último vale doble."] },
  { id: "bala", idBase: "mj-bala", nombre: "Esquiva la bala", descripcion: "Salta cuando pase la bala. Gana el último en pie.",
    mando: "Salta", tv: "tv-bala.html", categoria: "reflejos", duracion: "1 a 3 min", color: "#f2a900", emoji: "💥",
    portada: "party/bala.webp", acciones: [["x", "Salta"]], botones: ["equis"],
    tutorial: ["La bala cruza la pista hacia ti.", "Toca {x} para saltar justo cuando pase.", "Si te pega, quedas fuera. Gana el último en pie."] },
  { id: "martillazo", idBase: "mj-martillazo", nombre: "Digno", descripcion: "Solo el digno lo levanta. Presiona el botón correcto justo a tiempo.",
    mando: "Levanta", tv: "tv-martillazo.html", categoria: "punteria", duracion: "2 min", color: "#1d8fe0", emoji: "🔨",
    portada: "party/digno.webp", acciones: [["x", ""], ["o", ""], ["c", ""], ["t", "Levanta el que salga"]], botones: ["equis", "circulo", "cuadro", "triangulo"],
    tutorial: ["Sale un botón: {x}, {o}, {c} o {t}.", "Presiona ese mismo cuando el aro llegue al borde. Si te equivocas, el martillo no sube.", "Son 3 rondas, cada vez más rápido. En la última, si sale tachado no lo toques."] },
  { id: "paracaidas", idBase: "mj-paracaidas", nombre: "Paracaídas", descripcion: "Abre el paracaídas lo más cerca del piso sin estrellarte.",
    mando: "Abre", tv: "tv-paracaidas.html", categoria: "punteria", duracion: "2 min", color: "#7b4fd6", emoji: "🪂",
    portada: "party/paracaidas.webp", acciones: [["x", "Abre el paracaídas"]], botones: ["equis"],
    tutorial: ["Vas cayendo sobre la ciudad.", "Toca {x} para abrir el paracaídas lo más cerca del piso.", "Si no abres a tiempo, te estrellas. Gana quien abra más abajo."] },
  { id: "alto", idBase: "mj-alto-total", nombre: "Centinelas", descripcion: "Corre mientras el Centinela te da la espalda y quédate quieto cuando voltee. Son tres niveles y en cada uno llega otro Centinela.",
    mando: "Corre", tv: "tv-alto-total.html", categoria: "nervios", duracion: "3 min", color: "#7b3fd1", emoji: "🤖",
    portada: "party/alto-total.webp", acciones: [["x", "Mantén para correr"]], botones: ["equis"],
    tutorial: ["Mantén {x} apretado para correr con la luz verde.", "Suelta en cuanto el Centinela voltee: si te mueves en rojo, te dispara y vuelves al inicio. Tienes 3 vidas por nivel; sin ellas quedas fuera hasta el siguiente.", "Son 3 niveles con uno, dos y tres Centinelas que se relevan. Cada nivel acaba con los tres primeros en la meta. Gana quien junte más puntos."] },
  { id: "plataforma", idBase: "mj-plataforma", nombre: "ALVacío", descripcion: "Empuja y golpea a los demás para tirarlos de la plataforma. Gana el último en pie.",
    mando: "Golpea", tv: "tv-plataforma.html", categoria: "pelea", duracion: "2 a 4 min", color: "#c2185b", emoji: "🥊",
    portada: "party/plataforma.webp", acciones: [["palanca", "Muévete"], ["x", "Salta"], ["o", "Golpea"], ["c", "Patea"], ["t", "Poder"]], botones: ["stick", "stick2", "equis", "circulo", "cuadro", "triangulo"],
    tutorial: ["Muévete con la palanca izquierda. Salta con {x}, y otra vez en el aire.", "Golpea con {o}. Agarra con la palanca derecha, arrástralo y lánzalo con {o}. Si te agarran, aprieta rápido para zafarte.", "{c} da una patada y {t} saca tu poder. Gana el último en pie, o el último equipo."], modalidades: ["solos", "equipos", "parejas"], lugares: true },
  { id: "piso", idBase: "mj-piso", nombre: "Piso falso", descripcion: "Sale un color: corre a una losa igual antes de que las demás se caigan. Gana el último en pie.",
    mando: "Corre", tv: "tv-piso.html", categoria: "reflejos", duracion: "1 min", color: "#2f7bff", emoji: "🟦",
    portada: "party/piso.webp", acciones: [["palanca", "Muévete"], ["x", "Salta"], ["o", "Empuja"]], botones: ["stick", "equis", "circulo"],
    tutorial: ["Muévete con la palanca izquierda sobre las losas de colores.", "Cuando salga un color, corre a una losa de ese color: las demás se caen.", "Salta con {x} y empuja con {o}. Cada ronda hay menos tiempo; gana el último en pie."] },
];
/** ALV Arena: modalidad oficial con su propia sección (pantallas/arena), fuera de la lista de minijuegos, la Copa y el tablero.
 * Cada quien juega en su aparato y la pantalla transmite. */
export const ARENA: Minijuego = { id: "arena", idBase: "mj-arena", nombre: "Arena", descripcion: "Salta de la nave, busca armas y usa tu poder. Cada quien en su aparato; gana quien quede en pie.",
    mando: "Dispara", tv: "arena.html", categoria: "pelea", duracion: "4 a 7 min", color: "#e8641b", emoji: "🎯",
    portada: "party/arena.webp", acciones: [["palanca", "Muévete"], ["x", "Salta"], ["c", "Abre o recarga"], ["t", "Cambia de arma"]], botones: ["stick", "stick2", "equis", "cuadro", "triangulo", "rt"],
    tutorial: ["Salta de la nave donde quieras caer y abre cofres para armarte.", "Tu personaje trae su propio disparo y su poder. Cúbrete, trepa, vuela o colúmpiate.", "La zona se cierra: quédate adentro. Gana quien quede en pie, o su equipo."], modalidades: ["solos", "equipos", "parejas"] };

/** Ambientes de la TV (escena-mj.js los lee de ?ambiente=). */
export type IdAmbiente = "amanecer" | "dia" | "atardecer" | "noche" | "azar";
export const AMBIENTES_PARTY: { id: IdAmbiente; nombre: string; texto: string; color: string; arte: string }[] = [
  { id: "azar", nombre: "Al azar", texto: "La hora cambia en cada partida.", color: "#a988d8", arte: "azotea-pedestal-dia-1100.webp" },
  { id: "amanecer", nombre: "Amanecer", texto: "Luz suave al salir el sol.", color: "#e7a5a0", arte: "azotea-pedestal-atardecer-1100.webp" },
  { id: "noche", nombre: "De noche", texto: "Luces de la ciudad y cielo oscuro.", color: "#141a3a", arte: "azotea-pedestal-noche-1100.webp" },
  { id: "atardecer", nombre: "Atardecer", texto: "Cielo naranja y luz cálida.", color: "#d9693a", arte: "azotea-pedestal-atardecer-1100.webp" },
  { id: "dia", nombre: "De día", texto: "Cielo azul y sol de mediodía.", color: "#5fb2ec", arte: "azotea-pedestal-dia-1100.webp" },
];

export type IdClima = "despejado" | "nubes" | "lluvia" | "tormenta" | "nieve" | "niebla" | "azar" | "seco";
export const CLIMAS_PARTY: { id: IdClima; nombre: string; texto: string; color: string }[] = [
  { id: "azar", nombre: "Al azar", texto: "El clima cambia en cada partida.", color: "#a988d8" },
  { id: "despejado", nombre: "Despejado", texto: "Cielo claro.", color: "#f2c84b" },
  { id: "nubes", nombre: "Nubes", texto: "Cielo nublado.", color: "#8b9baa" },
  { id: "lluvia", nombre: "Lluvia", texto: "Lluvia sobre la pista.", color: "#4388c9" },
  { id: "tormenta", nombre: "Tormenta", texto: "Lluvia y relámpagos suaves.", color: "#5964a6" },
  { id: "nieve", nombre: "Nieve", texto: "Caen copos sobre la pista.", color: "#b9dce8" },
  { id: "niebla", nombre: "Niebla", texto: "La pista se cubre de niebla.", color: "#a8b2b4" },
  { id: "seco", nombre: "Seco", texto: "Clima despejado (opción anterior).", color: "#f2c84b" },
];

export const MAX_JUGADORES_PARTY = 14;

export const miniDe = (id: string) => (id === ARENA.id ? ARENA : MINIJUEGOS.find(m => m.id === id));

/** Jugar solo: lo que se eligió en #/solo. Los rivales los pone el juego. */
export type FormatoParty = "normal" | "mejor3" | "torneo";
export interface ConfigSolo { juego: IdMini; ambiente: IdAmbiente; clima?: IdClima; nivel: NivelRival; cpu?: number; formato?: FormatoParty; copa?: IdMini[]; /** Torneo en un solo celular: al terminar se vuelve a la sala. */ tablero?: DesdeTablero; modalidad?: ModalidadParty; lugar?: IdLugar; /** Arena: en qué mapa se juega y con qué reglas. */ mapa?: MapaId; reglas?: ReglasArena }

/** Copa ALV: varios minijuegos seguidos (reglas en copa.ts). La lista empieza con el juego que se abre primero. */
export function copaValida(l: unknown, juego: unknown): l is IdMini[] {
  return Array.isArray(l) && l.length >= 3 && l.length <= MINIJUEGOS.length && l[0] === juego && new Set(l).size === l.length && l.every(id => MINIJUEGOS.some(m => m.id === id));
}
/** Dentro de la Copa todos los juegos son individuales. */
const paramsCopa = (l: IdMini[] | undefined, juego: IdMini): Record<string, string> => (copaValida(l, juego) ? { copa: l.join(","), paso: "0", modalidad: "solos" } : {});
/** Todos los aparatos de la sala deben abrir el mismo mapa: el puerto es el de siempre y no se escribe. */
const paramsMapa = (c: { mapa?: MapaId }): Record<string, string> => (mapaValido(c.mapa) && c.mapa !== "puerto" ? { mapa: c.mapa } : {});
/** Arena: cuántos entran en total y de cuántos es cada equipo. Si no alcanza para dos equipos, completa el CPU. */
function paramsArena(c: { modalidad?: ModalidadParty; nivel?: NivelRival; mapa?: MapaId; reglas?: ReglasArena }, total: number): Record<string, string> {
  const equipo = c.modalidad === "parejas" ? 2 : c.modalidad === "equipos" ? Math.max(2, Math.min(4, Math.ceil(total / 2))) : 1;
  return { alv: "1", gente: String(Math.min(MAX_JUGADORES_PARTY, Math.max(total, equipo * 2))), equipo: String(equipo), nivel: c.nivel ?? "normal", ...paramsMapa(c), ...(c.reglas ? { reglas: escribeReglas(c.reglas) } : {}) };
}
/** Dirección del minijuego en este aparato contra rivales del juego; `solo` conserva el flujo local y `bots` define cuántos entran. */
export function urlSolo(c: ConfigSolo, base: string, nombre?: string, personaje?: string | null): string {
  const u = new URL(miniDe(c.juego)!.tv, new URL("tools/personajes/minijuegos/", base));
  if (c.juego === "arena") {
    u.search = new URLSearchParams({ ...paramsArena(c, 1 + (c.cpu ?? 3)), solo: "1", ...(nombre ? { nombre: nombre.slice(0, 14) } : {}), ...(personaje && /^[a-z0-9-]{1,40}$/.test(personaje) ? { personaje } : {}) }).toString();
    return u.href;
  }
  const formato = c.formato ?? (c.copa ? "torneo" : "normal");
  const torneo = formato === "torneo" ? paramsCopa(c.copa, c.juego) : {};
  u.search = new URLSearchParams({ solo: c.nivel, bots: String(Number.isInteger(c.cpu) && c.cpu! >= 1 && c.cpu! < MAX_JUGADORES_PARTY ? c.cpu : 3), nivel: c.nivel, ambiente: c.ambiente, ...(c.clima ? { clima: c.clima } : {}), ...(formato === "mejor3" ? { gana: "2" } : {}), modo: "party", ...(c.modalidad && c.modalidad !== "solos" && miniDe(c.juego)!.modalidades?.includes(c.modalidad) ? { modalidad: c.modalidad } : {}), ...paramsLugar(c), ...torneo, ...paramsTablero(c.tablero), ...(nombre ? { nombre: nombre.slice(0, 16) } : {}),
    ...(personaje && /^[a-z0-9-]{1,40}$/.test(personaje) ? { personaje } : {}) }).toString();
  return u.href;
}

/** Portada propia de la Copa ALV. */
export const PORTADA_COPA = "party/copa.webp";

export interface ConfigParty { juego: IdMini; ambiente: IdAmbiente; clima?: IdClima; modalidad?: ModalidadParty; lugar?: IdLugar; /** Arena: en qué mapa se juega y con qué reglas. */ mapa?: MapaId; reglas?: ReglasArena; formato?: FormatoParty; cpu?: number; nivel?: NivelRival; tablero?: DesdeTablero; /** Copa ALV: todos sus juegos, en orden. */ copa?: IdMini[] }

/** ALV Tablero: el minijuego cierra una ronda; al terminar, la TV y los mandos vuelven a esta sala de ALV (#/tv o #/sala). */
export interface DesdeTablero { partida: string; ronda: number; codigo: string }
const ok = (t: unknown): t is DesdeTablero => {
  const x = t as Record<string, unknown> | null;
  return !!x && typeof x.partida === "string" && /^[A-Za-z0-9-]{1,80}$/.test(x.partida) && typeof x.ronda === "number" && Number.isInteger(x.ronda)
    && x.ronda >= 1 && x.ronda <= 99 && typeof x.codigo === "string" && /^[A-Z0-9]{6}$/.test(x.codigo);
};
const paramsTablero = (t?: DesdeTablero): Record<string, string> => (ok(t) ? { tablero: t.partida, ronda: String(t.ronda), codigo: t.codigo } : {});

/** Revisa una configuración. Devuelve la razón por la que no se puede empezar, o null. */
export function motivoParty(c: Partial<ConfigParty>): string | null {
  const m = c.juego ? miniDe(c.juego) : undefined;
  if (!m) return "Elige un minijuego";
  if ((c.formato === "torneo" || c.copa) && !copaValida(c.copa, c.juego)) return "Elige los juegos de la Copa";
  if (c.formato !== undefined && !["normal", "mejor3", "torneo"].includes(c.formato)) return "Elige el formato";
  if (!c.copa && (m.modalidades?.length ?? 0) > 1 && !m.modalidades!.includes(c.modalidad!)) return "Elige individual o equipos";
  if (!AMBIENTES_PARTY.some(a => a.id === c.ambiente)) return "Elige el escenario";
  if (c.clima !== undefined && !CLIMAS_PARTY.some(a => a.id === c.clima)) return "Elige el clima";
  if (c.cpu !== undefined && (!Number.isInteger(c.cpu) || c.cpu < 0 || c.cpu > MAX_JUGADORES_PARTY)) return "Elige los rivales del CPU";
  if (c.nivel !== undefined && !["facil", "normal", "dificil"].includes(c.nivel)) return "Elige la dificultad";
  return null;
}

/** Código de sala de la TV: 4 letras sin I ni O (las mismas que salaNueva del canal). */
export function salaParty(azar = Math.random): string {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => L[Math.floor(azar() * L.length)]).join("");
}

/**
 * Direcciones del juego: la TV (tv-*.html) y el mando (control.html), en la misma sala.
 * `base` es la raíz de la app (import.meta.env.BASE_URL resuelto contra la página).
 */
export function urlsParty(c: ConfigParty & { jugadores?: number }, sala: string, base: string, nombre?: string, personaje?: string | null,
  /** Este aparato muestra el juego y también es el mando de quien lo tiene (sin Pantalla en el lobby). */ tactil = false, /** Este celular es el del anfitrión: manda en el juego aunque no entre primero. */ anfitrion = false): { tv: string; mando: string } {
  const m = miniDe(c.juego)!;
  const dir = new URL("tools/personajes/minijuegos/", base);
  const tv = new URL(m.tv, dir);
  if (c.juego === "arena") {
    // Aquí el celular no es un mando: es el juego completo. `tv` lleva las reglas; sin `tactil` solo transmite.
    const mando = new URL(m.tv, dir), humanos = c.jugadores ?? 1, yo = { ...(nombre ? { nombre: nombre.slice(0, 14) } : {}), ...(personaje && /^[a-z0-9-]{1,40}$/.test(personaje) ? { personaje } : {}) };
    tv.search = new URLSearchParams({ sala, crear: "si", ...paramsArena(c, humanos + (c.cpu ?? 0)), jugadores: String(humanos), ...(tactil ? yo : { transmite: "1" }) }).toString();
    mando.search = new URLSearchParams({ sala, alv: "1", ...paramsMapa(c), ...(c.reglas ? { reglas: escribeReglas(c.reglas) } : {}), ...yo, ...(anfitrion ? { manda: "1" } : {}) }).toString();
    return { tv: tv.href, mando: mando.href };
  }
  const formato = c.formato ?? (c.copa ? "torneo" : "normal");
  tv.search = new URLSearchParams({ sala, ambiente: c.ambiente, ...(c.clima ? { clima: c.clima } : {}), ...(formato === "mejor3" ? { gana: "2" } : {}), ...(Number.isInteger(c.cpu) && c.cpu! >= 0 && c.cpu! <= MAX_JUGADORES_PARTY ? { bots: String(c.cpu), ...(c.nivel ? { nivel: c.nivel } : {}) } : {}), ...paramsTablero(c.tablero), ...(c.modalidad && m.modalidades?.includes(c.modalidad) ? { modalidad: c.modalidad } : {}), ...paramsLugar(c), ...(formato === "torneo" ? paramsCopa(c.copa, c.juego) : {}), modo: "party",
    // Cuántos mandos espera: al entrar todos (y cargar), la TV empieza sola.
    ...(c.jugadores && c.jugadores >= 1 && c.jugadores <= MAX_JUGADORES_PARTY ? { jugadores: String(c.jugadores) } : {}),
    ...(tactil ? { tactil: "1", ...(nombre ? { nombre: nombre.slice(0, 16) } : {}), ...(personaje && /^[a-z0-9-]{1,40}$/.test(personaje) ? { personaje } : {}) } : {}) }).toString();
  const mando = new URL("control.html", dir);
  // El mando entra solo con el personaje que el jugador ya tiene en ALV (sin elegir otra vez).
  mando.search = new URLSearchParams({ sala, ...paramsTablero(c.tablero), ...(nombre ? { nombre: nombre.slice(0, 16) } : {}),
    ...(personaje && /^[a-z0-9-]{1,40}$/.test(personaje) ? { personaje } : {}), ...(anfitrion ? { manda: "1" } : {}), entrar: "1" }).toString();
  return { tv: tv.href, mando: mando.href };
}

/** Arena: a qué sala regresa este aparato al salir del juego. */
export function conVuelta(url: string, codigo: string | undefined): string {
  if (!codigo || !/^[A-Z0-9]{4,8}$/.test(codigo)) return url;
  const u = new URL(url); u.searchParams.set("volver", codigo); return u.href;
}

/** Aviso que manda el anfitrión al comenzar: lo oyen la Pantalla y los celulares del lobby. */
export interface AvisoParty extends ConfigParty { sala: string; /** Mandos que se esperan (la TV empieza sola al juntarlos). */ jugadores?: number }

/** Valida un aviso que llega por la difusión (no se confía en nada de lo que llega). null si no sirve. */
export function leerAvisoParty(d: unknown): AvisoParty | null {
  if (!d || typeof d !== "object") return null;
  const x = d as Record<string, unknown>;
  if (typeof x.sala !== "string" || !/^[A-HJ-NP-Z]{4}$/.test(x.sala)) return null;
  const c: Partial<ConfigParty> = {
    juego: typeof x.juego === "string" ? (x.juego as IdMini) : undefined,
    ambiente: typeof x.ambiente === "string" ? (x.ambiente as IdAmbiente) : undefined,
    ...(x.clima !== undefined ? { clima: x.clima as IdClima } : {}),
    ...(x.formato !== undefined ? { formato: x.formato as FormatoParty } : {}),
    ...(x.cpu !== undefined ? { cpu: x.cpu as number } : {}),
    ...(x.nivel !== undefined ? { nivel: x.nivel as NivelRival } : {}),
    ...(x.modalidad === "solos" || x.modalidad === "equipos" || x.modalidad === "parejas" ? { modalidad: x.modalidad } : {}),
    ...(lugarDe(x.lugar) ? { lugar: lugarDe(x.lugar)! } : {}),
    ...(mapaValido(x.mapa) ? { mapa: x.mapa } : {}),
    ...(x.reglas && typeof x.reglas === "object" ? { reglas: leerReglas(escribeReglas(x.reglas as ReglasArena)) } : {}),
    ...(x.copa !== undefined ? { copa: x.copa as IdMini[] } : {}),
  };
  if (motivoParty(c)) return null;
  const jugadores = typeof x.jugadores === "number" && Number.isInteger(x.jugadores) && x.jugadores >= 1 && x.jugadores <= MAX_JUGADORES_PARTY ? x.jugadores : undefined;
  return { ...(c as ConfigParty), sala: x.sala, ...(jugadores ? { jugadores } : {}), ...(ok(x.tablero) ? { tablero: { partida: x.tablero.partida, ronda: x.tablero.ronda, codigo: x.tablero.codigo } } : {}) };
}
