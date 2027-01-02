// Transformaciones de personaje (Elías, 27 nov 2026): Bruce Banner ↔ Hulk, Tony Stark → Iron Man → casco arriba → Tony,
// Peter Parker ↔ Spider-Man. Cada personaje con pareja tiene un ciclo de formas; «Transformar» avanza un paso y la forma se
// queda hasta volver a tocar (decisión de Elías). Solo cambia lo que se dibuja: la figura guardada del jugador no cambia.
// Paso 0 es la figura del jugador tal cual (con sus piezas); los demás pasos son la forma del catálogo, con sus momentos y
// extensiones (apodo, movimientos propios). Todo es dato: agregar un ciclo no cambia el motor.
import { ponerPieza, type Piezas } from "./constructorDatos";
import { deCatalogo } from "./figura";
import type { Catalogo } from "./plano";
import type { FiguraV3, Id, Parte } from "./tipos";

export interface Forma {
  /** Personaje del catálogo de esta forma. */
  p: Id;
  /** Cabeza de otro personaje sobre esta forma, sin casco. */
  cabezaDe?: Id;
  /** Careta levantada (Elías, 27 nov: Iron Man no se quita el casco, solo sube la careta). Misma figura; la escena gira
   *  esas mallas hacia arriba sobre la bisagra. */
  careta?: Careta;
  /** Al salir de esta forma la transformación es más larga y verde (Bruce Banner se está volviendo Hulk). */
  conEspecial?: boolean;
  /** Poder que se queda puesto (Elías, 28 nov: los 4 Fantásticos se transforman en su poder): misma figura; la escena
   *  toca el clip del poder y deja el efecto encendido hasta volver a transformar. */
  aura?: Aura;
  /** Forma de paso que no es punto de partida (Mística disfrazada de Gwen o Pepper: quien elige a Gwen no se transforma). */
  disfraz?: boolean;
}

export type Aura = "llamas" | "invisible" | "elastico" | "craneo" | "chico" | "gigante";

/** Mallas de la careta (por nombre, dentro del hueso del casco), bisagra en coordenadas de ese hueso y ángulo en grados. */
export interface Careta { mallas: string[]; bisagra: [number, number, number]; angulo: number }

/** Careta de Iron Man (LMSH, casco «HEARTBREAKER»): la placa dorada, su capa interior, la barbilla y el brillo de los ojos.
 *  Debajo ya viene la cara de Tony. Revisado a la vista pieza por pieza (27 nov). */
const CARETA_IRON_MAN: Careta = {
  mallas: ["TT_HEARTBREAKERHELMET_200006", "TT_HEARTBREAKERHELMET_200007", "TT_HEARTBREAKERHELMET_200008", "TT_HEARTBREAKERHELMET_200009"],
  bisagra: [0, 0.01, -0.01], angulo: -135,
};

// Con qué animación sale y llega cada forma lo trae su ficha (set «transformar», clips del juego); si no trae, temblor y humo.
export const CICLOS: readonly (readonly Forma[])[] = [
  [{ p: "bruce-banner", conEspecial: true }, { p: "hulk" }],
  [{ p: "tony-stark" }, { p: "iron-man" }, { p: "iron-man", careta: CARETA_IRON_MAN }],
  [{ p: "peter-parker" }, { p: "spider-man" }],
  // Segunda tanda (27 nov 5:32 AM): salir del Hulkbuster, Venom, el traje negro, Mística disfrazada y Stan Lee como en el juego.
  [{ p: "hulkbuster" }, { p: "iron-man" }],
  // Sus otras armaduras: Tony sale de cualquiera y se la vuelve a poner (28 dic 2026).
  ...["iron-man-mk1", "iron-man-mk6", "iron-man-mk7", "iron-man-mk42"].map((p): Forma[] => [{ p }, { p: "tony-stark" }]),
  [{ p: "venom" }, { p: "venom-grande" }],
  [{ p: "spider-man-negro" }, { p: "peter-parker" }],
  [{ p: "mistica" }, { p: "gwen-stacy", disfraz: true }, { p: "pepper-potts", disfraz: true }],
  [{ p: "stan-lee", conEspecial: true }, { p: "hulk" }],
  // Identidades secretas (26 dic 2026).
  [{ p: "bruce-wayne" }, { p: "batman" }],
  [{ p: "bruce-pattinson" }, { p: "batman-pattinson" }], // The Batman (30 dic 2026)
  [{ p: "gwen-stacy" }, { p: "spider-gwen" }],
  [{ p: "pepper-potts" }, { p: "rescue" }], // Rescue se quita el casco (31 dic 2026)
  // Se quita la chaqueta para pelear (28 dic 2026) y luego el visor, cuando ya no puede más (31 dic 2026).
  [{ p: "ciclope-chamarra" }, { p: "ciclope" }, { p: "ciclope-ojos-rojos" }],
  [{ p: "ciclope-doomsday-chaqueta" }, { p: "ciclope-doomsday" }, { p: "ciclope-doomsday-ojos" }],
  [{ p: "spider-man-maguire" }, { p: "spider-man-maguire-sin-mascara" }], // se levanta la máscara con la mano (31 dic 2026)
  [{ p: "spider-man-holland" }, { p: "spider-man-holland-rojo-azul-rostro" }],
  [{ p: "spider-man-holland-clasico" }, { p: "spider-man-holland-clasico-rostro" }],
  [{ p: "spider-man-holland-golpeado-mascara" }, { p: "spider-man-holland-golpeado-lentes" }],
  [{ p: "spider-man-holland-arana" }, { p: "spider-man-holland-arana-rostro" }],
  [{ p: "spider-man-holland-golpeado" }, { p: "spider-man-holland-golpeado-mascara", disfraz: true }], // se pone la misma máscara dañada
  [{ p: "steve-rogers" }, { p: "capitan-america" }], // de civil a uniforme (29 dic 2026)
  // Los 4 Fantásticos (28 nov): Johnny en llamas, Sue invisible y Reed estirado, hasta volver a tocar «Transformar».
  [{ p: "antorcha-humana" }, { p: "antorcha-humana", aura: "llamas" }],
  [{ p: "mujer-invisible" }, { p: "mujer-invisible", aura: "invisible" }],
  [{ p: "mr-fantastico" }, { p: "mr-fantastico", aura: "elastico" }],
  // Marvel (Elías, 27 dic 2026): tamaños de Ant-Man y Avispa, Loki de la TVA → dios del engaño, y Ghost Rider prende el cráneo.
  ...["ant-man", "ant-man-pelicula", "avispa", "avispa-pelicula"].map((p): Forma[] => [{ p }, { p, aura: "chico" }, { p, aura: "gigante" }]),
  [{ p: "ghost-rider" }, { p: "ghost-rider", aura: "craneo" }],
  [{ p: "loki-minifig" }, { p: "loki" }],
  [{ p: "mysterio-pelicula" }, { p: "mysterio-pelicula-casco" }],
  // Star-Lord (Elías, 30 dic 2026): un solo personaje con tres estilos; Transformar pone la parte que falta. El completo se abre.
  [{ p: "star-lord-pelicula" }, { p: "star-lord-pelicula-casco", disfraz: true }],
  [{ p: "star-lord-pelicula-abierto" }, { p: "star-lord-pelicula-casco", disfraz: true }],
  [{ p: "star-lord-pelicula-casco" }, { p: "star-lord-pelicula-abierto", disfraz: true }],
  [{ p: "duende-verde-pelicula" }, { p: "duende-verde" }],
];

/** En los minijuegos se transforma quien entra sin su traje: ida y vuelta entre estas dos figuras. */
const EN_JUEGO: ReadonlySet<Id> = new Set(["bruce-banner", "tony-stark", "peter-parker", "venom", "stan-lee", "bruce-wayne", "bruce-pattinson", "gwen-stacy", "ciclope-chamarra", "ciclope-doomsday-chaqueta", "steve-rogers", "loki-minifig", "mysterio-pelicula", "star-lord-pelicula", "star-lord-pelicula-abierto", "duende-verde-pelicula"]);
export const formaEnJuego = (id: Id): Id | null => (EN_JUEGO.has(id) ? CICLOS.find(c => c[0]!.p === id)?.[1]?.p ?? null : null);

/** El mismo personaje con sus trajes: base, transformación, cómic y película (Elías, 27 dic 2026: «dejar elegir al personaje
 *  base o a su transformación, siendo como un traje adicional»). El primero es la base.
 *  Cada versión de cine, cómic o serie es un personaje aparte, no un traje (Elías, 27 dic 2026): aquí solo van cambios del mismo universo. */
const GUARDARROPA: readonly (readonly [Id, string])[][] = [
  [["bruce-banner", "Banner"], ["hulk", "Hulk"]],
  [["tony-stark", "Tony"], ["iron-man-mk1", "Mark 1"], ["iron-man-mk6", "Mark 6"], ["iron-man-mk7", "Mark 7"], ["iron-man", "Heartbreaker"], ["iron-man-mk42", "Mark 42"], ["hulkbuster", "Hulkbuster"]],
  [["peter-parker", "Peter"], ["spider-man", "Spider-Man"], ["spider-man-negro", "Traje negro"]],
  [["spider-gwen", "Spider-Gwen"], ["gwen-stacy", "Gwen Stacy"]],
  [["rescue", "Rescue"], ["pepper-potts", "Sin casco"]],
  [["bruce-wayne", "Bruce"], ["batman", "Batman"], ["batman-excalibur", "Blanco"]],
  [["ciclope", "Con visor"], ["ciclope-chamarra", "Con chaqueta"], ["ciclope-ojos-rojos", "Sin visor"]],
  [["ciclope-doomsday", "Con visor"], ["ciclope-doomsday-chaqueta", "Con chaqueta"], ["ciclope-doomsday-ojos", "Sin visor"]],
  [["spider-man-maguire", "Con máscara"], ["spider-man-maguire-rota", "Máscara rota"], ["spider-man-maguire-sin-mascara", "Sin máscara"]],
  [["spider-man-holland", "Brand New Day"], ["spider-man-holland-rojo-azul-rostro", "Brand New Day sin máscara"], ["spider-man-holland-clasico", "Homecoming"], ["spider-man-holland-clasico-rostro", "Homecoming sin máscara"], ["spider-man-holland-golpeado-mascara", "Far From Home"], ["spider-man-holland-golpeado-lentes", "Far From Home sin máscara"], ["spider-man-holland-arana", "No Way Home"], ["spider-man-holland-arana-rostro", "No Way Home sin máscara"], ["spider-man-holland-rojo-negro", "Rojo y negro"], ["spider-man-holland-rojo-negro-lentes", "Rojo y negro, lentes"], ["spider-man-holland-golpeado", "Golpeado"]],
  [["spider-man-cientifico", "Científico"], ["spider-man-cientifico-mascara", "Con máscara"], ["spider-man-cientifico-traje", "Sin máscara ni barba"]],
  [["doctor-doom-doomsday", "Con máscara"], ["doctor-doom-doomsday-blanco", "Blanco"], ["doctor-doom-doomsday-sin-capucha", "Sin capucha"], ["doctor-doom-doomsday-sin-mascara", "Sin máscara"]],
  [["groot-adolescente", "Serio"], ["groot-adolescente-sonriente", "Sonriente"], ["groot-adolescente-seis-brazos", "Seis brazos"], ["groot-adolescente-gancho", "Con gancho"]],
  [["gambito-pelicula", "Bastón"], ["gambito-pelicula-cargado", "Cargado"]],
  [["wolverine-pelicula", "Rasgado"], ["wolverine-pelicula-sin-mascara", "Rasgado, Logan"], ["wolverine-pelicula-limpio", "Limpio"], ["wolverine-pelicula-limpio-sin-mascara", "Limpio, Logan"]],
  [["batman-pattinson", "The Batman"], ["bruce-pattinson", "Sin máscara"]],
  [["capitan-america", "Capitán América"], ["steve-rogers", "Steve (Doomsday)"]],
  [["venom", "Venom"], ["venom-grande", "Gigante"]],
  [["loki-minifig", "TVA"], ["loki", "Dios del engaño"]],
  [["mysterio-pelicula", "Quentin Beck"], ["mysterio-pelicula-casco", "Mysterio"]],
  [["star-lord-pelicula-casco", "A · Casco completo"], ["star-lord-pelicula-abierto", "B · Casco abierto"], ["star-lord-pelicula", "C · Sin casco"]],
  [["thor", "Thor"], ["thor-minifig", "Con rayos"]],
  [["wolverine", "Logan"], ["wolverine-mascara", "Con máscara"]],
  [["war-machine", "War Machine"], ["iron-patriot", "Iron Patriot"]],
  [["superman", "Superman"], ["superman-ojos-rojos", "Clásico"]],
  [["robin", "Robin"], ["robin-dimensions", "Dimensions"]],
  [["joker", "Joker"], ["joker-clasico", "Clásico"]],
  [["harry-potter", "Escuela"], ["harry-potter-quidditch", "Quidditch"]],
  [["cristiano-ronaldo", "Portugal"], ["cristiano-ronaldo-madrid-2018", "Madrid 2018"], ["cristiano-ronaldo-united-2008", "United 2008"]],
];
/** Personajes con estilos (Elías, 30 dic 2026: «la misma carta y personaje, solo estilo A, B, C»). A diferencia de los trajes,
 *  todos son la misma carta: un número, una rareza y un candado. La clave es la carta; el jugador guarda el estilo que eligió. */
const ESTILOS: Readonly<Record<Id, readonly Id[]>> = { "star-lord-pelicula": ["star-lord-pelicula-casco", "star-lord-pelicula-abierto", "star-lord-pelicula"],
  "spider-gwen": ["spider-gwen", "gwen-stacy"], rescue: ["rescue", "pepper-potts"],
  ciclope: ["ciclope", "ciclope-chamarra", "ciclope-ojos-rojos"], "ciclope-doomsday": ["ciclope-doomsday", "ciclope-doomsday-chaqueta", "ciclope-doomsday-ojos"],
  "spider-man-maguire": ["spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara"],
  "spider-man-holland": ["spider-man-holland", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado-mascara", "spider-man-holland-golpeado-lentes", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-holland-golpeado"],
  "spider-man-cientifico": ["spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje"],
  "doctor-doom-doomsday": ["doctor-doom-doomsday", "doctor-doom-doomsday-blanco", "doctor-doom-doomsday-sin-capucha", "doctor-doom-doomsday-sin-mascara"],
  "groot-adolescente": ["groot-adolescente", "groot-adolescente-sonriente", "groot-adolescente-seis-brazos", "groot-adolescente-gancho"],
  "gambito-pelicula": ["gambito-pelicula", "gambito-pelicula-cargado"],
  "wolverine-pelicula": ["wolverine-pelicula", "wolverine-pelicula-sin-mascara", "wolverine-pelicula-limpio", "wolverine-pelicula-limpio-sin-mascara"] };
const CARTA = new Map(Object.entries(ESTILOS).flatMap(([carta, l]) => l.map(id => [id, carta] as const)));
/** La carta de una figura: la suya, o la de su personaje si es uno de sus estilos. */
export const cartaDe = (id: Id): Id => CARTA.get(id) ?? id;
/** Qué figura sale dibujada en la carta, cuando no es la que le da nombre: la de Star-Lord trae el casco completo. */
const DIBUJADA: Readonly<Record<Id, Id>> = { "star-lord-pelicula": "star-lord-pelicula-casco" };
/** La ilustración de su carta es de otra figura (Gwen Stacy en la de Spider-Gwen): hay que enseñar la suya y decir de qué carta es. */
export const esOtroEstilo = (id: Id): boolean => { const c = cartaDe(id); return c in ESTILOS && (DIBUJADA[c] ?? c) !== id; };
/** Las figuras que comparten una carta: tener cualquiera de ellas de antes cuenta como tenerla. */
export const estilosDe = (carta: Id): readonly Id[] => ESTILOS[carta] ?? [];
export const trajesDe = (id: Id): readonly (readonly [Id, string])[] => GUARDARROPA.find(g => g.some(([x]) => x === id)) ?? [];

/** Transformación que eligió el jugador en el personalizador (Elías, 27 nov: «cualquiera que la elija se pueda
 *  transformar… en prácticamente cualquier personaje»). Manda sobre los ciclos fijos. */
export const transformacionDe = (v3: FiguraV3): Id | null => {
  const t = v3.extensiones.alv?.transformacion;
  return typeof t === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(t) && !(v3.origen.tipo === "catalogo" && v3.origen.personaje === t) ? t : null;
};

/** Ciclo y lugar de la figura (por su personaje del catálogo). La forma con `cabezaDe` no es punto de partida. */
function lugar(v3: FiguraV3): { ciclo: readonly Forma[]; i: number } | null {
  const elegida = transformacionDe(v3);
  if (elegida) return { ciclo: [{ p: v3.origen.tipo === "catalogo" ? v3.origen.personaje : "" }, { p: elegida }], i: 0 };
  if (v3.origen.tipo !== "catalogo") return null;
  const id = v3.origen.personaje;
  for (const ciclo of CICLOS) {
    const i = ciclo.findIndex(f => f.p === id && !f.cabezaDe && !f.careta && !f.aura && !f.disfraz);
    if (i >= 0) return { ciclo, i };
  }
  return null;
}

/** Cuántas formas tiene el ciclo de la figura (0 = no se transforma). */
export function cuantasFormas(v3: FiguraV3 | null): number {
  const l = v3 && lugar(v3);
  return l ? l.ciclo.length : 0;
}

/** Forma del ciclo en `paso` (0 = la del jugador). null si no tiene ciclo. */
export function formaEn(v3: FiguraV3, paso: number): Forma | null {
  const l = lugar(v3);
  if (!l) return null;
  const n = l.ciclo.length, k = ((Math.floor(paso) % n) + n) % n;
  return l.ciclo[(l.i + k) % n]!;
}

const CABEZA: readonly Parte[] = ["cara", "cabello"];

/** Careta levantada en ese paso (null = cerrada o no tiene). */
export const caretaEn = (v3: FiguraV3, paso: number): Careta | null => formaEn(v3, paso)?.careta ?? null;

/** Poder puesto en ese paso (null = ninguno). */
export const auraEn = (v3: FiguraV3, paso: number): Aura | null => formaEn(v3, paso)?.aura ?? null;

/** La figura en el paso `paso` del ciclo. Paso 0, sin ciclo o si falta algo en el catálogo: la misma figura. */
export function figuraEnForma(v3: FiguraV3, paso: number, catalogo: Catalogo, piezas: Piezas): FiguraV3 {
  const l = lugar(v3), forma = formaEn(v3, paso);
  if (!l || !forma || forma.p === l.ciclo[l.i]!.p && !forma.cabezaDe) return v3; // la suya (con careta o no): sus piezas se quedan
  const en = catalogo.get(forma.p);
  if (!en) return v3;
  let f = deCatalogo(en.ficha, v3);
  if (forma.cabezaDe) {
    // Sin casco y con la cara, el pelo y la piel de la cabeza del otro (ponerPieza pone su cabeza con la cara original).
    const sin = piezas.get("sin-sombrero");
    if (!sin) return v3;
    f = ponerPieza(f, sin, piezas);
    for (const parte of CABEZA) {
      const pz = piezas.get(`${forma.cabezaDe}--${parte}`);
      if (pz) f = ponerPieza(f, pz, piezas);
    }
    if (!f.piezas.cara) return v3; // sin cara del otro no se ve nada distinto: mejor no cambiar
  }
  return f;
}

/** Luz con que brilla la transformación, según quién sale o entra (el verde es de Hulk; Venom y las armaduras, la suya). */
const LUZ: Readonly<Record<Id, string>> = { hulk: "#4fe03a", "venom-grande": "#8a5cff", "spider-man-negro": "#8a5cff", mistica: "#3f8cff", hulkbuster: "#ffb13a", "iron-man": "#ffb13a", loki: "#3cff7a", "mysterio-pelicula-casco": "#62ff6e", "star-lord-pelicula-casco": "#ff5a4a", "star-lord-pelicula-abierto": "#ff5a4a", "duende-verde": "#62ff6e", "ghost-rider": "#ff6a1a" };
export const luzEn = (v3: FiguraV3, paso: number): string => LUZ[formaEn(v3, paso)?.p ?? ""] ?? LUZ[formaEn(v3, paso - 1)?.p ?? ""] ?? "#ffe9a0";

/** Cómo se ve la transformación que llega a ese paso (Elías, 24 dic: como en el videojuego; ver logicas.js). undefined: la
 *  escena decide (por partes si alguna de las dos es figura grande; si no, giro con destello). */
export type ModoTransformar = "armadura" | "quitar-armadura" | "casco" | "quitar-casco" | "capullo" | "simbionte" | "gesto";
const TRAJES = new Set<Id>(["iron-man", "iron-man-mk1", "iron-man-mk6", "iron-man-mk7", "iron-man-mk42", "hulkbuster"]), ARANAS = new Set<Id>(["peter-parker", "spider-man", "spider-man-negro"]);
export function modoEn(v3: FiguraV3, paso: number): ModoTransformar | undefined {
  const a = formaEn(v3, paso)?.p, de = formaEn(v3, paso - 1)?.p;
  if (!a || !de || a === de) return undefined;
  if (a === "hulkbuster" || (TRAJES.has(a) && !TRAJES.has(de))) return "armadura";
  if (TRAJES.has(de)) return "quitar-armadura";
  if (cartaDe(a) === cartaDe(de) && cartaDe(a) === "star-lord-pelicula") return a === "star-lord-pelicula-casco" ? "casco" : "quitar-casco"; // solo se mueve el casco
  if (cartaDe(a) === cartaDe(de) && (cartaDe(a) === "spider-man-maguire" || cartaDe(a) === "spider-man-holland")) return "gesto"; // se levanta o se baja la máscara con la mano
  if (ARANAS.has(a) && ARANAS.has(de)) return a === "spider-man-negro" || de === "spider-man-negro" ? "simbionte" : "capullo";
  return undefined;
}

/** ¿Al dejar la forma de `paso` (hacia `paso + 1`) se hace primero la animación especial? */
export const conEspecialAlSalir = (v3: FiguraV3, paso: number) => !!formaEn(v3, paso)?.conEspecial;
