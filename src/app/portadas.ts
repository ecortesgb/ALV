// Portadas con los personajes del almacén privado (Elías, 26 dic 2026): quien tiene acceso las ve; los demás ven la pública, con un
// héroe original. Las dos comparten nombre («juegos/trivia.webp»); el índice privado dice cuáles existen.
const VALIDA = /^(juegos|party|retos|categorias|cartas|sobres|personajes|cartas2)\/[a-z0-9-]{1,40}\.webp$/;
let base = "", hay: ReadonlySet<string> = new Set(), version = 0;
const oyentes = new Set<() => void>();

/** Lo que trae el índice no es confiable: solo nombres con la forma esperada. */
export const portadasValidas = (x: unknown): string[] => (Array.isArray(x) ? x.filter((n): n is string => typeof n === "string" && VALIDA.test(n)).slice(0, 2000) : []);

export function ponerPortadas(p: { base: string; nombres: readonly string[] } | null) {
  base = p?.base ?? ""; hay = new Set(p?.nombres ?? []); version++;
  oyentes.forEach(f => f());
}
/** Dirección de la portada privada, o null si no hay para ese nombre. */
export const portadaPrivada = (nombre: string): string | null => (hay.has(nombre) ? base + nombre : null);
/** Tarjeta ilustrada de un personaje (con su nombre ya en la imagen), o null. La foto de su ficha no trae fondo y es otra cosa. */
export const artePersonaje = (id: string): string | null => portadaPrivada(`personajes/${id}.webp`);
/** Carta v2 de una figura: escenario, marco y figura, sin letras. Solo si están las tres piezas (la imagen y las máscaras de fondo y marco). */
export function arteCartaV2(id: string): { arte: string; fondo: string; marco: string } | null {
  const [arte, fondo, marco] = ["", "-f", "-m"].map(x => portadaPrivada(`cartas2/${id}${x}.webp`));
  return arte && fondo && marco ? { arte, fondo, marco } : null;
}
/** Emblema de una categoría para la carta v2. */
export const emblemaCategoria = (id: string): string | null => portadaPrivada(`cartas2/cat-${id}.webp`);
/** Portada de una saga para el selector: escenario y tres personajes, sin logo (lo pone la losa). */
export const portadaSaga = (id: string): string | null => portadaPrivada(`personajes/saga-${id}.webp`);
/** Carta completa de un comodín (con su nombre y lo que hace ya en la imagen), o null. */
export const arteComodin = (id: string): string | null => portadaPrivada(`cartas/comodin-${id}.webp`);
/** Máscara de su brillo por rareza: lo que no es figura, nombre ni logo. */
export const brilloPersonaje = (id: string): string | null => portadaPrivada(`personajes/${id}-brillo.webp`);
/** Lo mismo para la carta de un comodín. */
export const brilloComodin = (id: string): string | null => portadaPrivada(`cartas/comodin-${id}-brillo.webp`);
/** onError de una tarjeta: la vuelve a pedir hasta dos veces (una lista larga con mala señal pierde algunas). */
export function reintentarFoto(e: { currentTarget: HTMLImageElement }) {
  const i = e.currentTarget, n = Number(i.dataset.intento ?? 0) + 1;
  if (n < 3) { i.dataset.intento = String(n); setTimeout(() => { i.src = i.src; }, n * 700); }
}
/** Una que no bajó se deja de ofrecer. Devuelve el nombre, para poner la pública. */
export function fallaPortada(src: string): string | null {
  if (!base || !src.startsWith(base)) return null;
  const nombre = src.slice(base.length); if (!hay.has(nombre)) return null;
  hay = new Set([...hay].filter(n => n !== nombre));
  return nombre;
}
export const versionPortadas = () => version;
export const suscribirPortadas = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
