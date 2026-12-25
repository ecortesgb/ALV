import { COPA_NAVIDENA, RETOS_FIESTA, retoFiesta } from "../../content/fiestaVivo";
import { crearFiesta, type Fiesta } from "../../engine/fiestaVivo";

export interface EstadoFiesta {
  nombres: string[];
  retos: string[];
  premios: string;
  paso: 1 | 2;
  f: Fiesta | null;
  podio: string[];
  orden: string[];
  usados: number[];
  sorpresa: string;
  fraseFinal: string;
}
export const nuevaFiesta = (): EstadoFiesta => ({
  nombres: ["", ""], retos: [...COPA_NAVIDENA], paso: 1,
  premios: "Dulces\nRegalo sorpresa\nVale por elegir el próximo juego",
  f: null, podio: [], orden: [], usados: [], sorpresa: "", fraseFinal: "",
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
export const claveFiesta = (codigo: string) => "alv-fiesta-vivo-v1:" + codigo;
const objeto = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const lista = (x: unknown): x is string[] => Array.isArray(x) && x.every(v => typeof v === "string");
const distintos = (x: readonly unknown[]) => new Set(x).size === x.length;
const finito = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const entero = (x: unknown): x is number => finito(x) && Number.isInteger(x);
const fases = ["preparar", "cuenta", "jugar", "pausa", "resultado", "final"];

function validarPartida(x: unknown, ahora: number): Fiesta | null {
  if (!objeto(x) || !Array.isArray(x.jugadores) || !lista(x.retos) ||
      !distintos(x.retos) || !x.retos.length || !x.retos.every(id => retoFiesta(id)) ||
      !entero(x.ronda) || x.ronda >= x.retos.length || typeof x.fase !== "string" ||
      !fases.includes(x.fase) || !finito(x.hasta) || !finito(x.restante) ||
      !objeto(x.duraciones) || !objeto(x.puntos) || !Array.isArray(x.resultados)) return null;
  if (x.jugadores.length < 2 || x.jugadores.length > 14 ||
      !x.jugadores.every((j, i) => objeto(j) && j.id === String(i + 1) &&
        typeof j.nombre === "string" && j.nombre === j.nombre.trim() && j.nombre.length <= 24)) return null;
  let base: Fiesta;
  try { base = crearFiesta(x.jugadores.map(j => j.nombre), x.retos, RETOS_FIESTA); }
  catch { return null; }
  const ids = base.jugadores.map(j => j.id);
  const n = x.fase === "final" ? base.retos.length : x.ronda;
  if (x.resultados.length !== n || (x.fase === "final" && x.ronda !== base.retos.length - 1) ||
      Object.keys(x.duraciones).length !== base.retos.length || Object.keys(x.puntos).length !== ids.length) return null;
  const duraciones = x.duraciones;
  if (base.retos.some(id => duraciones[id] !== base.duraciones[id])) return null;
  const puntos = { ...base.puntos };
  for (const r of x.resultados) {
    if (!lista(r) || r.length > 3 || !distintos(r) || r.some(id => !ids.includes(id))) return null;
    r.forEach((id, i) => { puntos[id] = puntos[id]! + 3 - i; });
  }
  const leidos = x.puntos;
  if (ids.some(id => leidos[id] !== puntos[id])) return null;
  const duracion = base.duraciones[base.retos[x.ronda]!]! * 1000;
  if (x.restante > RETOS_FIESTA.reduce((m,r) => Math.max(m, r.segundos * 1000), 0)) return null;
  const f: Fiesta = { ...base, ronda: x.ronda, fase: x.fase as Fiesta["fase"],
    hasta: x.hasta, restante: x.restante, puntos, resultados: x.resultados as string[][] };
  // Si el reloj venció mientras la página estuvo cerrada, repetir solo esa ronda.
  if (f.fase === "jugar" && f.hasta <= ahora) return { ...f, fase: "preparar", hasta: 0, restante: 0 };
  // Nunca reanudar un cronómetro sin que el anfitrión lo solicite.
  if (f.fase === "jugar" || f.fase === "cuenta") return {
    ...f, fase: "pausa", restante: f.fase === "cuenta" ? duracion : Math.min(duracion, Math.max(0, f.hasta - ahora)),
  };
  if (f.fase === "pausa" && f.restante > duracion) return null;
  return f;
}

/** Un dato incompleto o alterado no debe recuperar una copa inconsistente. */
export function recuperarFiesta(raw: string | null, ahora = Date.now()): EstadoFiesta {
  try {
    const x: unknown = JSON.parse(raw ?? "null");
    if (!objeto(x) || !lista(x.nombres) || x.nombres.length < 2 || x.nombres.length > 14 ||
        x.nombres.some(n => n.length > 24) || !lista(x.retos) || !distintos(x.retos) ||
        x.retos.some(id => !retoFiesta(id)) || typeof x.premios !== "string" || x.premios.length > 1500 ||
        (x.paso !== 1 && x.paso !== 2) || !lista(x.podio) || !lista(x.orden) ||
        !Array.isArray(x.usados) || !x.usados.every(entero) || !distintos(x.usados) ||
        typeof x.sorpresa !== "string" || typeof x.fraseFinal !== "string") return nuevaFiesta();
    const premios = premiosFiesta(x.premios);
    if (x.usados.some(i => i >= premios.length)) return nuevaFiesta();
    const f = x.f === null ? null : validarPartida(x.f, ahora);
    if (x.f !== null && !f) return nuevaFiesta();
    const ids = f?.jugadores.map(j => j.id) ?? [];
    if (x.podio.length > 3 || !distintos(x.podio) || x.podio.some(id => !ids.includes(id)) ||
        !distintos(x.orden) || x.orden.some(id => !ids.includes(id)) ||
        (x.orden.length !== 0 && x.orden.length !== ids.length)) return nuevaFiesta();
    if (f && (JSON.stringify(f.retos) !== JSON.stringify(x.retos) ||
      JSON.stringify(f.jugadores.map(j => j.nombre)) !== JSON.stringify(x.nombres.map(n => n.trim()).filter(Boolean)))) return nuevaFiesta();
    return { nombres: x.nombres, retos: x.retos, premios: x.premios, paso: x.paso, f,
      podio: x.podio, orden: x.orden, usados: x.usados, sorpresa: x.sorpresa, fraseFinal: x.fraseFinal };
  } catch { return nuevaFiesta(); }
}
