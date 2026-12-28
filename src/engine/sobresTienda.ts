// Tirada de un sobre de la tienda nueva (Maestro v1.48). Pura: recibe el azar y lo que ya tienes.
// En la nube la tirada la hace el servidor; esta función es la referencia que el SQL debe imitar
// y es la que usa la demostración sin nube.
import type { Azar } from "./azar";
import { COMODINES, GARANTIA, MONEDAS_SI_TOPE, TOPE_COMODIN, piezasDeSobre, rarezaComodin, type RarezaSobre, type Sobre, type SobreAlv } from "../content/tienda";
import type { Rareza } from "../content/rarezas";

export const ORDEN: RarezaSobre[] = ["rara", "epica", "legendaria"];
const nivel = (r: RarezaSobre) => ORDEN.indexOf(r);

export type Carta =
  | { tipo: "pieza"; id: string; rareza: RarezaSobre }
  | { tipo: "comodin"; id: string; especial: boolean }
  /** `cantidad`: cuántas tienes ya con esta (083). Más de una es repetida. */
  | { tipo: "personaje"; id: string; rareza: Rareza; cantidad?: number }
  | { tipo: "coleccionable"; id: string; rareza: Rareza; cantidad?: number }
  /** Carta de accesorio (tienda v2): una pieza suelta de un traje, `${personaje}--${parte}`. */
  | { tipo: "accesorio"; id: string; rareza: RarezaSobre }
  /** Aro de saga para el medallón (072): sale como carta épica. */
  | { tipo: "aro"; id: string; rareza: RarezaSobre }
  | { tipo: "monedas"; cantidad: number; comodin: string };

/** Sobres de piezas abiertos sin sacar épica (o mejor) y sin sacar legendaria. */
export interface Racha { sinEpica: number; sinLegendaria: number }
export const RACHA_CERO: Racha = { sinEpica: 0, sinLegendaria: 0 };

export interface Apertura {
  cartas: Carta[];
  racha: Racha;
  /** Color de la luz antes de revelar: la mejor carta. */
  mejor: RarezaSobre;
}

/** Tira una rareza según los pesos. */
export function tirarRareza(pesos: Record<RarezaSobre, number>, azar: Azar): RarezaSobre {
  const total = ORDEN.reduce((s, r) => s + Math.max(0, pesos[r]), 0);
  if (total <= 0) return "rara";
  let t = azar.siguiente() * total;
  for (const r of ORDEN) { t -= Math.max(0, pesos[r]); if (t < 0) return r; }
  return "legendaria";
}

/** ¿Este sobre todavía trae algo nuevo? Un sobre de piezas sin piezas nuevas no se vende. */
export const sobreDisponible = (s: Sobre, tengo: ReadonlySet<string>) => s.piezas === 0 || piezasDeSobre(s).some(p => !tengo.has(p.id));

/** Cuántos sobres de piezas faltan para la garantía (1 = el siguiente). */
export const faltanParaGarantia = (racha: Racha) => ({
  epica: Math.max(1, GARANTIA.epica - racha.sinEpica),
  legendaria: Math.max(1, GARANTIA.legendaria - racha.sinLegendaria),
});

function rarezasIntentadas(pedida: RarezaSobre, s: Sobre, racha: Racha, ultima: boolean, mejor: RarezaSobre | null): RarezaSobre[] {
  if (ultima) {
    const sube = (r: RarezaSobre) => {
      if (nivel(pedida) < nivel(r) && (!mejor || nivel(mejor) < nivel(r))) pedida = r;
    };
    if (s.minimo) sube(s.minimo);
    if (racha.sinEpica + 1 >= GARANTIA.epica) sube("epica");
    if (racha.sinLegendaria + 1 >= GARANTIA.legendaria) sube("legendaria");
  }
  return [...ORDEN.slice(nivel(pedida)), ...ORDEN.slice(0, nivel(pedida)).reverse()];
}

/** Cada pieza es única. Dentro de una rareza, todas tienen la misma probabilidad de salir. */
export function probabilidadPiezas(s: Sobre, tengo: ReadonlySet<string>, racha: Racha): Record<RarezaSobre, number> {
  const elegibles = s.piezas > 0 ? piezasDeSobre(s).filter(p => !tengo.has(p.id)) : [];
  const inicial = ORDEN.map(r => elegibles.filter(p => p.rareza === r).length);
  const pesos = ORDEN.map(r => Math.max(0, s.pesos[r]));
  const total = pesos.reduce((a, b) => a + b, 0);
  const esperadas = [0, 0, 0];
  // Solo importa cuántas quedan en cada rareza. Se combinan los caminos que llegan al mismo conteo.
  let estados = new Map<string, number>([[inicial.join(","), 1]]);
  for (let i = 0; i < Math.min(s.piezas, elegibles.length); i++) {
    const siguientes = new Map<string, number>();
    for (const [estado, prob] of estados) {
      const quedan = estado.split(",").map(Number);
      const mejor = [...ORDEN].reverse().find(r => quedan[nivel(r)]! < inicial[nivel(r)]!) ?? null;
      const ultima = i === s.piezas - 1 || elegibles.length - i === 1;
      ORDEN.forEach((r, k) => {
        const peso = total ? pesos[k]! / total : Number(k === 0);
        if (!peso) return;
        const elegida = rarezasIntentadas(r, s, racha, ultima, mejor).find(x => quedan[nivel(x)]! > 0);
        if (!elegida) return;
        const j = nivel(elegida), nuevos = [...quedan];
        nuevos[j] = nuevos[j]! - 1;
        const clave = nuevos.join(","), camino = prob * peso;
        esperadas[j] = esperadas[j]! + camino;
        siguientes.set(clave, (siguientes.get(clave) ?? 0) + camino);
      });
    }
    estados = siguientes;
  }
  return {
    rara: inicial[0] ? esperadas[0]! / inicial[0] : 0,
    epica: inicial[1] ? esperadas[1]! / inicial[1] : 0,
    legendaria: inicial[2] ? esperadas[2]! / inicial[2] : 0,
  };
}

export function probabilidadComodines(s: Sobre, tengo: Readonly<Record<string, number>>) {
  return COMODINES.map(c => {
    const porCarta = 1 / COMODINES.length;
    const alTope = (tengo[c.id] ?? 0) >= TOPE_COMODIN;
    return { ...c, porCarta, alTope, enSobre: 1 - (1 - porCarta) ** s.comodines };
  }).filter(c => s.comodines > 0 && c.porCarta > 0);
}

/**
 * Abre un sobre. Devuelve null si es de piezas y ya no queda ninguna nueva.
 * Reglas: piezas sin repetidas; si una rareza se acaba, sube y luego baja; garantía de épica y legendaria;
 * comodines repetibles hasta TOPE_COMODIN (después se cambian por monedas). La mejor carta va al final.
 */
export function abrirSobre(s: Sobre, tengo: ReadonlySet<string>, comodines: Readonly<Record<string, number>>, racha: Racha, azar: Azar): Apertura | null {
  if (!sobreDisponible(s, tengo)) return null;
  const pool = piezasDeSobre(s).filter(p => !tengo.has(p.id));
  const piezas: Extract<Carta, { tipo: "pieza" }>[] = [];
  const mejorDe = () => piezas.reduce<RarezaSobre | null>((m, p) => (m && nivel(m) >= nivel(p.rareza) ? m : p.rareza), null);

  for (let i = 0; i < s.piezas && pool.length > 0; i++) {
    const pedida = tirarRareza(s.pesos, azar);
    const ultima = i === s.piezas - 1 || pool.length === 1;
    const intento = rarezasIntentadas(pedida, s, racha, ultima, mejorDe());
    for (const r of intento) {
      const opciones = pool.filter(p => p.rareza === r);
      if (!opciones.length) continue;
      const elegida = azar.elegir(opciones);
      pool.splice(pool.indexOf(elegida), 1);
      piezas.push({ tipo: "pieza", id: elegida.id, rareza: r });
      break;
    }
  }

  let nueva = racha;
  if (s.piezas > 0) {
    const m = mejorDe();
    nueva = {
      sinEpica: m && nivel(m) >= nivel("epica") ? 0 : racha.sinEpica + 1,
      sinLegendaria: m === "legendaria" ? 0 : racha.sinLegendaria + 1,
    };
  }

  const cuenta = { ...comodines };
  const extras: Carta[] = [];
  for (let j = 0; j < s.comodines; j++) {
    const c = azar.elegir(COMODINES);
    if ((cuenta[c.id] ?? 0) >= TOPE_COMODIN) { extras.push({ tipo: "monedas", cantidad: MONEDAS_SI_TOPE, comodin: c.id }); continue; }
    cuenta[c.id] = (cuenta[c.id] ?? 0) + 1;
    extras.push({ tipo: "comodin", id: c.id, especial: c.especial });
  }
  const peso = (c: Carta) => (c.tipo === "pieza" ? 10 + nivel(c.rareza) : c.tipo === "comodin" ? (c.especial ? 2 : 1) : 0);
  const cartas = [...extras, ...piezas].sort((a, b) => peso(a) - peso(b));

  const m = mejorDe();
  const mejor: RarezaSobre = m ?? (extras.some(c => c.tipo === "comodin" && c.especial) ? "epica" : "rara");
  return { cartas, racha: nueva, mejor };
}

// ---------- Los tres sobres de cartas (Elías, 27 dic 2026) ----------
export type TipoCarta = "personaje" | "coleccionable";
export interface CartaPozo { id: string; rareza: Rareza }
export type Pozo = Record<TipoCarta, readonly CartaPozo[]>;
export type CartaSobre = Extract<Carta, { tipo: "personaje" | "coleccionable" | "comodin" | "monedas" }>;
export const RAREZAS: readonly Rareza[] = ["comun", "rara", "epica", "legendaria"];
export const nivelRareza = (r: Rareza) => RAREZAS.indexOf(r);
/** Un personaje y un coleccionable pueden llamarse igual: la carta se identifica con su tipo. */
export const claveCarta = (tipo: TipoCarta, id: string) => `${tipo}:${id}`;

/** Las de esa rareza o, si no quedan, las de la más cercana. */
const masCercana = <T,>(l: readonly T[], r: Rareza, de: (x: T) => Rareza) => {
  const lejos = (x: T) => Math.abs(nivelRareza(de(x)) - nivelRareza(r)), min = Math.min(...l.map(lejos));
  return l.filter(x => lejos(x) === min);
};
/** Tirada local (solo demostración). Mismas reglas que abrir_sobre_cartas en el servidor (083 y 087). */
export function tirarSobre(s: SobreAlv, pozo: Pozo, tengo: { cartas: Readonly<Record<string, number>>; comodines: Readonly<Record<string, number>> }, azar = Math.random) {
  const al = <T,>(l: readonly T[]) => l[Math.floor(azar() * l.length)]!;
  const cartas: CartaSobre[] = [], mias = { ...tengo.cartas }, comodines = { ...tengo.comodines }, tomadas = new Set<string>();
  let extra = 0;
  const total = RAREZAS.reduce((t, r) => t + s.pesos[r], 0);
  const plan = s.ranuras.map(ranura => {
    const tipo = ranura === "extra" ? (azar() < .5 ? "personaje" as const : "coleccionable" as const) : ranura;
    let t = azar() * total;
    return { tipo, rareza: RAREZAS.find(r => (t -= s.pesos[r]) < 0) ?? "legendaria" };
  });
  const sin = plan.filter(p => p.tipo !== "comodin"), pide = s.asegura;
  if (pide && !sin.some(p => nivelRareza(p.rareza) >= nivelRareza(pide))) al(sin).rareza = pide;
  for (const { tipo, rareza } of plan) {
    if (tipo === "comodin") {
      const c = al(masCercana(COMODINES.filter(x => !tomadas.has("comodin:" + x.id)), rareza, rarezaComodin));
      tomadas.add("comodin:" + c.id);
      if ((comodines[c.id] ?? 0) >= TOPE_COMODIN) { cartas.push({ tipo: "monedas", cantidad: MONEDAS_SI_TOPE, comodin: c.id }); extra += MONEDAS_SI_TOPE; }
      else { comodines[c.id] = (comodines[c.id] ?? 0) + 1; cartas.push({ tipo: "comodin", id: c.id, especial: c.especial }); }
      continue;
    }
    // Si a esa rareza no le quedan cartas, la más cercana.
    const libres = pozo[tipo].filter(c => !tomadas.has(claveCarta(tipo, c.id)));
    if (!libres.length) continue;
    const c = al(masCercana(libres, rareza, x => x.rareza)), k = claveCarta(tipo, c.id);
    tomadas.add(k); mias[k] = (mias[k] ?? 0) + 1;
    cartas.push({ tipo, id: c.id, rareza: c.rareza, cantidad: mias[k] });
  }
  return { cartas, mias, comodines, extra };
}
