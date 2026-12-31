// Insignia de cada personaje: clase + nivel (Elías, 30 dic 2026: «hechicero / alfa», cada quien en lo que más lo representa).
// Solo es la insignia: cómo pelea sigue en `estilos.ts`. Clásico, Crack, Civil y Anfitrión no llevan nivel. Solo datos, sin DOM ni 3D.
import { principalDe, RANGOS, SELLOS, type Rango } from "./estilos";
import type { Id } from "./tipos";

export type Clase = "hechicero" | "jedi" | "sith" | "mutante" | "aracnido" | "dios" | "cosmico" | "tecnologia" | "experimento" | "vigilante" | "forajido" | "clasico" | "crack" | "civil" | "anfitrion";
export const CLASES: Readonly<Record<Clase, { nombre: string; color: string }>> = {
  hechicero: { nombre: "Hechicero", color: "#b98aff" }, jedi: { nombre: "Jedi", color: "#5bc8ff" }, sith: { nombre: "Sith", color: "#ff5a5a" },
  mutante: { nombre: "Mutante", color: "#ffd84a" }, aracnido: { nombre: "Arácnido", color: "#ff6b6b" }, dios: { nombre: "Dios", color: "#ffd23f" },
  cosmico: { nombre: "Cósmico", color: "#9d92ff" }, tecnologia: { nombre: "Tecnología", color: "#8fe3ee" }, experimento: { nombre: "Experimento", color: "#ffa04a" },
  vigilante: { nombre: "Vigilante", color: "#5fdcc4" }, forajido: { nombre: "Forajido", color: "#e89a6a" }, clasico: { nombre: "Clásico", color: "#f0e6ff" },
  crack: { nombre: "Crack", color: "#ff8a3d" }, civil: { nombre: "Civil", color: "#c3c9d6" }, anfitrion: { nombre: "Anfitrión", color: "#a98bff" },
};

const l = (t: string): readonly Id[] => t.trim().split(/\s+/);
const DE: Readonly<Record<Clase, readonly Id[]>> = {
  hechicero: l("doctor-strange-pelicula bruja-escarlata doctor-doom harry-potter hermione-granger ron-weasley voldemort bellatrix-lestrange raven ghost-rider"),
  jedi: l("yoda luke-skywalker anakin-skywalker mace-windu"),
  sith: l("darth-vader darth-maul emperador-palpatine"),
  mutante: l("magneto profesor-x wolverine tormenta ciclope gambito bestia mistica quicksilver arcangel psylocke iceman jean-grey fenix emma-frost coloso dientes-de-sable"),
  aracnido: l("spider-man spider-gwen miles-morales venom carnage spider-woman superior-spider-man"),
  dios: l("thor loki odin sif mujer-maravilla"),
  cosmico: l("superman omni-man capitana-marvel thanos groot rocket star-lord-pelicula silver-surfer drax drax-pelicula gamora gamora-pelicula nova starfire"),
  tecnologia: l("iron-man hulkbuster vision centinela doctor-octopus ant-man avispa avispa-pelicula iron-patriot war-machine rescue modok cyborg buitre whiplash falcon c-3po"),
  experimento: l(`hulk la-mole sentry flash antorcha-humana mr-fantastico mujer-invisible homelander capitan-america deadpool abominacion hulk-rojo she-hulk juggernaut
    electro electro-pelicula hombre-de-arena lagarto rino duende-verde duende-verde-pelicula duende-verde-ultimate craneo-rojo ms-marvel chico-bestia`),
  vigilante: l("batman black-panther black-widow soldado-del-invierno batgirl robin robin-dimensions daredevil elektra hawkeye hawkeye-pelicula punisher nick-fury blade moon-knight iron-fist"),
  forajido: l("joker harley-quinn jack-sparrow mandaloriano han-solo jango-fett kingpin kraven mysterio mysterio-pelicula mysterio-pelicula-casco gata-negra viper taskmaster"),
  clasico: l(`sonic animal baymax daisy elsa fozzie mickey-mouse minnie-mouse miss-piggy pato-donald bugs-bunny coyote lola-bunny marvin-marciano pato-lucas piolin silvestre speedy-gonzalez taz
    bart-simpson homero-simpson marge-simpson krusty ned-flanders bellota bombon burbuja doc-brown marty-mcfly et finn jake gizmo pedro-picapiedra shaggy sheldon-cooper`),
  crack: l("cristiano-ronaldo cristiano-ronaldo-madrid-2018 cristiano-ronaldo-united-2008 kylian-mbappe lionel-messi vinicius-junior"),
  // Sin traje van de Civil aunque peleen como su principal.
  civil: l("bruce-banner bruce-wayne bruce-pattinson gwen-stacy mary-jane pepper-potts peter-parker stan-lee steve-rogers tony-stark"),
  anfitrion: ["don-alvur"],
};
/** Nivel de los que no tienen estilo de pelea propio; el de los demás sale de `SELLOS`. */
const NIVEL: Readonly<Record<Rango, readonly Id[]>> = {
  omega: l("fenix jean-grey iceman odin silver-surfer"),
  alfa: l(`abominacion hulk-rojo she-hulk juggernaut carnage coloso emma-frost mujer-invisible electro electro-pelicula hombre-de-arena modok nova iron-patriot war-machine rescue raven starfire
    anakin-skywalker emperador-palpatine mace-windu voldemort`),
  beta: l(`arcangel avispa avispa-pelicula blade craneo-rojo daredevil dientes-de-sable drax drax-pelicula duende-verde duende-verde-pelicula duende-verde-ultimate gamora gamora-pelicula iron-fist lagarto
    moon-knight ms-marvel psylocke rino sif spider-woman superior-spider-man taskmaster chico-bestia cyborg bellatrix-lestrange hermione-granger ron-weasley`),
  gamma: l(`buitre elektra falcon gata-negra hawkeye hawkeye-pelicula kingpin kraven mysterio mysterio-pelicula mysterio-pelicula-casco nick-fury punisher viper whiplash batgirl robin robin-dimensions
    c-3po han-solo jango-fett`),
};
const voltear = <K extends string>(o: Readonly<Record<K, readonly Id[]>>) => new Map((Object.entries(o) as [K, readonly Id[]][]).flatMap(([k, ids]) => ids.map(id => [id, k] as const)));
export const CLASE_DE: ReadonlyMap<Id, Clase> = voltear(DE);
const NIVEL_DE = voltear(NIVEL);
const SIN_NIVEL: ReadonlySet<Clase> = new Set(["clasico", "crack", "civil", "anfitrion"]);

export interface Insignia { clase: Clase; nivel: Rango | null; /** «Hechicero / Omega». */ nombre: string; /** Archivo en `arte/insignias/`. */ arte: string; color: string }
/** Su insignia. Las versiones heredan la de su principal, salvo que tengan una propia. */
export function insigniaDe(id: Id): Insignia | null {
  const de = CLASE_DE.has(id) ? id : principalDe(id), clase = CLASE_DE.get(de); if (!clase) return null;
  const c = CLASES[clase], nivel = SIN_NIVEL.has(clase) ? null : NIVEL_DE.get(de) ?? SELLOS[de]?.rango ?? null;
  return { clase, nivel, nombre: nivel ? `${c.nombre} / ${RANGOS[nivel].nombre}` : c.nombre, arte: nivel ? `${clase}-${nivel}` : clase, color: nivel ? RANGOS[nivel].color : c.color };
}
