// Selector por niveles (Elías, 31 dic 2026): sagas → personajes → versiones → personalizar. Datos y reglas puras, sin pantalla:
// quién va en cada fila, qué trajes tiene cada variante, en qué lugar se para cada quien y qué logo le toca. No cambia ids ni cartas.
import { cartaV2 } from "../../content/cartasV2";
import { FICHAS_PERSONAJES, type FichaPersonaje } from "../../content/fichasPersonajes";
import { ponerPieza, type Piezas } from "../constructorDatos";
import { ASPECTO_SAGA, nombreSaga, type Tarjeta } from "../galeriaDatos";
import { filtrarMazo, sinSegmentos, type FiltroMazo } from "../mazoDatos";
import { COLOR2_SAGA, LOGO_SUBSAGA, subsagaDe, type Subsaga } from "../subsagas";
import type { FiguraV3, Id } from "../tipos";
import type { Principal } from "../variantes";

/** Lo que se puede tener puesto: una figura del catálogo, o la misma con el casco quitado o la careta arriba. */
export interface Forma { /** id de la figura, con «~sin» o «~careta» si es la misma figura cambiada. */ clave: string; id: Id; t: Tarjeta; p: Persona; /** Cómo se llama entre las suyas. */ rot: string; cambio: "" | "sin" | "careta" }
export interface Persona { id: Id; nombre: string; saga: Id; sub: Subsaga | null; principal: Principal; formas: Forma[] }
export interface Columna { nombre: string; trajes: { f: Forma; nombre: string }[] }
export interface Grupo { clave: string; lista: Persona[]; /** Dónde te quedaste. */ i: number }

// ---------- Trajes de una variante ----------
/** Figuras que son la misma variante: con máscara, sin ella, su otra identidad. */
export const JUNTOS: readonly (readonly Id[])[] = [["spider-man", "peter-parker"], ["batman", "bruce-wayne"], ["batman-pattinson", "bruce-pattinson"], ["star-lord-pelicula-casco", "star-lord-pelicula-abierto", "star-lord-pelicula"],
  ["mysterio-pelicula-casco", "mysterio-pelicula"], ["rescue", "pepper-potts"], ["spider-gwen", "gwen-stacy"], ["hulk", "bruce-banner"], ["wolverine", "wolverine-mascara"], ["ciclope", "ciclope-chamarra", "ciclope-ojos-rojos"],
  ["ciclope-doomsday", "ciclope-doomsday-chaqueta", "ciclope-doomsday-ojos"], ["spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara"],
  ["spider-man-holland", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado-mascara", "spider-man-holland-golpeado-lentes", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-holland-golpeado"],
  ["spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje"],
  ["doctor-doom-doomsday", "doctor-doom-doomsday-blanco", "doctor-doom-doomsday-sin-capucha", "doctor-doom-doomsday-sin-mascara"],
  ["groot-adolescente", "groot-adolescente-sonriente", "groot-adolescente-seis-brazos", "groot-adolescente-gancho"],
  ["gambito-pelicula", "gambito-pelicula-cargado"],
  ["wolverine-pelicula", "wolverine-pelicula-sin-mascara", "wolverine-pelicula-limpio", "wolverine-pelicula-limpio-sin-mascara"]];
const TRAJE: Readonly<Record<Id, string>> = { "groot-adolescente": "Serio", "groot-adolescente-sonriente": "Sonriente", "groot-adolescente-seis-brazos": "Seis brazos", "groot-adolescente-gancho": "Con gancho", "gambito-pelicula": "Bastón", "gambito-pelicula-cargado": "Cargado", "wolverine-pelicula": "Rasgado", "wolverine-pelicula-sin-mascara": "Rasgado, Logan", "wolverine-pelicula-limpio": "Limpio", "wolverine-pelicula-limpio-sin-mascara": "Limpio, Logan", "doctor-doom-doomsday": "Con máscara", "doctor-doom-doomsday-blanco": "Blanco", "doctor-doom-doomsday-sin-capucha": "Sin capucha", "doctor-doom-doomsday-sin-mascara": "Victor von Doom", "spider-man": "Con máscara", "peter-parker": "Peter Parker", batman: "Con máscara", "bruce-wayne": "Bruce Wayne", "batman-pattinson": "Con máscara", "bruce-pattinson": "Bruce Wayne",
  "star-lord-pelicula-casco": "Con casco", "star-lord-pelicula-abierto": "Casco abierto", "star-lord-pelicula": "Peter Quill", "mysterio-pelicula-casco": "Con casco", "mysterio-pelicula": "Quentin Beck",
  rescue: "Con casco", "pepper-potts": "Pepper Potts", "spider-gwen": "Con máscara", "gwen-stacy": "Gwen Stacy", "bruce-banner": "Bruce Banner",
  "spider-man-maguire": "Con máscara", "spider-man-maguire-rota": "Máscara rota", "spider-man-maguire-sin-mascara": "Peter Parker",
  "spider-man-holland": "Brand New Day", "spider-man-holland-rojo-azul-rostro": "Brand New Day sin máscara", "spider-man-holland-clasico": "Homecoming", "spider-man-holland-clasico-rostro": "Homecoming sin máscara", "spider-man-holland-golpeado-mascara": "Far From Home", "spider-man-holland-golpeado-lentes": "Far From Home sin máscara", "spider-man-holland-arana": "No Way Home", "spider-man-holland-arana-rostro": "No Way Home sin máscara", "spider-man-holland-rojo-negro": "Rojo y negro", "spider-man-holland-rojo-negro-lentes": "Rojo y negro, lentes", "spider-man-holland-golpeado": "Golpeado", "spider-man-cientifico": "Científico", "spider-man-cientifico-mascara": "Con máscara", "spider-man-cientifico-traje": "Sin máscara ni barba" };
const VARIANTE: Readonly<Record<Id, string>> = { groot: "Cómic", "groot-adolescente": "Adolescente", gambito: "Cómic", "gambito-pelicula": "Película", wolverine: "Cómic", "wolverine-pelicula": "Película", "spider-man": "Clásico", batman: "Cómic", "star-lord-pelicula-casco": "Película", "mysterio-pelicula-casco": "Película", ciclope: "X-Men 97", "ciclope-doomsday": "Doomsday", "doctor-doom": "Cómic", "doctor-doom-doomsday": "Doomsday", "spider-man-maguire": "Tobey Maguire", "spider-man-holland": "Tom Holland", "spider-man-cientifico": "Andrew Garfield" };
/** Casco o máscara que se quita sin dejar a la figura pelona (revisado a la vista en la maqueta). `cabeza`: de quién toma cara y pelo. */
const CASCO: Readonly<Record<Id, { con: string; sin: string; cabeza?: Id }>> = {
  "iron-man-mk1": { con: "Con casco", sin: "Sin casco", cabeza: "tony-stark" }, "iron-man-mk6": { con: "Con casco", sin: "Sin casco", cabeza: "tony-stark" }, "iron-man-mk7": { con: "Con casco", sin: "Sin casco", cabeza: "tony-stark" },
  "iron-man-mk42": { con: "Con casco", sin: "Sin casco", cabeza: "tony-stark" }, "war-machine": { con: "Con casco", sin: "Sin casco" }, "iron-patriot": { con: "Con casco", sin: "Sin casco" },
  "jango-fett": { con: "Con casco", sin: "Sin casco" }, "black-panther": { con: "Con máscara", sin: "Sin máscara" } };
const CARETA: ReadonlySet<Id> = new Set(["iron-man"]);

/** Todos los personajes, en el orden del álbum. */
export function personas(todos: readonly Principal[]): Persona[] {
  return todos.map(principal => {
    const p: Persona = { id: principal.id, nombre: principal.nombre, saga: principal.cara.saga, sub: subsagaDe(principal.cara.id, principal.cara.saga), principal, formas: [] };
    const varias = principal.variantes.length > 1;
    p.formas = principal.variantes.flatMap(v => v.trajes.map(({ t, texto }): Forma => ({ clave: t.id, id: t.id, t, p, cambio: "", rot: varias && v.trajes.length < 2 ? v.corto : texto.replace(/^[A-C] · /, "") })));
    return p;
  });
}
/** Las variantes de un personaje y, dentro de cada una, sus trajes. Ninguna figura se pierde ni se repite. */
export function columnasDe(p: Persona): Columna[] {
  const vistas = new Set<Id>(), fuera: Columna[] = [];
  for (const forma of p.formas) {
    if (vistas.has(forma.id)) continue;
    const juntas = JUNTOS.find(j => j.includes(forma.id) && j.every(id => p.formas.some(x => x.id === id)));
    const g = juntas ? juntas.map(id => p.formas.find(x => x.id === id)!) : [forma], primera = g[0]!;
    g.forEach(x => vistas.add(x.id));
    const trajes = g.flatMap((f): Columna["trajes"] => {
      const c = CASCO[f.id];
      if (c && g.length === 1) return [{ f, nombre: c.con }, { f: { ...f, clave: f.id + "~sin", cambio: "sin" }, nombre: c.cabeza ? "Tony Stark" : c.sin }];
      if (CARETA.has(f.id) && g.length === 1) return [{ f, nombre: "Con careta" }, { f: { ...f, clave: f.id + "~careta", cambio: "careta" }, nombre: "Tony Stark" }];
      return [{ f, nombre: TRAJE[f.id] ?? f.rot }];
    });
    fuera.push({ nombre: VARIANTE[primera.id] ?? primera.rot, trajes });
  }
  return fuera;
}

const enBase = (inicial: FiguraV3, id: Id, familia: Id): FiguraV3 => ({ ...inicial, familia, origen: { tipo: "catalogo", personaje: id, version: "base", revision: 1 }, piezas: {} });
/** La misma figura con el casco quitado, con piezas de verdad: así se guarda y se ve igual en toda la app. null si faltan piezas. */
export function quitarCasco(f: FiguraV3, id: Id, piezas: Piezas): FiguraV3 | null {
  const c = CASCO[id], sin = piezas.get("sin-sombrero"); if (!c || !sin) return null;
  let r = ponerPieza(f, sin, piezas);
  if (c.cabeza) for (const parte of ["cara", "cabello"]) { const pz = piezas.get(`${c.cabeza}--${parte}`); if (!pz) return null; r = ponerPieza(r, pz, piezas); }
  return r;
}
/** ¿La figura guardada es esa con el casco quitado? */
export const vaSinCasco = (f: FiguraV3): boolean => f.origen.tipo === "catalogo" && f.origen.personaje in CASCO && f.piezas.sombrero?.id === "sin-sombrero";
/** Lo que se guarda al elegir una forma. La figura propia conserva las piezas que ya tenía. */
export function figuraDe(x: Pick<Forma, "id" | "cambio">, familia: Id, inicial: FiguraV3, piezas: Piezas): FiguraV3 {
  const mia = inicial.origen.tipo === "catalogo" && inicial.origen.personaje === x.id;
  if (mia && (x.cambio === "sin") === vaSinCasco(inicial)) return inicial;
  const f = mia && !vaSinCasco(inicial) ? inicial : enBase(inicial, x.id, familia);
  return x.cambio === "sin" ? quitarCasco(f, x.id, piezas) ?? f : f;
}

// ---------- Filas ----------
export const claveDe = (p: Persona) => p.saga + "/" + (p.sub?.id ?? "");
/** Una fila por subsección. `una`: favoritos, recientes y búsqueda van juntos. */
export function filasDe(l: readonly Persona[], una = false): Grupo[] {
  if (una) return l.length ? [{ clave: "todos", lista: [...l], i: 0 }] : [];
  const g = new Map<string, Grupo>();
  for (const p of l) { const k = claveDe(p); let x = g.get(k); if (!x) g.set(k, x = { clave: k, lista: [], i: 0 }); x.lista.push(p); }
  return [...g.values()];
}

// ---------- Búsqueda ----------
export const plano = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const inicialDe = (p: Persona) => { const c = plano(p.nombre)[0]?.toUpperCase() ?? "#"; return /[A-Z]/.test(c) ? c : "#"; };
/** Nombre, número, característica o nombre real. Primero los que empiezan con lo escrito; luego, por letra. */
export function buscar(todos: readonly Persona[], f: FiltroMazo): Persona[] {
  const q = plano(f.texto), palabras = q.split(" ").filter(Boolean), base = { ...f, texto: "" };
  const hallados = new Set(filtrarMazo(todos.map(p => p.principal), f)), sinTexto = palabras.length ? new Set(filtrarMazo(todos.map(p => p.principal), base)) : hallados;
  const real = (p: Persona) => palabras.length > 0 && sinTexto.has(p.principal) && p.formas.some(x => { const r = plano(cartaV2(x.id)?.real ?? ""); return !!r && palabras.every(w => r.includes(w)); });
  const empieza = (p: Persona) => +(!!palabras[0] && plano(p.nombre).startsWith(palabras[0]));
  return todos.filter(p => hallados.has(p.principal) || real(p)).sort((a, b) => empieza(b) - empieza(a) || plano(a.nombre).localeCompare(plano(b.nombre)));
}
export const SIN_FILTRO: FiltroMazo = sinSegmentos(null);

// ---------- Lugares ----------
const LUGAR_P: Readonly<Record<Id, string>> = { "iron-man": "tony", rescue: "tony", "war-machine": "tony", "doctor-strange": "santuario", thor: "asgard" };
export const LUGAR_S: Readonly<Record<string, string>> = { "marvel/avengers": "avengers", "marvel/x-men": "x-men", "marvel/guardianes": "guardianes", "marvel/cuatro-fantasticos": "cuatro-fantasticos", "marvel/mundo-aracnido": "aracnido", "marvel/villanos-marvel": "villanos", "marvel/otros": "callejon",
  "dc/liga-justicia": "liga", "dc/gotham": "baticueva", "dc/villanos-dc": "feria", "dc/otros": "titanes", "star-wars/jedi": "jedi", "star-wars/sith": "sith", "star-wars/droides": "taller-desierto", "star-wars/cazarrecompensas": "cantina", "star-wars/rebeldes": "hangar", "harry-potter/gryffindor": "gryffindor", "harry-potter/slytherin": "slytherin" };
const DE_SAGA = ["chicas-superpoderosas", "disney", "futbol", "hora-de-aventura", "looney-tunes", "muppets", "otros", "simpsons"];
/** Los que traen pedestal. Las portadas de saga no. */
export const CON_PEDESTAL: ReadonlySet<string> = new Set([...Object.values(LUGAR_P), ...Object.values(LUGAR_S), ...DE_SAGA.map(s => "p-" + s)]);
/** Sagas con imagen propia; una saga nueva usa la de «Otros». */
export const CON_PORTADA: ReadonlySet<string> = new Set([...DE_SAGA, "marvel", "dc", "star-wars", "harry-potter"]);
export const portadaSaga = (s: string) => (CON_PORTADA.has(s) ? s : "otros");
/** Medidas de cada imagen y dónde está su pedestal (centro y ancho, en fracción). */
export const medidas = (id: string) => (CON_PEDESTAL.has(id) ? { iw: 1344, ih: 756, cx: .5, cy: .747, w: .4 } : { iw: 1248, ih: 832, cx: 0, cy: 0, w: 0 });
export const lugarDe = (p: Persona): string => LUGAR_P[p.id] ?? LUGAR_S[claveDe(p)] ?? (DE_SAGA.includes(p.saga) ? "p-" + p.saga : portadaSaga(p.saga));
/** Por qué pisos baja el elevador hasta el lugar del personaje: la saga, hasta dos subsecciones antes y la suya. */
export function pisosHasta(p: Persona, deSaga: readonly Persona[], desde: string): string[] {
  const subs = [...new Set(deSaga.map(claveDe))].flatMap(k => LUGAR_S[k] ?? []), i = subs.indexOf(LUGAR_S[claveDe(p)] ?? "");
  return [...new Set([portadaSaga(p.saga), ...(i < 0 ? [] : subs.slice(Math.max(0, i - 2), i + 1)), lugarDe(p)])].filter(x => x !== desde);
}

// ---------- Colores ----------
const ACENTO: Readonly<Record<string, string>> = { dc: "#3f7de0", "star-wars": "#ffd23f", "harry-potter": "#d9a514", futbol: "#38d07a" };
export const colorSaga = (s: string) => ACENTO[s] ?? ASPECTO_SAGA[s]?.color ?? "#6a49b8";
export const colorDe = (p: Persona) => (p.sub && p.sub.id !== "otros" ? p.sub.color : colorSaga(p.saga));
export const color2De = (p: Persona) => p.sub?.color2 ?? COLOR2_SAGA[p.saga] ?? colorSaga(p.saga);

// ---------- Datos de la carta ----------
const HERMANA: Readonly<Record<Id, Id>> = { "groot-adolescente-sonriente": "groot-adolescente", "groot-adolescente-seis-brazos": "groot-adolescente", "groot-adolescente-gancho": "groot-adolescente", "gambito-pelicula-cargado": "gambito-pelicula", "wolverine-pelicula-sin-mascara": "wolverine-pelicula", "wolverine-pelicula-limpio": "wolverine-pelicula", "wolverine-pelicula-limpio-sin-mascara": "wolverine-pelicula", "doctor-doom-doomsday-blanco": "doctor-doom-doomsday", "doctor-doom-doomsday-sin-capucha": "doctor-doom-doomsday", "doctor-doom-doomsday-sin-mascara": "doctor-doom-doomsday", "star-lord-pelicula-casco": "star-lord-pelicula", "star-lord-pelicula-abierto": "star-lord-pelicula",
  "ciclope-doomsday-chaqueta": "ciclope-doomsday", "ciclope-doomsday-ojos": "ciclope-doomsday", "spider-man-maguire-rota": "spider-man-maguire", "spider-man-maguire-sin-mascara": "spider-man-maguire",
  "spider-man-holland-rojo-azul-rostro": "spider-man-holland", "spider-man-holland-clasico": "spider-man-holland", "spider-man-holland-clasico-rostro": "spider-man-holland", "spider-man-holland-golpeado-mascara": "spider-man-holland", "spider-man-holland-golpeado-lentes": "spider-man-holland", "spider-man-holland-arana": "spider-man-holland", "spider-man-holland-arana-rostro": "spider-man-holland", "spider-man-holland-rojo-negro": "spider-man-holland", "spider-man-holland-rojo-negro-lentes": "spider-man-holland", "spider-man-holland-golpeado": "spider-man-holland", "spider-man-cientifico-mascara": "spider-man-cientifico", "spider-man-cientifico-traje": "spider-man-cientifico" };
export const fichaDe = (id: Id): FichaPersonaje | undefined => FICHAS_PERSONAJES[id] ?? FICHAS_PERSONAJES[HERMANA[id] ?? ""];
/** ¿La figura es de cómic o de pantalla? Lo dice su primera aparición; estas la corrigen. */
const MEDIO: Readonly<Record<Id, "comic" | "pantalla">> = { "tony-stark": "pantalla", "iron-man": "pantalla", "steve-rogers": "pantalla", "duende-verde-ultimate": "comic" };
export const medioDe = (id: Id): "comic" | "pantalla" => MEDIO[id] ?? (/#\s?\d/.test(fichaDe(id)?.primera ?? "") ? "comic" : "pantalla");
/** Logos de las películas: con una figura de cómic va el de la editorial. */
const DE_CINE: ReadonlySet<string> = new Set(["avengers", "guardianes", "cuatro-fantasticos", "liga-justicia"]);
/** Sagas con logo propio en arte/tienda/sagas; las demás llevan el de LEGO. */
const CON_LOGO: ReadonlySet<string> = new Set(["marvel", "dc", "star-wars", "harry-potter", "disney", "looney-tunes", "simpsons", "muppets", "futbol", "hora-de-aventura", "chicas-superpoderosas"]);
const deTienda = (l: string) => `tienda/sagas/${l}.webp`, comics = (saga: string) => `lugares/${saga}-comics.webp`;
export const logoSaga = (s: string) => deTienda(CON_LOGO.has(s) ? s : "lego");
export const logoSub = (s: Subsaga | null) => { const l = s && LOGO_SUBSAGA[s.id]; return l ? deTienda(l) : null; };
const editorial = (t: Tarjeta) => (t.saga === "marvel" || t.saga === "dc") && medioDe(t.id) === "comic";
export function logoDe(t: Tarjeta): string {
  const l = LOGO_SUBSAGA[subsagaDe(t.id, t.saga)?.id ?? ""];
  if (editorial(t) && (!l || DE_CINE.has(l))) return comics(t.saga);
  return l ? deTienda(l) : logoSaga(t.saga);
}
export const logoDebut = (t: Tarjeta) => (editorial(t) ? comics(t.saga) : logoSaga(t.saga));
const lista = (s: string): ReadonlySet<Id> => new Set(s.split(" "));
const ANTIHEROES = lista("anakin-skywalker bruja-escarlata deadpool fenix gambito gambito-pelicula gambito-pelicula-cargado ghost-rider han-solo harley-quinn hulk-rojo jack-sparrow mandaloriano moon-knight punisher soldado-del-invierno venom venom-grande wolverine wolverine-mascara wolverine-pelicula wolverine-pelicula-sin-mascara wolverine-pelicula-limpio wolverine-pelicula-limpio-sin-mascara");
const NEUTRALES = lista("animal bart-simpson bugs-bunny cristiano-ronaldo cristiano-ronaldo-madrid-2018 cristiano-ronaldo-united-2008 daisy fozzie gwen-stacy homero-simpson krusty kylian-mbappe lionel-messi marge-simpson miss-piggy ned-flanders pato-donald pato-lucas pedro-picapiedra piolin sheldon-cooper silvestre stan-lee taz vinicius-junior");
const APARTE: Readonly<Record<Id, string>> = { "pepper-potts": "Héroe", "silver-surfer": "Héroe", "omni-man": "Villano" };
export const papelDe = (t: Tarjeta) => (ANTIHEROES.has(t.id) ? "Antihéroe" : NEUTRALES.has(t.id) ? "Neutral" : APARTE[t.id] ?? (t.bando === "heroe" ? "Héroe" : t.bando === "villano" ? "Villano" : "Neutral"));
export { nombreSaga };
