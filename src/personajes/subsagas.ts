// Subsagas dentro de las sagas grandes (menús, 30 dic 2026). Datos puros: id de personaje → subsaga, con nombre y dos colores.
// Las sagas chicas no se parten. En una saga partida, quien no esté en ninguna lista cae en «Otros».
import type { Id } from "./tipos";

export interface Subsaga { id: string; nombre: string; color: string; color2: string }
/** Imagen de arte/tienda/sagas/ de cada subsaga; sin ella sale el nombre escrito. */
export const LOGO_SUBSAGA: Readonly<Record<string, string>> = {
  avengers: "avengers", "x-men": "x-men", guardianes: "guardianes", "cuatro-fantasticos": "cuatro-fantasticos",
  "mundo-aracnido": "mundo-aracnido", "villanos-marvel": "villanos", "liga-justicia": "liga-justicia", gotham: "emblema-batman",
  "villanos-dc": "villanos", jedi: "jedi", sith: "sith", droides: "droides", cazarrecompensas: "cazarrecompensas",
  rebeldes: "rebeldes", gryffindor: "gryffindor", slytherin: "slytherin",
};
type Grupo = Subsaga & { ids: readonly Id[] };
const g = (id: string, nombre: string, color: string, color2: string, ids: string): Grupo => ({ id, nombre, color, color2, ids: ids.split(" ").filter(Boolean) });

export const SUBSAGAS: Readonly<Record<string, readonly Grupo[]>> = {
  marvel: [
    g("avengers", "Avengers", "#1d4fb8", "#d9a514", "ant-man ant-man-pelicula avispa avispa-pelicula black-panther black-widow bruce-banner hulk hulk-rojo bruja-escarlata capitan-america steve-rogers capitana-marvel doctor-strange doctor-strange-pelicula falcon hawkeye hawkeye-pelicula hulkbuster iron-man iron-man-clasico iron-man-mk1 iron-man-mk42 iron-man-mk6 iron-man-mk7 tony-stark iron-patriot war-machine ms-marvel nick-fury rescue she-hulk spider-woman thor thor-minifig vision"),
    g("x-men", "X-Men", "#d9b40f", "#1b2f6b", "arcangel bestia ciclope ciclope-chamarra ciclope-ojos-rojos ciclope-doomsday ciclope-doomsday-chaqueta ciclope-doomsday-ojos coloso emma-frost fenix gambito gambito-pelicula gambito-pelicula-cargado iceman jean-grey profesor-x psylocke tormenta wolverine wolverine-mascara wolverine-pelicula wolverine-pelicula-sin-mascara wolverine-pelicula-limpio wolverine-pelicula-limpio-sin-mascara"),
    g("guardianes", "Guardianes", "#7a35b8", "#e0701d", "star-lord star-lord-pelicula star-lord-pelicula-casco gamora gamora-pelicula drax drax-pelicula groot groot-adolescente groot-adolescente-sonriente groot-adolescente-seis-brazos groot-adolescente-gancho rocket nova"),
    g("cuatro-fantasticos", "Cuatro Fantásticos", "#1789d6", "#e8eef7", "mr-fantastico mujer-invisible antorcha-humana la-mole"),
    g("mundo-aracnido", "Mundo arácnido", "#c4161c", "#1c3f94", "spider-man spider-man-maguire spider-man-maguire-rota spider-man-maguire-sin-mascara spider-man-holland spider-man-holland-rojo-azul-rostro spider-man-holland-clasico spider-man-holland-clasico-rostro spider-man-holland-golpeado-mascara spider-man-holland-golpeado-lentes spider-man-holland-arana spider-man-holland-arana-rostro spider-man-holland-rojo-negro spider-man-holland-rojo-negro-lentes spider-man-holland-golpeado spider-man-cientifico spider-man-cientifico-mascara spider-man-cientifico-traje spider-man-negro peter-parker spider-gwen gwen-stacy miles-morales mary-jane gata-negra"),
    g("villanos-marvel", "Villanos", "#5b1f8a", "#3fbf4a", "abominacion buitre carnage centinela craneo-rojo dientes-de-sable doctor-doom doctor-doom-doomsday doctor-doom-doomsday-blanco doctor-doom-doomsday-sin-capucha doctor-doom-doomsday-sin-mascara doctor-octopus duende-verde duende-verde-pelicula duende-verde-ultimate electro electro-pelicula hombre-de-arena juggernaut kingpin kraven lagarto loki loki-minifig magneto mistica modok mysterio mysterio-pelicula mysterio-pelicula-casco rino taskmaster thanos venom venom-grande"),
    g("otros", "Otros", "#6b7186", "#b3121d", ""),
  ],
  dc: [
    g("liga-justicia", "Liga de la Justicia", "#1f5fd0", "#d9262c", "superman superman-ojos-rojos mujer-maravilla mujer-maravilla-clasica flash cyborg"),
    g("gotham", "Gotham", "#2a3150", "#e8c21c", "batman batman-excalibur batman-pattinson batman-returns bruce-wayne bruce-pattinson robin robin-dimensions batgirl"),
    g("villanos-dc", "Villanos", "#4a1d6e", "#38c25a", "joker joker-arthur joker-caballero-oscuro joker-clasico joker-leto harley-quinn"),
    g("otros", "Otros", "#5b6a8f", "#8fa3c9", "chico-bestia raven starfire"),
  ],
  "star-wars": [
    g("jedi", "Jedi", "#2f8f5b", "#2f7fd8", "anakin-skywalker luke-skywalker mace-windu yoda"),
    g("sith", "Sith", "#a3121a", "#14141c", "darth-maul darth-vader emperador-palpatine"),
    g("droides", "Droides", "#c9a227", "#8a8f99", "c-3po"),
    g("cazarrecompensas", "Cazarrecompensas", "#7d5a34", "#5d8f8a", "jango-fett mandaloriano"),
    g("rebeldes", "Rebeldes", "#c4581c", "#e8e4d8", "han-solo"),
    g("otros", "Otros", "#3a4056", "#9aa3bd", ""),
  ],
  "harry-potter": [
    g("gryffindor", "Gryffindor", "#8c1c2b", "#d9a514", "harry-potter harry-potter-quidditch hermione-granger ron-weasley"),
    g("slytherin", "Slytherin", "#1d6b43", "#b9c2c9", "bellatrix-lestrange voldemort"),
    g("ravenclaw", "Ravenclaw", "#1f3f8f", "#a8773a", ""),
    g("hufflepuff", "Hufflepuff", "#d9a514", "#2a2a2a", ""),
    g("otros", "Hogwarts", "#4a4a66", "#c9b27a", ""),
  ],
};
/** Segundo color de las sagas que no se parten (el primero es el de ASPECTO_SAGA). */
export const COLOR2_SAGA: Readonly<Record<string, string>> = {
  disney: "#2f6fd8", simpsons: "#f5d21c", "looney-tunes": "#1f4fa8", muppets: "#4fa83a", "hora-de-aventura": "#f0c419",
  "chicas-superpoderosas": "#35b8d8", futbol: "#e8e4d8", otros: "#1f9ad6",
};

/** La subsaga de un personaje, o null si su saga no se parte. */
export function subsagaDe(id: Id, saga: string): Subsaga | null {
  const l = SUBSAGAS[saga];
  return l ? l.find(s => s.ids.includes(id)) ?? l.find(s => s.id === "otros")! : null;
}
/** Las subsagas de la saga que tienen al menos un personaje, en su orden. */
export function subsagasCon(saga: string, ids: readonly Id[]): Subsaga[] {
  const hay = new Set(ids.map(id => subsagaDe(id, saga)?.id));
  return (SUBSAGAS[saga] ?? []).filter(s => hay.has(s.id));
}
