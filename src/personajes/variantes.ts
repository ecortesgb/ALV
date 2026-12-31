// Personaje → variante → estilo (Elías, 31 dic 2026: «todos los Spider-Man en una misma sección, como variantes agrupadas, más
// los estilos individuales de cada una»). El estilo sale del guardarropa (formas.ts); aquí solo se dice qué variantes van juntas.
// Cada variante sigue siendo un personaje aparte (su figura, su carta y sus poderes): esto solo las pone en la misma página.
// Lo usan el álbum y el selector, para que los dos enseñen lo mismo.
import { porPersonaje, type PersonajeConTrajes, type Tarjeta } from "./galeriaDatos";
import type { Id } from "./tipos";

interface Grupo { id: Id; nombre: string; /** [figura cualquiera de la variante, cómo se llama la variante]. La primera es la que representa al personaje. */ variantes: readonly (readonly [Id, string])[];
  /** Variantes que ya se sabe que vienen y todavía no tienen figura: salen en sombra. */ proximas?: readonly string[] }

const GRUPOS: readonly Grupo[] = [
  { id: "spider-man", nombre: "Spider-Man", variantes: [["spider-man", "Peter Parker"], ["miles-morales", "Miles Morales"], ["spider-gwen", "Spider-Gwen"]], proximas: ["Tobey Maguire", "Andrew Garfield", "Tom Holland"] },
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
  { id: "hulk", nombre: "Hulk", variantes: [["hulk", "Bruce Banner"], ["hulk-rojo", "Hulk Rojo"], ["she-hulk", "She-Hulk"]] },
  { id: "batman", nombre: "Batman", variantes: [["batman", "Cómic"], ["batman-pattinson", "The Batman"], ["batman-returns", "Batman Returns"]] },
  { id: "joker", nombre: "Joker", variantes: [["joker", "Cómic"], ["joker-caballero-oscuro", "El Caballero Oscuro"], ["joker-arthur", "Arthur Fleck"], ["joker-leto", "Escuadrón Suicida"]] },
  { id: "mujer-maravilla", nombre: "Mujer Maravilla", variantes: [["mujer-maravilla", "Moderna"], ["mujer-maravilla-clasica", "Clásica"]] },
];
export const GRUPOS_VARIANTES = GRUPOS;

export interface Variante extends PersonajeConTrajes { /** Cómo se llama dentro de su personaje («Miles Morales»). */ corto: string }
export interface Principal { id: Id; nombre: string; cara: Tarjeta; variantes: Variante[]; proximas: readonly string[] }

/** Junta los personajes que son variantes del mismo. Quien no está en ningún grupo es un personaje con una sola variante. */
export function porPrincipal(gente: readonly PersonajeConTrajes[]): Principal[] {
  const de = (id: Id) => gente.find(p => p.trajes.some(x => x.t.id === id)), vistos = new Set<Id>(), grupo = new Map<Id, Principal>();
  for (const g of GRUPOS) {
    const variantes = g.variantes.flatMap(([id, corto]) => { const p = de(id); return p && !vistos.has(p.id) ? (vistos.add(p.id), [{ ...p, corto }]) : []; });
    if (!variantes.length) continue;
    const uno: Principal = { id: g.id, nombre: g.nombre, cara: variantes[0]!.cara, variantes, proximas: g.proximas ?? [] };
    for (const v of variantes) grupo.set(v.id, uno);
  }
  const fuera: Principal[] = gente.filter(p => !grupo.has(p.id)).map(p => ({ id: p.id, nombre: p.nombre, cara: p.cara, variantes: [{ ...p, corto: p.nombre }], proximas: [] }));
  fuera.push(...new Set(grupo.values()));
  const sagas = [...new Set(gente.map(p => p.cara.saga))];
  return fuera.sort((a, b) => sagas.indexOf(a.cara.saga) - sagas.indexOf(b.cara.saga) || a.nombre.localeCompare(b.nombre, "es"));
}
/** Todos los que se pueden elegir, ya agrupados. */
export const principales = (lista: readonly Tarjeta[]): Principal[] => porPrincipal(porPersonaje(lista));
export const figurasDe = (p: Principal): Tarjeta[] => p.variantes.flatMap(v => v.trajes.map(x => x.t));
export const principalDeFigura = (l: readonly Principal[], id: Id): Principal | undefined => l.find(p => p.variantes.some(v => v.trajes.some(x => x.t.id === id)));
