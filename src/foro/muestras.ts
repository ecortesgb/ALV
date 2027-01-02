// Lo que el menú le enseña al escenario, ya dibujado (pantallas/azotea/MuestrasMenu.tsx lo prepara): los retratos de tus
// figuras en el vestidor, tus cartas, el podio de tus amigos y tus logros. Sin datos, ese lugar se ve vacío: nada se inventa.
export interface Muestras {
  retratos: readonly string[];
  /** Tus mejores cartas, de frente. */
  cartas: readonly HTMLCanvasElement[];
  /** Los tres primeros, en orden. */
  podio: readonly { nombre: string; puntos: number; yo: boolean }[];
  /** Cuadros de la galería con el color de su rareza. */
  cuadros: readonly { lienzo: HTMLCanvasElement; color: string; ganado: boolean }[];
}
export const muestras: Muestras & { version: number } = { retratos: [], cartas: [], podio: [], cuadros: [], version: 0 };
const firmas: Partial<Record<keyof Muestras, string>> = {};
/** ¿Ya está colgado justo esto? Así no se vuelve a dibujar lo mismo. */
export const yaCuelga = (k: keyof Muestras, firma: string) => firmas[k] === firma;
export function colgar<K extends keyof Muestras>(k: K, firma: string, v: Muestras[K]) { if (yaCuelga(k, firma)) return; firmas[k] = firma; (muestras as Muestras)[k] = v; muestras.version++; }
export const colgarRetratos = (r: readonly string[]) => colgar("retratos", r.join(), r);
