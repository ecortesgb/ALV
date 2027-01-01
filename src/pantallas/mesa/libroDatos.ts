// El álbum como libro físico (encargos/2027-01-01-album-libro-3d-ronda-2.md): qué va en cada página, los separadores de sagas y de
// subsecciones, el mapa de cada sección, dónde queda cada bolsa, cuántas hojas giran y cuáles cartas ya están colocadas. Puro, sin
// pantalla. De «colocadas» solo se guardan claves, nunca cantidades.
import { cartaDe } from "../../personajes/integracion";
import { logoSub } from "../../personajes/niveles/paraAlbum";
import { CARA_SECCION } from "../album/ambientes";
import { especialDe } from "../album/especiales";
import type { CartaAlbum } from "../coleccionDatos";
import type { Mazo } from "./mesaDatos";

/** La muestra: solo Marvel lleva todas sus páginas; las demás sagas, su portada y el álbum de antes. */
export const SAGA_LIBRO = "s.marvel";
/** «marvel», «avengers», «x-men» o el id de un personaje; en las demás sagas, la clave de la saga. */
export type Seccion = string;
/** Un emblema propio, dibujado por nosotros: no es una imagen. */
export type Emblema = "reactor" | "estrella" | "martillo" | "puno";
export const emblemaDe = (e: Emblema) => "emblema:" + e;
export const esEmblema = (logo?: string) => !!logo?.startsWith("emblema:");

type Pronto = readonly [tipo: string, nombre: string];
/** Alguien con sección propia dentro de otra: sus separadores van a la izquierda. Otro personaje es otro renglón. */
export interface Personaje {
  id: string; madre: Seccion; nombre: string; serie: string; lema: string; emblema: Emblema; papel: "placas" | "franjas" | "rayos" | "grietas";
  /** Tres tonos del papel: arriba, abajo y el filo. */ tono: readonly [string, string, string]; color: string; color2: string;
  /** Fondo de arte/lugares; sin él, el de su sección madre. */ fondo?: string; /** Desde qué retrato posan en su lámina. */ posa?: number;
}
export const PERSONAJES_LIBRO: readonly Personaje[] = [
  { id: "iron-man", madre: "avengers", nombre: "Iron Man", serie: "Salón de armaduras", lema: "Cada armadura, en su lugar", emblema: "reactor", papel: "placas", tono: ["#c41a20", "#7a0a10", "#f4bf4a"], color: "#c4161c", color2: "#ffb13a", fondo: "tony", posa: 1 },
  { id: "capitan-america", madre: "avengers", nombre: "Capitán América", serie: "Primer vengador", lema: "Siempre de pie", emblema: "estrella", papel: "franjas", tono: ["#21457f", "#0a1734", "#d7dfea"], color: "#24508f", color2: "#d7dfea" },
  { id: "thor", madre: "avengers", nombre: "Thor", serie: "Hijo del trueno", lema: "Que caiga el rayo", emblema: "martillo", papel: "rayos", tono: ["#454e60", "#131720", "#f2c557"], color: "#4a5468", color2: "#f2c557" },
  { id: "hulk", madre: "avengers", nombre: "Hulk", serie: "Fuerza bruta", lema: "Mejor no enojarlo", emblema: "puno", papel: "grietas", tono: ["#3d8629", "#112b08", "#b980f2"], color: "#3d8629", color2: "#b980f2" },
];
export const personajeDe = (s: Seccion): Personaje | undefined => PERSONAJES_LIBRO.find(p => p.id === s);
/** Lo que se aparta para lo que aún no existe. */
const ARTES: readonly Pronto[] = [["Arte", "Portada de cine"], ["Arte", "Cómic clásico"]], TRAJE: Pronto = ["Traje", "Nuevo traje"], TACTICA: Pronto = ["Táctica", "Nueva táctica"];
/** Completa el último renglón de tres. */
const completa = (l: Hueco[], pronto: Pronto): Hueco[] => [...l, ...Array.from({ length: (3 - l.length % 3) % 3 }, () => ({ pronto }))];

/** Un lugar en una página: con su carta, o apartado para una que aún no existe. */
export interface Hueco { carta?: CartaAlbum; /** Lo que se lee en el lugar de las que aún no existen. */ pronto?: readonly [tipo: string, nombre: string] }
export interface Cuenta { mias: number; total: number }
/** Alguien en el mapa: su retrato y la página donde está su carta (-1: no tiene página en el libro). */
export interface Retrato { nombre: string; carta: CartaAlbum; cara: number; /** Si tocarlo lleva a su sección y no a su carta. */ seccion?: Seccion }
export interface Mini extends Cuenta { cara: number; titulo: string; huecos: readonly Hueco[] }
export interface Apartado extends Cuenta { seccion: Seccion; nombre: string; color: string; logo?: string; gente: readonly Retrato[] }
export type Cara = { saga: string; seccion: Seccion; /** Nombre de la sección. */ nombre: string; color: string; color2: string; /** Imagen de arte/lugares del papel. */ lugar: string; /** Sin logo propio se escribe su nombre. */ logo?: string } & (
  | { tipo: "portada"; cuenta: Cuenta; gente: readonly Retrato[] }
  | { tipo: "mapa"; lema: string; cuenta: Cuenta; apartados: readonly Apartado[]; /** Los que tienen sección propia dentro de esta. */ personajes: readonly Apartado[]; gente: readonly Retrato[]; minis: readonly Mini[] }
  | { tipo: "bolsas"; titulo: string; huecos: readonly Hueco[] }
  | { tipo: "lamina"; /** Los que posan en ella. */ heroes: readonly Retrato[] }
);

/** Medidas de la página, en cartas (una carta mide 1 × 1.4). */
export const PAGINA = { ancho: 3.6, alto: 5.1 };
export const POR_PAGINA = 9, EN_MAPA = 6;
/** Dónde queda el centro de la bolsa `i` de una página, desde el centro de la página. */
export const lugarBolsa = (i: number): { x: number; y: number } => ({ x: -1.14 + (i % 3) * 1.14, y: 1.24 - Math.floor(i / 3) * 1.47 });

const cuenta = (l: readonly CartaAlbum[]): Cuenta => ({ mias: l.filter(c => c.mia).length, total: l.length });
const trozos = <X,>(l: readonly X[], n: number): X[][] => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n));
const unicas = (l: readonly CartaAlbum[]) => [...new Map(l.map(c => [c.clave, c])).values()];
const propio = (logo?: string) => logo && !logo.endsWith("/lego.webp") ? logo : undefined;
const LEMA: Readonly<Record<string, string>> = { avengers: "Los héroes más poderosos", "x-men": "Nacieron distintos" };

/** Los principales de una sección: primero quien la representa y luego los que tienen más cartas. */
function principales(m: Mazo, seccion: string, n: number): Retrato[] {
  const cara = "p." + CARA_SECCION[seccion], gente = m.hijos.flatMap(h => h.clave.startsWith("p.") ? [h] : h.hijos.filter(x => x.clave.startsWith("p."))), vistos = new Set<string>();
  return [...gente].sort((a, b) => Number(b.clave === cara) - Number(a.clave === cara) || b.cartas.length - a.cartas.length)
    .flatMap(h => { const carta = h.cartas.find(c => c.tipo === "personaje"); if (!carta || vistos.has(carta.clave)) return []; vistos.add(carta.clave); return [{ nombre: h.nombre, carta, cara: -1 }]; }).slice(0, n);
}

/** Los tres que posan en la lámina de una sección; en la de toda la saga, de sus dos partes. */
export const heroesDe = (c: Cara): readonly Retrato[] => {
  if (c.tipo === "lamina") return c.heroes;
  if (c.tipo === "bolsas") return [];
  if (c.tipo === "mapa" && c.apartados.length) return [0, 1].flatMap(k => c.apartados.flatMap(a => a.gente[k] ?? [])).slice(0, 3);
  if (c.tipo === "mapa" && c.personajes.length) return c.personajes.flatMap(a => a.gente[0] ?? []).slice(0, 3);
  const desde = personajeDe(c.seccion)?.posa ?? 0; return c.gente.slice(desde, desde + 3);
};

/** Las páginas en orden: las sagas de la mesa, una tras otra. Con dos páginas a la vista cada sección empieza a la izquierda; si le falta
 *  una página para cerrar el par, abre con su lámina. */
export function paginas(mazos: readonly Mazo[], dos: boolean): Cara[] {
  const todas: Cara[] = [];
  const pon = (l: Cara[], otros?: readonly Retrato[]) => {
    const { saga, seccion, nombre, color, color2, lugar, logo } = l[0]!, lamina: Cara = { tipo: "lamina", saga, seccion, nombre, color, color2, lugar, logo, heroes: otros ?? heroesDe(l[0]!) };
    if (!dos) todas.push(...l);
    else if (!todas.length) todas.push(...l, ...(l.length % 2 ? [] : [lamina])); // la tapa por dentro ya es su página izquierda
    else todas.push(...(l.length % 2 ? [lamina] : []), ...l);
  };
  for (const m of mazos) {
    const base = { saga: m.clave, color: m.color, color2: m.color2, lugar: m.lugar, nombre: m.nombre, logo: propio(m.logo) };
    if (m.clave !== SAGA_LIBRO) { const l = principales(m, "", 6); pon([{ ...base, tipo: "portada", seccion: m.clave, cuenta: cuenta(unicas(m.cartas)), gente: l.slice(0, 3) }], l.slice(3)); continue; } // enfrente de la portada posan los que siguen
    const de = (id: string) => m.hijos.find(h => h.clave === `${SAGA_LIBRO}.${id}`), secciones: Cara[][] = [], apartados: Apartado[] = [];
    const seccion = (id: string, b: Omit<typeof base, "saga">, lema: string, suyas: readonly CartaAlbum[], gente: Retrato[], personajes: readonly Apartado[], hojas: { titulo: string; huecos: Hueco[] }[]) => {
      const comun = { ...b, saga: m.clave, seccion: id };
      secciones.push([{ ...comun, tipo: "mapa", lema, cuenta: cuenta(suyas), apartados: [], personajes, gente: gente.slice(0, EN_MAPA), minis: [] }, ...hojas.map((h): Cara => ({ ...comun, tipo: "bolsas", ...h }))]);
    };
    for (const id of ["avengers", "x-men"] as const) {
      const s = de(id); if (!s) continue;
      const l = logoSub({ id } as Parameters<typeof logoSub>[0]), b = { nombre: s.nombre, color: s.color, color2: s.color2, lugar: s.lugar, logo: l ?? undefined };
      const propios = PERSONAJES_LIBRO.filter(p => p.madre === id).flatMap(p => { const h = s.hijos.find(x => x.clave === "p." + p.id); return h ? [{ p, h, cartas: unicas(h.cartas) }] : []; });
      const deEllos = new Set(propios.flatMap(x => x.cartas.map(c => c.clave))), resto = unicas(s.hijos.filter(h => !propios.some(x => x.h === h)).flatMap(h => h.cartas)).filter(c => !deEllos.has(c.clave));
      const suyos = propios.flatMap(({ p, cartas }): Apartado[] => {
        const carta = cartas.find(c => c.clave === "personaje:" + cartaDe(p.id)) ?? cartas.find(c => c.tipo === "personaje");
        return carta ? [{ ...cuenta(cartas), seccion: p.id, nombre: p.nombre, color: p.color, logo: emblemaDe(p.emblema), gente: [{ nombre: p.nombre, carta, cara: -1, seccion: p.id }] }] : [];
      });
      const gente = principales(s, id, EN_MAPA);
      apartados.push({ ...cuenta(unicas(s.cartas)), seccion: id, nombre: b.nombre, color: b.color, logo: b.logo, gente: (suyos.length ? suyos.flatMap(x => x.gente) : gente).slice(0, 4) });
      seccion(id, b, LEMA[id] ?? "", unicas(s.cartas), suyos.length ? [] : gente, suyos, trozos(resto, POR_PAGINA).map(h => ({ titulo: s.nombre, huecos: h.map(carta => ({ carta })) })));
      for (const { p, cartas } of propios) {
        // su serie (en el orden de su página especial, o como vienen sus figuras) y luego lo demás, sin repetir
        const e = especialDe(p.id), porClave = new Map(cartas.map(c => [c.clave, c]));
        const serie = e ? unicas(e.piezas.flatMap(([figura]) => porClave.get("personaje:" + cartaDe(figura)) ?? [])) : cartas.filter(c => c.tipo === "personaje");
        const puestas = new Set(serie.map(c => c.clave)), otras: Hueco[] = cartas.filter(c => !puestas.has(c.clave)).map(carta => ({ carta }));
        const enSerie: Hueco[] = serie.map(carta => ({ carta })), especiales: Hueco[] = [...otras, ...(e?.huecos ?? ARTES).map(pronto => ({ pronto }))];
        seccion(p.id, { nombre: p.nombre, color: p.color, color2: p.color2, lugar: p.fondo ?? s.lugar, logo: emblemaDe(p.emblema) }, p.lema, cartas, serie.map(carta => ({ nombre: carta.nombre, carta, cara: -1 })), [],
          [...trozos(e ? enSerie : completa(enSerie, TRAJE), POR_PAGINA).map(huecos => ({ titulo: p.serie, huecos })), ...trozos(e ? especiales : completa(especiales, TACTICA), POR_PAGINA).map(huecos => ({ titulo: "Especiales", huecos }))]);
      }
    }
    pon([{ ...base, seccion: "marvel", tipo: "mapa", lema: "Elige por dónde empezar", cuenta: cuenta(unicas(m.cartas)), apartados, personajes: [], gente: [], minis: [] }]);
    secciones.forEach(s => pon(s));
  }
  // Con todo en su lugar ya se sabe en qué página quedó cada quien.
  const pagina = new Map<string, number>(); todas.forEach((c, i) => { if (c.tipo === "bolsas") for (const h of c.huecos) if (h.carta) pagina.set(h.carta.clave, i); });
  const lleva = (r: Retrato): Retrato => ({ ...r, cara: pagina.get(r.carta.clave) ?? -1 });
  const llevan = (l: readonly Apartado[]) => l.map(a => ({ ...a, gente: a.gente.map(lleva) }));
  return todas.map((c): Cara => c.tipo !== "mapa" ? c : { ...c, gente: c.gente.map(lleva), apartados: llevan(c.apartados), personajes: llevan(c.personajes),
    minis: todas.flatMap((x, cara) => x.tipo === "bolsas" && x.seccion === c.seccion ? [{ cara, titulo: x.titulo, huecos: x.huecos, ...cuenta(x.huecos.flatMap(h => h.carta ? [h.carta] : [])) }] : []) });
}

// ---------- Separadores ----------
export const primeraCara = (l: readonly Cara[], s: Seccion) => Math.max(0, l.findIndex(c => c.seccion === s && c.tipo !== "lamina"));
export interface Separador { clave: string; nombre: string; color: string; color2: string; logo?: string; /** Su primera página. */ cara: number }
const separa = (l: readonly Cara[], de: (c: Cara) => string): Separador[] => l.flatMap((c, i) => c.tipo !== "lamina" && l.findIndex(x => de(x) === de(c) && x.tipo !== "lamina") === i ? [{ clave: de(c), nombre: c.nombre, color: c.color, color2: c.color2, logo: c.logo, cara: i }] : []);
/** Arriba del libro: todas las sagas, en el orden de la mesa. */
export const separadores = (l: readonly Cara[]) => separa(l, c => c.saga);
/** A la derecha: las subsecciones de la saga abierta. Una saga de una sola portada no lleva. */
export function subsecciones(l: readonly Cara[], saga: string): Separador[] {
  const s = separa(l, c => c.seccion).filter(x => l[x.cara]!.saga === saga && !personajeDe(x.clave)); return s.length < 2 ? [] : s.map((x, i) => i ? x : { ...x, nombre: "Portada" });
}
/** La subsección de la derecha que queda marcada: la de un personaje es su sección madre. */
export const madreDe = (s: Seccion): Seccion => personajeDe(s)?.madre ?? s;
/** A la izquierda: dentro de una sección con personajes, «Equipo» y cada uno. En las demás, nada. */
export function personajesDe(l: readonly Cara[], seccion: Seccion): Separador[] {
  const madre = madreDe(seccion), todas = separa(l, c => c.seccion), suyos = PERSONAJES_LIBRO.flatMap(p => p.madre === madre ? todas.find(x => x.clave === p.id) ?? [] : []), equipo = todas.find(x => x.clave === madre);
  return equipo && suyos.length ? [{ ...equipo, nombre: "Equipo" }, ...suyos] : [];
}
/** Dónde queda el primer separador (desde el centro) para que el elegido se vea al centro sin dejar huecos en las orillas. */
export function correFila(n: number, activa: number, paso: number, ancho: number): number {
  const sobra = n * paso - ancho; return sobra <= 0 ? -(n - 1) * paso / 2 : Math.min(-ancho / 2 + paso / 2, Math.max(ancho / 2 - paso / 2 - (n - 1) * paso, -activa * paso));
}
/** El que sigue o el anterior; en las orillas se queda. */
export const vecinoDe = (l: readonly Separador[], clave: string, d: 1 | -1): Separador | undefined => l[l.findIndex(x => x.clave === clave) + d];
/** «Mapa» estando ya en el mapa sube al de arriba: personaje → Avengers → Marvel. */
export const arriba = (s: Seccion): Seccion | null => personajeDe(s)?.madre ?? (s === "avengers" || s === "x-men" ? "marvel" : null);

/** Los puntos del pie: un punto por cada vista de la sección abierta. */
export function puntos(l: readonly Cara[], seccion: Seccion, dos: boolean): { pliego: number; titulo: string }[] {
  const m = new Map<number, string>();
  l.forEach((c, i) => { if (c.seccion !== seccion || c.tipo === "lamina") return; const p = pliegoDeCara(i, dos), t = c.tipo === "bolsas" ? c.titulo : "Mapa"; m.set(p, m.has(p) && m.get(p) !== t ? `${m.get(p)} y ${t}` : t); });
  return [...m].map(([pliego, titulo]) => ({ pliego, titulo }));
}

// ---------- Palanca derecha: un solo eje y de regreso al centro ----------
export interface Eje { eje: "x" | "y" | null; /** Ya dio su paso: hay que soltarla para dar otro. */ dado: boolean }
/** Qué hace la palanca: el eje mayor manda hasta que vuelve al centro. `hoja`: cuánto se jala; `paso`: cambiar de subsección. */
export function leePalanca(antes: Eje, x: number, y: number): { eje: Eje; hoja: number; paso: -1 | 0 | 1 } {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (Math.max(ax, ay) < .18) return { eje: { eje: null, dado: false }, hoja: 0, paso: 0 };
  const eje = antes.eje ?? (ax >= ay ? "x" : "y");
  if (eje === "x") return { eje: { eje, dado: false }, hoja: x, paso: 0 };
  const paso = !antes.dado && ay > .55 ? (y > 0 ? 1 : -1) : 0; return { eje: { eje, dado: antes.dado || paso !== 0 }, hoja: 0, paso };
}

// ---------- Hojas ----------
// Un «pliego» es lo que se ve con el libro quieto: cuántas hojas quedaron volteadas a la izquierda. Con dos páginas a la vista, la hoja i
// lleva la cara 2i al frente y la 2i+1 atrás; con una sola (aparato parado) lleva la cara i y el reverso liso.
export const totalHojas = (caras: number, dos: boolean) => dos ? Math.ceil(caras / 2) : caras;
export const ultimoPliego = (caras: number, dos: boolean) => dos ? Math.ceil((caras - 1) / 2) : Math.max(0, caras - 1);
export const caraDeFrente = (hoja: number, dos: boolean) => dos ? hoja * 2 : hoja;
export const caraDeAtras = (hoja: number, dos: boolean) => dos ? hoja * 2 + 1 : -1;
export const pliegoDeCara = (cara: number, dos: boolean) => dos ? Math.ceil(cara / 2) : cara;
/** Las caras que se ven en un pliego: izquierda y derecha (-1: la tapa por dentro o nada). */
export function caras(pliego: number, total: number, dos: boolean): { izq: number; der: number } {
  const dentro = (i: number) => i >= 0 && i < total ? i : -1;
  return dos ? { izq: dentro(pliego * 2 - 1), der: dentro(pliego * 2) } : { izq: -1, der: dentro(pliego) };
}
/** Cuántas hojas se ven girar: una al pasar; de 4 a 8 al saltar a otra sección, aunque quede cerca. */
export const hojasQueGiran = (de: number, a: number, salto: boolean) => de === a ? 0 : salto ? Math.min(8, Math.max(4, Math.abs(a - de))) : 1;
/** Soltada a medio camino, la hoja decide sola: pasa de la mitad, contando el impulso (avance por segundo). */
export const sigueSola = (avance: number, impulso = 0) => avance + impulso * .15 >= .5;

// ---------- Colocadas ----------
const mias = (l: readonly CartaAlbum[]) => l.filter(c => c.mia).map(c => c.clave);
export function leerColocadas(texto: string | null): Set<string> | null {
  try { const l: unknown = JSON.parse(texto ?? ""); return Array.isArray(l) ? new Set(l.filter((x): x is string => typeof x === "string")) : null; } catch { return null; }
}
/** La primera vez, lo que ya se tenía empieza en su bolsa; solo las recién ganadas esperan en la orilla. */
export const primeraVez = (cartas: readonly CartaAlbum[], nuevas: ReadonlySet<string>) => new Set(mias(cartas).filter(k => !nuevas.has(k)));
/** Las tuyas que todavía no has metido. */
export const porColocar = (cartas: readonly CartaAlbum[], colocadas: ReadonlySet<string>): CartaAlbum[] => unicas(cartas.filter(c => c.mia && !colocadas.has(c.clave)));
