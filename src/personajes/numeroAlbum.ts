// Número de colección que se ve (Elías, 31 dic 2026): el lugar de la carta en el álbum, del 1 al total. No es fijo: si entra una carta
// nueva en su saga, las demás se recorren. Por eso no se guarda ni se estampa en la imagen. El permanente sigue en content/numerosPersonajes.ts.
import { cartaDe } from "./formas";
import type { Tarjeta } from "./galeriaDatos";
import { subsagaDe, subsagasCon } from "./subsagas";
import type { Id } from "./tipos";
import { figurasDe, principales, type Principal } from "./variantes";

/** Los personajes en el orden del álbum: saga por saga y, dentro, grupo por grupo. El álbum y el selector usan este mismo. */
export function ordenAlbum(gente: readonly Principal[]): Principal[] {
  return [...new Set(gente.map(p => p.cara.saga))].flatMap(saga => {
    const suyos = gente.filter(p => p.cara.saga === saga), subs = subsagasCon(saga, suyos.map(p => p.cara.id)), orden = (p: Principal) => subs.findIndex(s => s.id === subsagaDe(p.cara.id, saga)?.id);
    return suyos.sort((a, b) => orden(a) - orden(b));
  });
}
/** Carta → su número. Los estilos de una misma carta comparten el suyo. */
export function numerosDe(lista: readonly Tarjeta[]): Map<Id, number> {
  const n = new Map<Id, number>();
  for (const t of ordenAlbum(principales(lista)).flatMap(figurasDe)) { const c = cartaDe(t.id); if (!n.has(c)) n.set(c, n.size + 1); }
  return n;
}

let numeros: ReadonlyMap<Id, number> = new Map();
/** Se llama una vez, al cargar el catálogo, con todos los personajes que salen en el álbum. */
export const fijarNumeros = (lista: readonly Tarjeta[]) => { numeros = numerosDe(lista); };
/** El número de la carta de esta figura, o undefined si todavía no hay catálogo o no sale en el álbum. */
export const numeroAlbum = (id: Id): number | undefined => numeros.get(cartaDe(id));
export const totalAlbum = (): number => numeros.size;
export const tresCifras = (n: number): string => String(n).padStart(3, "0");
