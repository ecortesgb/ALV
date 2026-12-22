// Presentación de concursantes y armado de figuras en el lobby (diseño 2026-12-21, «Lobby que se arma y presentación»).
// Solo lógica pura y lo que cada aparato recuerda: quién ya se presentó en esta sala (localStorage, para toda la noche) y
// quién ya estaba en el lobby (sessionStorage, para que recargar o pasar de página no vuelva a armar a nadie).

/** Por jugador: 1.5 s; con 9 o más, 0.8 s. Foto final: 2 s por cada página de 8. Tope: 20 s. */
const MS_JUGADOR = 1500, MS_JUGADOR_MUCHOS = 800, MS_FOTO = 2000, TOPE_MS = 20000;

/** Los de la partida que todavía no se presentan en esta sala, en el orden de la partida. */
export function porPresentar(jugadores: readonly string[], ya: readonly string[]): string[] {
  const vistos = new Set(ya);
  return jugadores.filter(id => !vistos.has(id));
}

/** Cuánto dura la presentación de `n` personas, en milisegundos (0 si no hay nadie). */
export function duracionPresentacion(n: number): number {
  if (n <= 0) return 0;
  return Math.min(TOPE_MS, n * (n >= 9 ? MS_JUGADOR_MUCHOS : MS_JUGADOR) + MS_FOTO * Math.ceil(n / 8));
}

function leer(alm: Storage | undefined, clave: string): string[] {
  try {
    const v = JSON.parse(alm?.getItem(clave) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}
function guardar(alm: Storage | undefined, clave: string, ids: readonly string[]): void {
  try { alm?.setItem(clave, JSON.stringify(ids)); } catch { /* sin almacenamiento: no se recuerda */ }
}
const local = () => (typeof localStorage === "undefined" ? undefined : localStorage);
const sesion = () => (typeof sessionStorage === "undefined" ? undefined : sessionStorage);
const clavePresentados = (sala: string) => `alv-presentados-${sala}`;
const claveVistos = (sala: string) => `alv-lobby-vistos-${sala}`;
const CLAVE_ORDEN = "alv-presentados-salas", SALAS_RECORDADAS = 20;

/** Quiénes ya se presentaron en esta sala (en este aparato). */
export function leerPresentados(sala: string): string[] { return leer(local(), clavePresentados(sala)); }

/** Suma `ids` a los ya presentados de esta sala. */
export function marcarPresentados(sala: string, ids: readonly string[]): void {
  const alm = local(), antes = leerPresentados(sala);
  guardar(alm, clavePresentados(sala), [...antes, ...porPresentar(ids, antes)]);
  // Cada noche abre una sala nueva: solo se recuerdan las últimas SALAS_RECORDADAS (la de ahora al final).
  const orden = [...leer(alm, CLAVE_ORDEN).filter(x => x !== sala), sala];
  orden.splice(0, Math.max(0, orden.length - SALAS_RECORDADAS)).forEach(viejo => { try { alm?.removeItem(clavePresentados(viejo)); } catch { /* nada */ } });
  guardar(alm, CLAVE_ORDEN, orden);
}

/**
 * Quiénes acaban de llegar al lobby (se arman desde cero en su cabina). La primera vez que este aparato ve la sala no hay
 * llegadas: los que ya estaban aparecen como siempre. Después, cada id nuevo cuenta una sola vez.
 */
export function llegadasNuevas(sala: string, ids: readonly string[]): Set<string> {
  const alm = sesion(), clave = claveVistos(sala);
  let primera = true;
  try { primera = alm?.getItem(clave) == null; } catch { /* sin almacenamiento */ }
  const antes = leer(alm, clave);
  const nuevos = primera ? [] : porPresentar(ids, antes);
  guardar(alm, clave, [...antes, ...porPresentar(ids, antes)]);
  return new Set(nuevos);
}

/** Cuánto dura la marca de «acaba de llegar» (lo que tarda la escena en recibirla, también con el doble cálculo de React). */
const VIGENCIA_LLEGADA_MS = 3000;
const llegadasVistas = new Map<string, { r: Set<string>; t: number }>();
/**
 * `llegadasNuevas` una sola vez por sala y lista, y solo vigente unos segundos: el lobby ancho y el carrusel leen lo mismo,
 * y pasar de página, volver de un juego o girar el celular (misma lista, más tarde) ya no arma a nadie. Con la lista
 * vacía (la TV aún carga a los miembros) no cuenta como la primera vez.
 */
export function llegadasRecientes(sala: string, ids: readonly string[], ahora = Date.now()): Set<string> {
  if (!ids.length) return new Set();
  const k = sala + "#" + ids.join("|");
  const v = llegadasVistas.get(k);
  if (v) return ahora - v.t <= VIGENCIA_LLEGADA_MS ? v.r : new Set();
  const r = llegadasNuevas(sala, ids);
  llegadasVistas.set(k, { r, t: ahora });
  if (llegadasVistas.size > 64) llegadasVistas.delete(llegadasVistas.keys().next().value!);
  return r;
}

/** A quiénes presentar, decidido una sola vez por sala (`sala: null` = todavía no se sabe la sala). */
export type DecisionPresentacion = { sala: string | null; ids: string[] };
/**
 * La TV recién abierta recibe la partida antes que la sala: sin sala no se decide; en cuanto llega, se decide una vez
 * (después ya no: al empezar se marcan como presentados y volver a decidir daría «a nadie»).
 */
export function decidirPresentacion(previa: DecisionPresentacion | null, sala: string | undefined, todos: readonly string[]): DecisionPresentacion {
  if (previa && previa.sala !== null) return previa;
  if (!sala) return previa ?? { sala: null, ids: [] };
  return { sala, ids: porPresentar(todos, leerPresentados(sala)) };
}
