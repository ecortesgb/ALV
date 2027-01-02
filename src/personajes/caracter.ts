// Personalidad por defecto de cada personaje (Elías, 27 nov 2026: «agrégale personalidad a todos los personajes, a los
// que sean similares»). Es el perfil de conducta de src/app/perfiles.ts (cada cuánto se mueve solo y qué prefiere hacer).
// Solo se usa cuando el jugador no eligió uno en Extras: lo que el jugador elige manda. Un personaje que no está aquí se
// queda sin vida automática, como antes.
import type { Id } from "./tipos";

export type PerfilPersonaje = "alegre" | "heroico" | "comico" | "timido" | "agresivo" | "elegante";

const grupo = (perfil: PerfilPersonaje, ids: string): Record<Id, PerfilPersonaje> =>
  Object.fromEntries(ids.trim().split(/\s+/).map(id => [id, perfil]));

export const PERFIL_PERSONAJE: Readonly<Record<Id, PerfilPersonaje>> = {
  // Firmes y seguros: líderes y soldados.
  ...grupo("heroico", `capitan-america steve-rogers capitan-america-clasico capitan-britania thor jane-foster superman mujer-maravilla
    aquaman batman batman-returns batman-pattinson bruce-pattinson ciclope ciclope-chamarra ciclope-ojos-rojos ciclope-doomsday ciclope-doomsday-chaqueta ciclope-doomsday-ojos falcon war-machine iron-patriot black-panther nick-fury maria-hill coulson
    hawkeye heimdall odin sif nova luke-skywalker anakin-skywalker mandaloriano jango-fett union-jack moon-knight
    daredevil iron-fist punisher blade silver-surfer profesor-x harry-potter`),
  // Inquietos y contentos.
  ...grupo("alegre", `spider-man spider-man-maguire spider-man-maguire-rota spider-man-maguire-sin-mascara spider-man-holland spider-man-holland-rojo-azul-rostro spider-man-holland-clasico spider-man-holland-clasico-rostro spider-man-holland-golpeado-mascara spider-man-holland-golpeado-lentes spider-man-holland-arana spider-man-holland-arana-rostro spider-man-holland-rojo-negro spider-man-holland-rojo-negro-lentes spider-man-holland-golpeado spider-man-cientifico spider-man-cientifico-mascara spider-man-cientifico-traje iron-spider superior-spider-man spider-woman ms-marvel chica-ardilla flash robin
    robin-lego-batman antorcha-humana iceman ant-man avispa star-lord star-lord-pelicula star-lord-pelicula-abierto star-lord-pelicula-casco peter-parker gwen-stacy mary-jane rescue
    hermione-granger ron-weasley stan-lee tia-may coloso fenix jean-grey groot groot-adolescente groot-adolescente-sonriente groot-adolescente-seis-brazos groot-adolescente-gancho`),
  // Exagerados y bromistas.
  ...grupo("comico", `deadpool howard-el-pato rocket joker joker-caballero-oscuro mysterio sapo arnim-zola modok
    duende-verde duende-verde-ultimate gambito gambito-pelicula gambito-pelicula-cargado drax yoda hombre-absorbente shocker`),
  // Tensos, presumen fuerza.
  ...grupo("agresivo", `hulk hulk-rojo abominacion la-mole wolverine dientes-de-sable venom venom-grande carnage
    juggernaut thanos rino lagarto kraven craneo-rojo darth-maul ghost-rider spider-man-negro bullseye taskmaster
    super-skrull ronan malekith hulkbuster el-lider kingpin buitre whiplash electro hombre-de-arena
    soldado-del-invierno she-hulk elektra pyro havok`),
  // Pocos gestos, con estilo.
  ...grupo("elegante", `iron-man iron-man-clasico iron-man-mk42 iron-man-mk1 iron-man-mk7 tony-stark doctor-strange doctor-strange-pelicula black-widow emma-frost
    magneto loki darth-vader voldemort mistica psylocke gata-negra mujer-invisible mr-fantastico tormenta polaris
    fenix-oscura doctor-doom doctor-doom-doomsday doctor-doom-doomsday-blanco doctor-doom-doomsday-sin-capucha doctor-doom-doomsday-sin-mascara mandarin gamora viper pepper-potts bruce-wayne arcangel bestia doctor-octopus`),
  // Reservados.
  ...grupo("timido", `bruce-banner c-3po lionel-messi baymax`),
  // Tanda 2 y figuras LDraw que no tenían personalidad (27 nov 2026).
  ...grupo("heroico", `batman-excalibur batman-logo-dorado batman-gris-oscuro batman-gris-claro batman-logo-amarillo
    thor-minifig superman-ojos-rojos mujer-maravilla-clasica cyborg harry-potter-quidditch harry-potter-chamarra-abierta
    harry-potter-chamarra-azul harry-potter-dimensions mace-windu han-solo mr-increible`),
  ...grupo("alegre", `mickey-mouse minnie-mouse spider-gwen miles-morales spider-man-minifig batgirl moana bombon
    burbuja bellota marty-mcfly chico-bestia starfire jake finn sonic robin-dimensions hermione-chamarra kylian-mbappe
    vinicius-junior`),
  ...grupo("comico", `pedro-picapiedra sheldon-cooper jack-sparrow homero-simpson bart-simpson krusty ned-flanders
    bugs-bunny pato-lucas taz coyote silvestre piolin speedy-gonzalez animal fozzie monstruo-galletas pato-donald shaggy
    doc-brown gizmo et harley-quinn joker-clasico marvin-marciano`),
  ...grupo("agresivo", `wolverine-mascara wolverine-pelicula wolverine-pelicula-sin-mascara wolverine-pelicula-limpio wolverine-pelicula-limpio-sin-mascara spider-man-simbionte soldado-del-invierno-minifig omni-man homelander
    bellatrix-lestrange vampiro`),
  ...grupo("elegante", `iron-man-mk42-minifig iron-man-mk6 loki-minifig tormenta-minifig darth-vader-minifig
    emperador-palpatine elsa edna-moda miss-piggy daisy marge-simpson lola-bunny bruja-malvada raven voldemort-dimensions
    marceline cristiano-ronaldo cristiano-ronaldo-united-2008 cristiano-ronaldo-madrid-2018`),
};
