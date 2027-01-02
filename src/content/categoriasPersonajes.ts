// Categoría de cada personaje (Elías, 31 dic 2026): diez, una principal por personaje según su naturaleza, no su poder.
// Solo sirve para buscar y ordenar; la insignia (clase y nivel) sigue en `personajes/insignias.ts`.
export const CATEGORIAS = [
  { id: "combate", nombre: "Combate" },
  { id: "tecnologia", nombre: "Tecnología" },
  { id: "experimental", nombre: "Experimental" },
  { id: "mutante", nombre: "Mutante" },
  { id: "mistico", nombre: "Místico" },
  { id: "divino", nombre: "Divino" },
  { id: "cosmico", nombre: "Cósmico" },
  { id: "naturaleza", nombre: "Naturaleza" },
  { id: "animado", nombre: "Animado" },
  { id: "leyenda", nombre: "Leyenda" },
] as const;
export type Categoria = (typeof CATEGORIAS)[number]["id"];
const DE: Readonly<Record<Categoria, string>> = {
  combate: `batgirl batman batman-excalibur batman-pattinson batman-returns black-widow blade bruce-pattinson bruce-wayne daredevil elektra gata-negra
    han-solo harley-quinn hawkeye hawkeye-pelicula jack-sparrow joker joker-arthur joker-caballero-oscuro joker-clasico joker-leto kingpin
    kraven mary-jane nick-fury punisher robin robin-dimensions taskmaster viper`,
  tecnologia: `ant-man ant-man-pelicula avispa avispa-pelicula baymax buitre c-3po centinela cyborg doc-brown doctor-doom doctor-doom-doomsday doctor-doom-doomsday-blanco doctor-doom-doomsday-sin-capucha doctor-doom-doomsday-sin-mascara doctor-octopus falcon hulkbuster
    iron-man iron-man-clasico iron-man-mk1 iron-man-mk42 iron-man-mk6 iron-man-mk7 iron-patriot jango-fett mandaloriano mysterio
    mysterio-pelicula mysterio-pelicula-casco pepper-potts rescue rino soldado-del-invierno tony-stark vision war-machine whiplash`,
  experimental: `abominacion bruce-banner capitan-america chico-bestia craneo-rojo deadpool duende-verde duende-verde-pelicula duende-verde-ultimate flash
    gwen-stacy homelander hulk hulk-rojo la-mole lagarto miles-morales mr-fantastico mujer-invisible peter-parker she-hulk spider-gwen
    spider-man spider-man-maguire spider-man-maguire-rota spider-man-maguire-sin-mascara spider-man-holland spider-man-holland-rojo-azul-rostro spider-man-holland-clasico spider-man-holland-clasico-rostro spider-man-holland-golpeado-mascara spider-man-holland-golpeado-lentes spider-man-holland-arana spider-man-holland-arana-rostro spider-man-holland-rojo-negro spider-man-holland-rojo-negro-lentes spider-man-holland-golpeado spider-man-cientifico spider-man-cientifico-mascara spider-man-cientifico-traje spider-man-negro spider-woman steve-rogers superior-spider-man`,
  mutante: `arcangel bestia ciclope ciclope-chamarra ciclope-ojos-rojos ciclope-doomsday ciclope-doomsday-chaqueta ciclope-doomsday-ojos coloso dientes-de-sable emma-frost fenix gambito gambito-pelicula gambito-pelicula-cargado iceman jean-grey magneto mistica modok ms-marvel
    profesor-x psylocke sheldon-cooper tormenta wolverine wolverine-mascara wolverine-pelicula wolverine-pelicula-sin-mascara wolverine-pelicula-limpio wolverine-pelicula-limpio-sin-mascara`,
  mistico: `anakin-skywalker bellatrix-lestrange black-panther bruja-escarlata darth-maul darth-vader doctor-strange doctor-strange-pelicula
    emperador-palpatine ghost-rider harry-potter harry-potter-quidditch hermione-granger iron-fist juggernaut luke-skywalker mace-windu
    moon-knight raven ron-weasley voldemort yoda`,
  divino: `loki loki-minifig mujer-maravilla mujer-maravilla-clasica odin sif thor thor-minifig`,
  cosmico: `capitana-marvel carnage drax drax-pelicula et gamora gamora-pelicula nova omni-man silver-surfer star-lord star-lord-pelicula
    star-lord-pelicula-abierto star-lord-pelicula-casco starfire superman superman-ojos-rojos thanos venom venom-grande`,
  naturaleza: `antorcha-humana electro electro-pelicula elsa gizmo groot groot-adolescente groot-adolescente-sonriente groot-adolescente-seis-brazos groot-adolescente-gancho hombre-de-arena rocket`,
  animado: `animal bart-simpson bellota bombon bugs-bunny burbuja coyote daisy finn fozzie homero-simpson jake krusty lola-bunny marge-simpson
    marvin-marciano mickey-mouse minnie-mouse miss-piggy ned-flanders pato-donald pato-lucas pedro-picapiedra piolin shaggy silvestre sonic
    speedy-gonzalez taz`,
  leyenda: `cristiano-ronaldo cristiano-ronaldo-madrid-2018 cristiano-ronaldo-united-2008 don-alvur kylian-mbappe lionel-messi marty-mcfly stan-lee
    vinicius-junior`,
};
const POR_ID: ReadonlyMap<string, Categoria> = new Map(CATEGORIAS.flatMap(c => DE[c.id].split(/\s+/).map(id => [id, c.id] as const)));
export const categoriaDe = (id: string): Categoria | null => POR_ID.get(id) ?? null;
