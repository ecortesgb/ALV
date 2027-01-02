// Sección → personaje → variante → estilo (Elías, 31 dic 2026: «una hoja por personaje»: Spider-Man, Miles y Spider-Gwen son tres
// personajes de una misma sección). El estilo sale del guardarropa (formas.ts); aquí se dice qué variantes son del mismo personaje
// y qué personajes comparten sección.
// Cada variante sigue siendo un personaje aparte (su figura, su carta y sus poderes): esto solo las pone en la misma página.
// Lo usan el álbum y el selector, para que los dos enseñen lo mismo.
import { porPersonaje, type PersonajeConTrajes, type Tarjeta } from "./galeriaDatos";
import type { Id } from "./tipos";

interface Grupo { id: Id; nombre: string; /** [figura cualquiera de la variante, cómo se llama la variante]. La primera es la que representa al personaje. */ variantes: readonly (readonly [Id, string])[];
  /** Variantes que ya se sabe que vienen y todavía no tienen figura: salen en sombra. */ proximas?: readonly string[] }

const GRUPOS: readonly Grupo[] = [
  { id: "spider-man", nombre: "Spider-Man", variantes: [["spider-man", "Cómic"], ["spider-man-maguire", "Tobey Maguire"], ["spider-man-cientifico", "Andrew Garfield"], ["spider-man-holland", "Tom Holland"]] },
  { id: "iron-man", nombre: "Iron Man", variantes: [["iron-man", "Tony Stark"], ["iron-man-clasico", "Clásico"]] },
  { id: "ant-man", nombre: "Ant-Man", variantes: [["ant-man", "Cómic"], ["ant-man-pelicula", "Película"]] },
  { id: "avispa", nombre: "Avispa", variantes: [["avispa", "Cómic"], ["avispa-pelicula", "Película"]] },
  { id: "doctor-strange", nombre: "Doctor Strange", variantes: [["doctor-strange", "Cómic"], ["doctor-strange-pelicula", "Película"]] },
  { id: "drax", nombre: "Drax", variantes: [["drax", "Cómic"], ["drax-pelicula", "Película"]] },
  { id: "gamora", nombre: "Gamora", variantes: [["gamora", "Cómic"], ["gamora-pelicula", "Película"]] },
  { id: "hawkeye", nombre: "Hawkeye", variantes: [["hawkeye", "Cómic"], ["hawkeye-pelicula", "Película"]] },
  { id: "star-lord", nombre: "Star-Lord", variantes: [["star-lord-pelicula", "Película"], ["star-lord", "Cómic"]] },
  { id: "electro", nombre: "Electro", variantes: [["electro", "Cómic"], ["electro-pelicula", "Película"]] },
  { id: "mysterio", nombre: "Mysterio", variantes: [["mysterio", "Cómic"], ["mysterio-pelicula", "Película"]] },
  { id: "duende-verde", nombre: "Duende Verde", variantes: [["duende-verde", "Cómic"], ["duende-verde-pelicula", "Película"], ["duende-verde-ultimate", "Ultimate"]] },
  { id: "ciclope", nombre: "Cíclope", variantes: [["ciclope", "X-Men 97"], ["ciclope-doomsday", "Doomsday"]] },
  { id: "doctor-doom", nombre: "Doctor Doom", variantes: [["doctor-doom", "Cómic"], ["doctor-doom-doomsday", "Doomsday"]] },
  { id: "groot", nombre: "Groot", variantes: [["groot", "Cómic"], ["groot-adolescente", "Adolescente"]] },
  { id: "gambito", nombre: "Gambito", variantes: [["gambito", "Cómic"], ["gambito-pelicula", "Película"]] },
  { id: "wolverine", nombre: "Wolverine", variantes: [["wolverine", "Cómic"], ["wolverine-pelicula", "Película"]] },
  { id: "batman", nombre: "Batman", variantes: [["batman", "Cómic"], ["batman-pattinson", "The Batman"], ["batman-returns", "Batman Returns"]] },
  { id: "joker", nombre: "Joker", variantes: [["joker", "Cómic"], ["joker-caballero-oscuro", "El Caballero Oscuro"], ["joker-arthur", "Arthur Fleck"], ["joker-leto", "Escuadrón Suicida"]] },
  { id: "mujer-maravilla", nombre: "Mujer Maravilla", variantes: [["mujer-maravilla", "Moderna"], ["mujer-maravilla-clasica", "Clásica"]] },
];
export const GRUPOS_VARIANTES = GRUPOS;

/** Personajes distintos que van juntos: cada uno con su hoja, uno al lado del otro. */
export interface Seccion { id: Id; nombre: string; personajes: readonly Id[] }
export const SECCIONES: readonly Seccion[] = [
  { id: "spider-man", nombre: "Spider-Man", personajes: ["spider-man", "miles-morales", "spider-gwen"] },
  { id: "hulk", nombre: "Hulk", personajes: ["hulk", "she-hulk", "hulk-rojo"] },
];

export interface Variante extends PersonajeConTrajes { /** Cómo se llama dentro de su personaje («Miles Morales»). */ corto: string }
export interface Principal { id: Id; nombre: string; cara: Tarjeta; variantes: Variante[]; proximas: readonly string[]; /** Solo si comparte sección con otros. */ seccion: Seccion | null }

const seccionDe = (id: Id): Seccion | null => SECCIONES.find(s => s.personajes.includes(id)) ?? null;
/** Junta los personajes que son variantes del mismo. Quien no está en ningún grupo es un personaje con una sola variante. */
export function porPrincipal(gente: readonly PersonajeConTrajes[]): Principal[] {
  const de = (id: Id) => gente.find(p => p.trajes.some(x => x.t.id === id)), vistos = new Set<Id>(), grupo = new Map<Id, Principal>();
  for (const g of GRUPOS) {
    const variantes = g.variantes.flatMap(([id, corto]) => { const p = de(id); return p && !vistos.has(p.id) ? (vistos.add(p.id), [{ ...p, corto }]) : []; });
    if (!variantes.length) continue;
    const uno: Principal = { id: g.id, nombre: g.nombre, cara: variantes[0]!.cara, variantes, proximas: g.proximas ?? [], seccion: seccionDe(g.id) };
    for (const v of variantes) grupo.set(v.id, uno);
  }
  const fuera: Principal[] = gente.filter(p => !grupo.has(p.id)).map(p => ({ id: p.id, nombre: p.nombre, cara: p.cara, variantes: [{ ...p, corto: p.nombre }], proximas: [], seccion: seccionDe(p.id) }));
  fuera.push(...new Set(grupo.values()));
  const sagas = [...new Set(gente.map(p => p.cara.saga))];
  // Los de una sección van seguidos, en el lugar que le toca al nombre de la sección.
  const lugar = (p: Principal) => p.seccion?.nombre ?? p.nombre, en = (p: Principal) => p.seccion?.personajes.indexOf(p.id) ?? 0;
  return fuera.sort((a, b) => sagas.indexOf(a.cara.saga) - sagas.indexOf(b.cara.saga) || lugar(a).localeCompare(lugar(b), "es") || en(a) - en(b));
}
/** Todos los que se pueden elegir, ya agrupados. */
export const principales = (lista: readonly Tarjeta[]): Principal[] => porPrincipal(porPersonaje(lista));
export const figurasDe = (p: Principal): Tarjeta[] => p.variantes.flatMap(v => v.trajes.map(x => x.t));
/** El único lugar de una figura: su personaje, su variante y su estilo. El álbum y el selector preguntan aquí. */
export function lugarDe(l: readonly Principal[], id: Id): { principal: Principal; variante: Variante; estilo: Variante["trajes"][number] } | undefined {
  for (const principal of l) for (const variante of principal.variantes) { const estilo = variante.trajes.find(x => x.t.id === id); if (estilo) return { principal, variante, estilo }; }
}
export const principalDeFigura = (l: readonly Principal[], id: Id): Principal | undefined => lugarDe(l, id)?.principal;
/** Los que están en esta lista y comparten sección con él (él incluido); vacía si va solo. */
export const hermanosDe = (l: readonly Principal[], p: Principal): Principal[] => { const s = p.seccion, h = s ? s.personajes.flatMap(id => l.find(x => x.id === id) ?? []) : []; return h.length > 1 ? h : []; };
