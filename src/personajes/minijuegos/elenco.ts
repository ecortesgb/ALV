// Quién sale en la portada de ALV y qué hace (Elías, 24 dic 2026). Tu personaje va al centro; los demás hacen algo suyo y
// ninguno repite al tuyo. En una pantalla parada caben menos.
export type Papel = "martillo" | "colgado" | "gigante";
export interface Actor { papel: Papel; ids: string[] }
/** Cada papel con sus personajes por orden de gusto; el gigante son dos: antes y después. `es`: héroe que ya está si es el tuyo. */
const PAPELES: { papel: Papel; opciones: string[][]; es: RegExp }[] = [
  { papel: "martillo", opciones: [["thor-minifig"], ["thor"]], es: /^thor/ },
  { papel: "colgado", opciones: [["spider-man-minifig"], ["spider-man"], ["superior-spider-man"]], es: /spider-man|peter-parker/ },
  { papel: "gigante", opciones: [["bruce-banner", "hulk"]], es: /^(hulk|bruce-banner)/ },
];
/** El que sale al centro si todavía no tienes personaje. */
const SUPLENTES = ["iron-man", "batman", "sonic"];

export function elegirElenco(hay: (id: string) => boolean, mio: string | null, parada: boolean): { centro: string | null; actores: Actor[] } {
  const centro = mio && hay(mio) ? mio : SUPLENTES.find(hay) ?? null;
  const actores = PAPELES.filter(p => !(centro && p.es.test(centro)))
    .flatMap(p => { const ids = p.opciones.find(o => o.every(hay)); return ids ? [{ papel: p.papel, ids }] : []; });
  return { centro, actores: actores.slice(0, parada ? 2 : 3) };
}
