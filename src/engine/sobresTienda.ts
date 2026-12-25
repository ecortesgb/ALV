// Tirada de un sobre de la tienda nueva (Maestro v1.48). Pura: recibe el azar y lo que ya tienes.
// En la nube la tirada la hace el servidor; esta función es la referencia que el SQL debe imitar
// y es la que usa la demostración sin nube.
import type { Azar } from "./azar";
import { COMODINES, GARANTIA, PROB_CUALQUIERA, sobreAlvPorId, MONEDAS_SI_TOPE, TOPE_COMODIN, piezasDeSobre, type RarezaSobre, type Sobre } from "../content/tienda";

export const ORDEN: RarezaSobre[] = ["rara", "epica", "legendaria"];
const nivel = (r: RarezaSobre) => ORDEN.indexOf(r);

export type Carta =
  | { tipo: "pieza"; id: string; rareza: RarezaSobre }
  | { tipo: "comodin"; id: string; especial: boolean }
  | { tipo: "personaje"; id: string; rareza: RarezaSobre }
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

import type { PersonajeEnVenta } from "../content/personajesTienda";
type CartaAlvDemo = Extract<Carta, { tipo: "personaje" | "comodin" | "monedas" }>;
const nivelR = (r: string) => ORDEN.indexOf(r as RarezaSobre);
/** Tirada local (solo demostración). Mismas reglas que abrir_sobre_alv en el servidor. */
export function tirarAlv(id: string, d: { comodines: Readonly<Record<string, number>>; personajes: readonly string[] }, personajes: readonly PersonajeEnVenta[], azar = Math.random): { cartas: CartaAlvDemo[]; comodines: Record<string, number>; extra: number } {
  const s = sobreAlvPorId(id)!;
  const tomados = new Set<string>(), comodines = { ...d.comodines }, cartas: CartaAlvDemo[] = [];
  let mejor = -1, extra = 0;
  const elegir = <T extends { id: string; rareza: string }>(lista: T[], rar: string) => {
    if (!lista.length) return null;
    const dist = (x: T) => Math.abs(nivelR(x.rareza) - nivelR(rar));
    const min = Math.min(...lista.map(dist)), mejores = lista.filter(x => dist(x) === min);
    return mejores[Math.floor(azar() * mejores.length)]!;
  };
  s.ranuras.forEach((ranura, k) => {
    let tipo: string = ranura;
    if (tipo === "cualquiera") { const t = azar(); tipo = t < PROB_CUALQUIERA.personaje ? "personaje" : "comodin"; }
    const total = s.pesos.rara + s.pesos.epica + s.pesos.legendaria;
    let t = azar() * total;
    let rar = t < s.pesos.rara ? "rara" : (t -= s.pesos.rara) < s.pesos.epica ? "epica" : "legendaria";
    if (s.minimo && k === s.ranuras.length - 1 && mejor < nivelR(s.minimo) && nivelR(rar) < nivelR(s.minimo)) rar = s.minimo;
    let hecho = false;
    if (tipo === "personaje") {
      const x = elegir(personajes.filter(p => !tomados.has(p.id) && !d.personajes.includes(p.id)), rar);
      if (x) { cartas.push({ tipo: "personaje", id: x.id, rareza: x.rareza }); tomados.add(x.id); mejor = Math.max(mejor, nivelR(x.rareza)); hecho = true; }
      else tipo = "comodin";
    }
    if (!hecho) {
      const c = COMODINES[Math.floor(azar() * COMODINES.length)]!;
      if ((comodines[c.id] ?? 0) >= TOPE_COMODIN) { cartas.push({ tipo: "monedas", cantidad: MONEDAS_SI_TOPE, comodin: c.id }); extra += MONEDAS_SI_TOPE; }
      else { comodines[c.id] = (comodines[c.id] ?? 0) + 1; cartas.push({ tipo: "comodin", id: c.id, especial: c.especial }); }
      mejor = Math.max(mejor, 0);
    }
  });
  return { cartas, comodines, extra };
}
