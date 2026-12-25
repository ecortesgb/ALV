import { COPA_NAVIDENA, RETOS_FIESTA, retoFiesta } from "../../content/fiestaVivo";
import { crearFiesta, puntosFiesta, type Fiesta, type Tanda } from "../../engine/fiestaVivo";

export interface EstadoFiesta {
  nombres: string[];
  retos: string[];
  premios: string;
  paso: 1 | 2;
  f: Fiesta | null;
  podio: string[];
  usados: number[];
  sorpresa: string;
  fraseFinal: string;
}
export const nuevaFiesta = (): EstadoFiesta => ({
  nombres: ["", ""], retos: [...COPA_NAVIDENA], paso: 1,
  premios: "Dulces\nRegalo sorpresa\nVale por elegir el próximo juego",
  f: null, podio: [], usados: [], sorpresa: "", fraseFinal: "",
});
/** Los del lobby, en su orden y sin nombres repetidos (el segundo «Ana» queda «Ana 2»). */
export function genteDelLobby<T extends { nombre: string }>(miembros: readonly T[]): T[] {
  const vistos = new Set<string>();
  return miembros.slice(0, 14).map((m, i) => {
    const base = m.nombre.trim().slice(0, 20) || `Jugador ${i + 1}`; let nombre = base;
    for (let k = 2; vistos.has(nombre.toLowerCase()); k++) nombre = `${base} ${k}`;
    vistos.add(nombre.toLowerCase()); return { ...m, nombre };
  });
}
export const premiosFiesta = (texto: string) => texto.split("\n").map(p => p.trim()).filter(Boolean);
export const claveFiesta = (codigo: string) => "alv-fiesta-vivo-v2:" + codigo;
const objeto = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const lista = (x: unknown): x is string[] => Array.isArray(x) && x.every(v => typeof v === "string");
const distintos = (x: readonly unknown[]) => new Set(x).size === x.length;
const finito = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const entero = (x: unknown): x is number => finito(x) && Number.isInteger(x);
const fases = ["preparar", "cuenta", "jugar", "pausa", "resultado", "podio", "final"];

function validarTanda(x: unknown, reto: string, ids: string[]): Tanda | null {
  if (!objeto(x) || !(retoFiesta(reto)!.formas as readonly unknown[]).includes(x.forma) || !Array.isArray(x.lados) || !x.lados.every(lista) || !Array.isArray(x.pasan) || !x.pasan.every(lista) ||
      !entero(x.i) || !entero(x.vuelta) || x.vuelta < 1 || x.vuelta > 5 || !Array.isArray(x.fuera) || !objeto(x.marcas) || !(x.usado === null || finito(x.usado))) return null;
  const lados = x.lados as string[][], pasan = x.pasan as string[][], todos = lados.flat();
  if (!lados.length || lados.some(l => !l.length) || !distintos(todos) || [...todos, ...pasan.flat()].some(id => !ids.includes(id))) return null;
  if (!x.fuera.every(e => objeto(e) && ids.includes(e.id as string) && entero(e.vuelta))) return null;
  if (!Object.entries(x.marcas).every(([id, v]) => ids.includes(id) && (v === null || finito(v)))) return null;
  return x as unknown as Tanda;
}
function validarPartida(x: unknown, ahora: number): Fiesta | null {
  if (!objeto(x) || !Array.isArray(x.jugadores) || !lista(x.retos) || !distintos(x.retos) || !x.retos.length || !x.retos.every(id => retoFiesta(id)) ||
      !entero(x.ronda) || x.ronda >= x.retos.length || typeof x.fase !== "string" || !fases.includes(x.fase) || !finito(x.hasta) || !finito(x.restante) ||
      !objeto(x.ajustes) || !objeto(x.puntos) || !Array.isArray(x.resultados)) return null;
  if (!x.jugadores.every((j, i) => objeto(j) && j.id === String(i + 1) && typeof j.nombre === "string" && j.nombre === j.nombre.trim() && j.nombre.length <= 24)) return null;
  let base: Fiesta;
  try { base = crearFiesta(x.jugadores.map(j => j.nombre), x.retos, RETOS_FIESTA); }
  catch { return null; }
  const ids = base.jugadores.map(j => j.id), acabo = x.fase === "final" || x.fase === "podio";
  if (x.resultados.length !== x.ronda + (acabo ? 1 : 0) || (x.fase === "final") !== (acabo && x.ronda === base.retos.length - 1)) return null;
  for (const r of x.resultados) if (!Array.isArray(r) || r.length > 3 || !r.every(lista) || !distintos(r.flat()) || r.flat().some(id => !ids.includes(id))) return null;
  if (!Object.entries(x.ajustes).every(([id, v]) => ids.includes(id) && Number.isInteger(v) && Math.abs(v as number) <= 99)) return null;
  const tanda = validarTanda(x.tanda, base.retos[x.ronda]!, ids); if (!tanda) return null;
  const f: Fiesta = { ...base, ronda: x.ronda, fase: x.fase as Fiesta["fase"], hasta: x.hasta, restante: x.restante, resultados: x.resultados as string[][][], ajustes: x.ajustes as Record<string, number>, tanda };
  f.puntos = puntosFiesta(f);
  const leidos = x.puntos; if (ids.some(id => leidos[id] !== f.puntos[id])) return null;
  if (!acabo && tanda.i * (tanda.forma === "duelo" ? 2 : 1) >= tanda.lados.length) return null;
  const duracion = base.duraciones[base.retos[x.ronda]!]! * 1000;
  // Si el reloj venció mientras la página estuvo cerrada, repetir solo ese turno.
  if (f.fase === "jugar" && f.hasta <= ahora) return { ...f, fase: "preparar", hasta: 0, restante: 0 };
  // Nunca reanudar un cronómetro sin que el anfitrión lo solicite.
  if (f.fase === "jugar" || f.fase === "cuenta") return { ...f, fase: "pausa", restante: f.fase === "cuenta" ? duracion : Math.min(duracion, Math.max(0, f.hasta - ahora)) };
  return f.fase === "pausa" && f.restante > duracion ? null : f;
}

/** Un dato incompleto o alterado no debe recuperar una copa inconsistente. */
export function recuperarFiesta(raw: string | null, ahora = Date.now()): EstadoFiesta {
  try {
    const x: unknown = JSON.parse(raw ?? "null");
    if (!objeto(x) || !lista(x.nombres) || x.nombres.length < 2 || x.nombres.length > 14 ||
        x.nombres.some(n => n.length > 24) || !lista(x.retos) || !distintos(x.retos) ||
        x.retos.some(id => !retoFiesta(id)) || typeof x.premios !== "string" || x.premios.length > 1500 ||
        (x.paso !== 1 && x.paso !== 2) || !lista(x.podio) ||
        !Array.isArray(x.usados) || !x.usados.every(entero) || !distintos(x.usados) ||
        typeof x.sorpresa !== "string" || typeof x.fraseFinal !== "string") return nuevaFiesta();
    const premios = premiosFiesta(x.premios);
    if (x.usados.some(i => i >= premios.length)) return nuevaFiesta();
    const f = x.f === null ? null : validarPartida(x.f, ahora);
    if (x.f !== null && !f) return nuevaFiesta();
    const ids = f?.jugadores.map(j => j.id) ?? [];
    if (x.podio.length > 3 || !distintos(x.podio) || x.podio.some(id => !ids.includes(id))) return nuevaFiesta();
    if (f && (f.retos.length > 1 && JSON.stringify(f.retos) !== JSON.stringify(x.retos) || JSON.stringify(f.jugadores.map(j => j.nombre)) !== JSON.stringify(x.nombres.map(n => n.trim()).filter(Boolean)))) return nuevaFiesta();
    return { nombres: x.nombres, retos: x.retos, premios: x.premios, paso: x.paso, f,
      podio: x.podio, usados: x.usados, sorpresa: x.sorpresa, fraseFinal: x.fraseFinal };
  } catch { return nuevaFiesta(); }
}
