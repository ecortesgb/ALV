// El álbum como libro físico (encargos/2027-01-01-album-libro-3d.md): qué va en cada página, dónde queda cada bolsa, cuántas hojas
// giran y cuáles cartas ya están colocadas. Puro, sin pantalla. De «colocadas» solo se guardan claves, nunca cantidades.
import { cartaDe } from "../../personajes/integracion";
import { especialDe } from "../album/especiales";
import type { CartaAlbum } from "../coleccionDatos";
import type { Mazo } from "./mesaDatos";

/** La muestra: solo Marvel se abre en el libro; las demás sagas siguen en el álbum de antes. */
export const SAGA_LIBRO = "s.marvel";
export type Seccion = "indice" | "marvel" | "avengers" | "iron-man" | "x-men";
export const NOMBRE_SECCION: Readonly<Record<Seccion, string>> = { indice: "Índice", marvel: "Marvel", avengers: "Avengers", "iron-man": "Iron Man", "x-men": "X-Men" };

/** Un lugar en una página: con su carta, o apartado para una que aún no existe. */
export interface Hueco { carta?: CartaAlbum; /** Lo que se lee en el lugar de las que aún no existen. */ pronto?: readonly [tipo: string, nombre: string] }
export interface Cuenta { mias: number; total: number }
export type Cara = { seccion: Seccion; color: string; /** Imagen de arte/lugares del papel. */ lugar: string } & (
  | { tipo: "indice"; sagas: readonly (Cuenta & { clave: string; nombre: string; color: string })[] }
  | { tipo: "portada"; nombre: string; logo?: string; apartados: readonly (Cuenta & { seccion: Seccion; nombre: string; color: string })[] }
  | { tipo: "presenta"; nombre: string; lema: string; cuenta: Cuenta }
  | { tipo: "bolsas" | "armaduras" | "especiales"; titulo: string; huecos: readonly Hueco[] }
  | { tipo: "blanca" }
);

/** Medidas de la página, en cartas (una carta mide 1 × 1.4). */
export const PAGINA = { ancho: 3.6, alto: 5.1 };
export const POR_PAGINA = 9, POR_ESPECIALES = 6;
/** Dónde queda el centro de la bolsa `i` de una página, desde el centro de la página. */
export function lugarBolsa(tipo: "bolsas" | "armaduras" | "especiales", i: number): { x: number; y: number } {
  const columnas = tipo === "especiales" ? 2 : 3;
  return { x: -1.14 + (i % columnas) * 1.14, y: 1.24 - Math.floor(i / columnas) * 1.47 };
}
/** El lado de la página de especiales donde se para la figura: centro y tamaño. */
export const LUGAR_FIGURA = { x: 1.15, y: -.22, ancho: 1.2, alto: 4.3 };

const cuenta = (l: readonly CartaAlbum[]): Cuenta => ({ mias: l.filter(c => c.mia).length, total: l.length });
const trozos = <X,>(l: readonly X[], n: number): X[][] => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n));
const unicas = (l: readonly CartaAlbum[]) => [...new Map(l.map(c => [c.clave, c])).values()];

const LEMA: Readonly<Record<string, string>> = { avengers: "Los héroes más poderosos", "x-men": "Nacieron distintos" };

/** Las páginas en orden: índice → Marvel → Avengers → Iron Man → X-Men. Con dos páginas a la vista, la doble de Iron Man empieza a la izquierda. */
export function paginas(mazos: readonly Mazo[], dos: boolean): Cara[] {
  const inicio = { color: "#2f63ff", lugar: "otros" };
  const indice: Cara = { tipo: "indice", seccion: "indice", ...inicio, sagas: mazos.map(m => ({ clave: m.clave, nombre: m.nombre, color: m.color, ...cuenta(unicas(m.cartas)) })) };
  const marvel = mazos.find(m => m.clave === SAGA_LIBRO);
  if (!marvel) return [indice];
  const de = (id: string) => marvel.hijos.find(m => m.clave === `${SAGA_LIBRO}.${id}`);
  const caras: Cara[] = [indice], apartados = (["avengers", "x-men"] as const).flatMap(id => { const m = de(id); return m ? [{ seccion: id, nombre: m.nombre, color: m.color, ...cuenta(unicas(m.cartas)) }] : []; });
  caras.push({ tipo: "portada", seccion: "marvel", color: marvel.color, lugar: marvel.lugar, nombre: marvel.nombre, logo: marvel.logo, apartados });

  for (const id of ["avengers", "x-men"] as const) {
    const m = de(id); if (!m) continue;
    const base = { color: m.color, lugar: m.lugar }, estrella = id === "avengers" ? m.hijos.find(h => h.clave === "p.iron-man") : undefined;
    caras.push({ tipo: "presenta", seccion: id, ...base, nombre: m.nombre, lema: LEMA[id]!, cuenta: cuenta(unicas(m.cartas)) });
    const resto = unicas(m.hijos.filter(h => h !== estrella).flatMap(h => h.cartas));
    for (const l of trozos(resto, POR_PAGINA)) caras.push({ tipo: "bolsas", seccion: id, ...base, titulo: m.nombre, huecos: l.map(carta => ({ carta })) });

    const e = estrella && especialDe("iron-man");
    if (!estrella || !e) continue;
    const suyas = new Map(estrella.cartas.map(c => [c.clave, c])), serie = e.piezas.flatMap(([figura]) => suyas.get("personaje:" + cartaDe(figura)) ?? []);
    const armaduras = unicas(serie), puestas = new Set(armaduras.map(c => c.clave));
    const especiales: Hueco[] = [...unicas(estrella.cartas.filter(c => !puestas.has(c.clave))).map(carta => ({ carta })), ...e.huecos.map(pronto => ({ pronto }))];
    const papel = { color: e.lugar.color, lugar: e.lugar.fondo };
    if (dos && caras.length % 2 === 0) caras.push({ tipo: "blanca", seccion: id, ...base });
    caras.push({ tipo: "armaduras", seccion: "iron-man", ...papel, titulo: e.serie, huecos: armaduras.map(carta => ({ carta })) });
    caras.push({ tipo: "especiales", seccion: "iron-man", ...papel, titulo: "Especiales", huecos: especiales.slice(0, POR_ESPECIALES) });
    for (const l of trozos(especiales.slice(POR_ESPECIALES), POR_PAGINA)) caras.push({ tipo: "bolsas", seccion: "iron-man", ...papel, titulo: "Especiales", huecos: l });
  }
  return caras;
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

/** La primera página de cada apartado, en el orden del libro: las lengüetas del canto. */
export function lenguetas(l: readonly Cara[]): { seccion: Seccion; cara: number; color: string }[] {
  return l.flatMap((c, i) => c.seccion !== "marvel" && c.tipo !== "blanca" && l.findIndex(x => x.seccion === c.seccion && x.tipo !== "blanca") === i ? [{ seccion: c.seccion, cara: i, color: c.color }] : []);
}
/** «Atrás» sube un nivel: Iron Man → Avengers → Marvel → índice → (cerrar). */
export function arriba(s: Seccion): Seccion | null {
  return s === "iron-man" ? "avengers" : s === "avengers" || s === "x-men" ? "marvel" : s === "marvel" ? "indice" : null;
}
export const primeraCara = (l: readonly Cara[], s: Seccion) => Math.max(0, l.findIndex(c => c.seccion === s && c.tipo !== "blanca"));

// ---------- Colocadas ----------
const mias = (l: readonly CartaAlbum[]) => l.filter(c => c.mia).map(c => c.clave);
export function leerColocadas(texto: string | null): Set<string> | null {
  try { const l: unknown = JSON.parse(texto ?? ""); return Array.isArray(l) ? new Set(l.filter((x): x is string => typeof x === "string")) : null; } catch { return null; }
}
/** La primera vez, lo que ya se tenía empieza en su bolsa; solo las recién ganadas esperan en la orilla. */
export const primeraVez = (cartas: readonly CartaAlbum[], nuevas: ReadonlySet<string>) => new Set(mias(cartas).filter(k => !nuevas.has(k)));
/** Las tuyas que todavía no has metido. */
export const porColocar = (cartas: readonly CartaAlbum[], colocadas: ReadonlySet<string>): CartaAlbum[] => unicas(cartas.filter(c => c.mia && !colocadas.has(c.clave)));
