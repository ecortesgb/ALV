// Dónde va en el álbum cada carta que no es de personaje (Elías, 31 dic 2026: «todas las cartas estarán combinadas»): junto a su dueño,
// en la sección de él. Un arte de grupo va al final de su sección. Lo que no es de ninguna saga va en «Otros mundos». Datos puros.
import { especialDe } from "./especiales";

/** Saga, sección y, si es de alguien, junto a quién. */
export interface Sitio { saga: string; sub?: string; junto?: string }
/** El apartado de lo que no tiene saga; «comodines» es la liga guardada. */
export const SIN_SAGA = "comodines";
const en = (saga: string, sub?: string, junto?: string): Sitio => ({ saga, sub, junto });
const M = (sub: string, junto?: string) => en("marvel", sub, junto), DC = (sub: string, junto?: string) => en("dc", sub, junto), SW = (sub: string, junto?: string) => en("star-wars", sub, junto);

const ARTES: Readonly<Record<string, Sitio>> = {
  "spider-man-debut": M("mundo-aracnido", "spider-man"), "amazing-spider-man": M("mundo-aracnido", "spider-man"), "amazing-fantasy": M("mundo-aracnido", "spider-man"), "hulk-340": M("avengers", "hulk"), "x-men-1": M("x-men"), "civil-war-7": M("avengers", "iron-man"),
  "infinity-gauntlet": M("villanos-marvel", "thanos"), "vengadores-unidos": M("avengers"), endgame: M("avengers"), "civil-war": M("avengers", "capitan-america"), "guardianes-2": M("guardianes"), "moon-knight": M("otros", "moon-knight"),
  "doomsday-grupo": M("avengers"), "doomsday-doom": M("villanos-marvel", "doctor-doom"), "batman-regreso": DC("gotham", "batman"), "action-comics": DC("liga-justicia", "superman"), "the-batman": DC("gotham", "batman"),
  "star-wars-esperanza": SW("jedi", "luke-skywalker"), "harry-potter-reliquias": en("harry-potter", "gryffindor"), "simpson-familia": en("simpsons"), "volver-al-futuro": en("otros", undefined, "marty-mcfly"),
};
/** El dueño de cada táctica sale de especificaciones/ALV_CATALOGO_CARTAS.md. */
const TACTICAS: Readonly<Record<string, Sitio | null>> = {
  thor: M("avengers", "thor"), furia: M("avengers", "hulk"), humor: M("avengers", "hulk"), escudo: M("avengers", "capitan-america"), suerte: M("avengers", "bruja-escarlata"), cambio: M("avengers", "doctor-strange"), rebaja: M("avengers", "ant-man"), repulsor: M("avengers", "iron-man"),
  "pista-extra": M("x-men", "profesor-x"), marejada: M("x-men", "tormenta"), regenera: M("x-men", "wolverine"), candado: M("cuatro-fantasticos", "mujer-invisible"), piedra: M("cuatro-fantasticos", "la-mole"),
  telarana: M("mundo-aracnido", "spider-man"), salvavidas: M("mundo-aracnido", "spider-man"), chasquido: M("villanos-marvel", "thanos"), guantelete: M("villanos-marvel", "thanos"), magnetico: M("villanos-marvel", "magneto"),
  relevo: M("villanos-marvel", "loki"), simbiosis: M("villanos-marvel", "venom"), contrarreloj: M("villanos-marvel", "duende-verde"), penitencia: M("otros", "ghost-rider"), "cuarta-pared": M("otros", "deadpool"),
  velocidad: DC("liga-justicia", "flash"), kriptonita: DC("liga-justicia", "superman"), rebote: DC("liga-justicia", "mujer-maravilla"), desaparicion: DC("gotham", "batman"), "doble-castigo": DC("villanos-dc", "joker"),
  "lado-oscuro": SW("sith", "darth-vader"), mesero: SW("droides", "c-3po"), "duelo-dados": SW("rebeldes", "han-solo"), "dos-caminos": SW("jedi", "luke-skywalker"),
  turno: en("harry-potter", "gryffindor", "harry-potter"), reliquias: en("harry-potter", "gryffindor", "harry-potter"), congelado: en("disney", undefined, "elsa"), pirata: en("disney", undefined, "jack-sparrow"), kraken: en("disney", undefined, "jack-sparrow"),
  anillos: en("otros", undefined, "sonic"), "segundo-intento": en("otros", undefined, "marty-mcfly"), prorroga: en("otros", undefined, "doc-brown"), "mano-amiga": en("otros", undefined, "et"),
  jumanji: null, dragon: null, anillo: null,
};
type Suelta = { tipo: string; id: string; saga: string };
export const sitioDe = (c: Suelta): Sitio => (c.tipo === "coleccionable" ? ARTES[c.id] ?? en(c.saga) : TACTICAS[c.id] ?? en(SIN_SAGA));
/** La página especial donde va, si su dueño tiene una. */
export const especialDeCarta = (c: Suelta) => { const j = sitioDe(c).junto; return j ? especialDe(j) : undefined; };
/** La página del álbum donde está su bolsa. */
export const paginaDe = (c: Suelta): string => { const s = sitioDe(c), e = especialDeCarta(c); return e ? "e." + e.id : s.saga === SIN_SAGA ? SIN_SAGA : `s.${s.saga}${s.sub ? "." + s.sub : ""}`; };

/** Pone cada carta suelta después de su dueño; las que no tienen, o si su dueño no está, al final. */
export function mezclar<P, S extends Suelta>(gente: readonly P[], idDe: (p: P) => string, sueltas: readonly S[]): (P | S)[] {
  const dueno = new Map(gente.map(p => [idDe(p), p])), junto = (s: S) => { const j = sitioDe(s).junto; return j && dueno.has(j) ? j : undefined; };
  return [...gente.flatMap((p): (P | S)[] => [p, ...sueltas.filter(s => junto(s) === idDe(p))]), ...sueltas.filter(s => !junto(s))];
}
