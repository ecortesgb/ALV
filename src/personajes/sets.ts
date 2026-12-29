// Sets de movimientos compartidos (Elías, 27 nov 2026: «si hay un personaje que camina como soldado y otro también, lo
// apliquemos; movimiento de varita y lo usarían todos los de Harry Potter, golpe con espada jedi para casi todos los Jedi
// y Sith…, para que todos los personajes tengan su set de movimientos generales»).
// Los clips salen del juego (laboratorio entregar_sets.py) y viven en el GLB «<anfitrión>-set-<set>.glb» de un personaje
// del catálogo. Todos los minifig comparten el esqueleto, así que cualquier minifig los puede usar. Aquí solo hay datos:
// qué movimientos tiene cada set, cómo se llaman, cuáles salen en la rueda y qué personaje usa qué sets.
import type { Efecto } from "./poderes";
import type { Id } from "./tipos";

export interface MovDef { nombre: string; /** Sale en la rueda (los de andar son para minijuegos y vida). */ rueda?: boolean }
export interface SetDef { /** Cómo se llama en la rueda. */ nombre: string; anfitrion: Id; movs: Readonly<Record<string, MovDef>> }

export const SETS: Readonly<Record<string, SetDef>> = {
  base: { nombre: "Bailes y burlas", anfitrion: "viper", movs: {
    bailar: { nombre: "Breakdance", rueda: true }, bailar2: { nombre: "Bailecito", rueda: true }, bailar3: { nombre: "Baile Parker", rueda: true },
    burla: { nombre: "Burla", rueda: true }, burla2: { nombre: "Presumir", rueda: true }, burla3: { nombre: "Provocar", rueda: true },
    voltereta: { nombre: "Voltereta", rueda: true }, combo: { nombre: "Combo de golpes" }, salto: { nombre: "Salto" },
    nervios: { nombre: "Nervios", rueda: true },
    caminar: { nombre: "Caminar" }, correr: { nombre: "Correr" }, sprint: { nombre: "Correr rápido" }, pasear: { nombre: "Pasear" },
  } },
  espada: { nombre: "Espada", anfitrion: "sif", movs: {
    combo: { nombre: "Combo de espada", rueda: true }, estocada: { nombre: "Estocada", rueda: true }, desenvainar: { nombre: "Desenvainar", rueda: true },
    guardia: { nombre: "En guardia" }, caminar: { nombre: "Caminar armado" }, correr: { nombre: "Correr armado" },
  } },
  magia: { nombre: "Magia", anfitrion: "doctor-strange", movs: {
    hechizo: { nombre: "Lanzar hechizo", rueda: true }, conjuro: { nombre: "Conjuro", rueda: true }, levantar: { nombre: "Levitar objeto", rueda: true },
    escudo: { nombre: "Escudo mágico", rueda: true }, baston: { nombre: "Golpe de bastón", rueda: true },
  } },
  pistola: { nombre: "Pistola", anfitrion: "viper", movs: {
    disparar: { nombre: "Disparar", rueda: true }, sacar: { nombre: "Desenfundar", rueda: true },
    guardia: { nombre: "En guardia" }, caminar: { nombre: "Caminar armado" }, correr: { nombre: "Correr armado" },
  } },
  dospistolas: { nombre: "Dos pistolas", anfitrion: "star-lord", movs: {
    disparar: { nombre: "Doble disparo", rueda: true }, sacar: { nombre: "Desenfundar", rueda: true },
    caminar: { nombre: "Caminar armado" }, correr: { nombre: "Correr armado" },
  } },
  rifle: { nombre: "Rifle", anfitrion: "punisher", movs: {
    disparar: { nombre: "Disparar rifle", rueda: true }, combo: { nombre: "Culatazo", rueda: true },
    guardia: { nombre: "En guardia" }, caminar: { nombre: "Patrullar" }, correr: { nombre: "Correr armado" },
  } },
  arco: { nombre: "Arco", anfitrion: "hawkeye", movs: {
    disparar: { nombre: "Flechazo", rueda: true }, guardia: { nombre: "En guardia" }, caminar: { nombre: "Caminar con arco" }, correr: { nombre: "Correr con arco" },
  } },
  garras: { nombre: "Garras", anfitrion: "wolverine", movs: {
    voltereta: { nombre: "Salto felino", rueda: true }, guardia: { nombre: "En guardia" }, caminar: { nombre: "Acechar" }, correr: { nombre: "Correr" },
  } },
  vuelo: { nombre: "Volar", anfitrion: "war-machine", movs: {
    despegar: { nombre: "Despegar", rueda: true },
    flotar: { nombre: "Flotar" }, volar: { nombre: "Volar" }, "volar-rapido": { nombre: "Volar rápido" }, izquierda: { nombre: "Volar a la izquierda" },
    derecha: { nombre: "Volar a la derecha" }, subir: { nombre: "Subir" }, bajar: { nombre: "Bajar" },
  } },
  // Segunda tanda (27 nov: «en cuanto los tengas los publicamos y adaptamos a los personajes que les queden»).
  pelea: { nombre: "Pelea", anfitrion: "daredevil", movs: {
    golpe1: { nombre: "Gancho", rueda: true }, golpe2: { nombre: "Patada", rueda: true }, golpe3: { nombre: "Uno-dos", rueda: true },
    golpe4: { nombre: "Golpe final", rueda: true }, golpe5: { nombre: "Combo largo", rueda: true }, estocada: { nombre: "Embestida", rueda: true },
    rebote: { nombre: "Rebote" },
  } },
  gestos: { nombre: "Festejos", anfitrion: "rescue", movs: {
    festejo: { nombre: "Festejar", rueda: true }, festejo2: { nombre: "Gran festejo", rueda: true },
    sigilo: { nombre: "De puntitas", rueda: true }, deslizarse: { nombre: "Barrerse", rueda: true },
  } },
  reacciones: { nombre: "Reacciones", anfitrion: "whiplash", movs: {
    golpeado: { nombre: "Recibir golpe", rueda: true }, golpeado2: { nombre: "Tambalearse", rueda: true },
    aturdido: { nombre: "Mareado", rueda: true }, "al-suelo": { nombre: "Caer al suelo", rueda: true }, aplastado: { nombre: "Aplastado", rueda: true },
  } },
  fuerza: { nombre: "Superfuerza", anfitrion: "she-hulk", movs: {
    levantar: { nombre: "Levantar", rueda: true }, arrancar: { nombre: "Arrancar", rueda: true }, "golpe-muro": { nombre: "Romper muro", rueda: true },
    agarrar: { nombre: "Agarrar", rueda: true }, azotar: { nombre: "Azotar", rueda: true },
  } },
  mente: { nombre: "Mente", anfitrion: "stan-lee", movs: {
    control: { nombre: "Control mental", rueda: true }, levitar: { nombre: "Levitar", rueda: true }, sentido: { nombre: "Presentir peligro", rueda: true },
  } },
  acrobacia: { nombre: "Acrobacias", anfitrion: "superior-spider-man", movs: {
    barra: { nombre: "Giro en barra", rueda: true }, columpio: { nombre: "Columpio", rueda: true }, "salto-pared": { nombre: "Salto de pared", rueda: true },
    impulso: { nombre: "Impulso", rueda: true }, trepar: { nombre: "Trepar" },
  } },
  // Piloto de la bio (28 dic 2026): movimientos de un solo personaje.
  hechicero: { nombre: "Artes místicas", anfitrion: "doctor-strange-pelicula", movs: {
    meditar: { nombre: "Meditar en el aire", rueda: true }, levitar: { nombre: "Levitar algo", rueda: true }, futuro: { nombre: "Ver el futuro", rueda: true },
    latigo: { nombre: "Látigo de energía", rueda: true }, caminar: { nombre: "Flotar" }, correr: { nombre: "Volar" }, golpe: { nombre: "Latigazo" }, herido: { nombre: "Tambalearse en el aire" },
  } },
  pato: { nombre: "Andar de pata", anfitrion: "daisy", movs: {
    baile: { nombre: "Baile de plumas", rueda: true }, presumir: { nombre: "Presumir el moño", rueda: true }, indignada: { nombre: "Indignarse", rueda: true },
    puntitas: { nombre: "De puntitas", rueda: true }, caminar: { nombre: "Caminar de pata" }, correr: { nombre: "Correr de pata" }, saltar: { nombre: "Salto de pata" },
  } },
  coloso: { nombre: "Hulk aplasta", anfitrion: "hulk", movs: {
    embestida: { nombre: "Embestida", rueda: true }, furia: { nombre: "Furia", rueda: true }, remate: { nombre: "Remate", rueda: true }, baile: { nombre: "Baile de Hulk", rueda: true },
    festejo: { nombre: "Hulk gana", rueda: true }, lentes: { nombre: "Con estilo", rueda: true }, triste: { nombre: "Hulk triste", rueda: true }, mareado: { nombre: "Mareado", rueda: true },
  } },
  // Primera tanda de figuras nuevas (28 dic 2026).
  armadura: { nombre: "Armadura", anfitrion: "iron-man", movs: {
    aterrizar: { nombre: "Caída de héroe", rueda: true }, descarga: { nombre: "Descarga total", rueda: true }, pose: { nombre: "Revisar la armadura", rueda: true }, misil: { nombre: "Misil de muñeca", rueda: true },
    falla: { nombre: "Sin energía", rueda: true }, cargar: { nombre: "Cargar energía", rueda: true }, picada: { nombre: "Caer en picada", rueda: true },
  } },
  chatarra: { nombre: "Armadura de la cueva", anfitrion: "iron-man-mk1", movs: {
    salida: { nombre: "Primer vuelo", rueda: true }, revisar: { nombre: "Revisar tornillos", rueda: true }, pose: { nombre: "Estirarse", rueda: true }, rodar: { nombre: "Rodar", rueda: true },
    caminar: { nombre: "Caminar pesado" }, correr: { nombre: "Correr pesado" },
  } },
  blindaje: { nombre: "Blindaje pesado", anfitrion: "hulkbuster", movs: {
    festejo: { nombre: "Misión cumplida", rueda: true }, presumir: { nombre: "Tronarse los puños", rueda: true }, embestida: { nombre: "Embestida", rueda: true }, remate: { nombre: "Remate", rueda: true },
    azote: { nombre: "Caída de meteoro", rueda: true }, muro: { nombre: "Romper muro", rueda: true }, misil: { nombre: "Misil", rueda: true }, flotar: { nombre: "Flotar", rueda: true },
  } },
  jefe: { nombre: "Protocolo Centinela", anfitrion: "centinela", movs: {
    llegada: { nombre: "Caer del cielo", rueda: true }, pisoton: { nombre: "Pisotón", rueda: true }, lanzar: { nombre: "Lanzar escombro", rueda: true }, manotazo: { nombre: "Manotazo", rueda: true },
    recarga: { nombre: "Recargar", rueda: true }, apagado: { nombre: "Corto circuito", rueda: true }, azote: { nombre: "Azotar el piso", rueda: true }, caminar: { nombre: "Paso de gigante" },
  } },
  // Segunda tanda (28 dic 2026).
  fiera: { nombre: "Fiera con lentes", anfitrion: "bestia", movs: {
    festejo: { nombre: "Bestia gana", rueda: true }, lentes: { nombre: "Ponerse los lentes", rueda: true }, barrida: { nombre: "Patada con giro", rueda: true }, remate: { nombre: "Remate", rueda: true },
    lanzar: { nombre: "Lanzar algo pesado", rueda: true }, arrancar: { nombre: "Arrancar", rueda: true }, pensar: { nombre: "Pensarlo bien", rueda: true }, nervios: { nombre: "Nervioso", rueda: true },
  } },
  tirano: { nombre: "Rey de Latveria", anfitrion: "doctor-doom", movs: {
    poder: { nombre: "Todo el poder", rueda: true }, levitar: { nombre: "Levitar algo", rueda: true }, azote: { nombre: "Caída del tirano", rueda: true }, furia: { nombre: "Furia de Doom", rueda: true },
    golpeado: { nombre: "Nadie toca a Doom", rueda: true }, orden: { nombre: "Dar una orden", rueda: true }, discurso: { nombre: "Discurso", rueda: true },
    caminar: { nombre: "Paso de rey" }, correr: { nombre: "Correr con capa" },
  } },
  trueno: { nombre: "Dios del trueno", anfitrion: "thor", movs: {
    cargar: { nombre: "Llamar al trueno", rueda: true }, muro: { nombre: "Martillazo al muro", rueda: true }, lanzar: { nombre: "Lanzar el martillo", rueda: true }, atrapar: { nombre: "Esperar el martillo", rueda: true },
    vuelo: { nombre: "Despegar", rueda: true }, pose: { nombre: "Pose de Asgard", rueda: true }, falla: { nombre: "Sin trueno", rueda: true }, burla: { nombre: "Retar", rueda: true },
    caminar: { nombre: "Caminar con martillo" }, correr: { nombre: "Correr con martillo" },
  } },
  // Tercera tanda (28 dic 2026).
  leyenda: { nombre: "Soldado leyenda", anfitrion: "capitan-america", movs: {
    alerta: { nombre: "Saludo militar", rueda: true }, golpes: { nombre: "Golpes de escudo", rueda: true }, desviar: { nombre: "Cubrirse con el escudo", rueda: true }, guardia: { nombre: "Guardia", rueda: true },
    salto: { nombre: "Patada voladora", rueda: true }, voltereta: { nombre: "Voltereta", rueda: true }, brinco: { nombre: "Salto con escudo", rueda: true },
    caminar: { nombre: "Paso de soldado" }, correr: { nombre: "Correr con escudo" },
  } },
  engano: { nombre: "Dios del engaño", anfitrion: "loki", movs: {
    doble: { nombre: "Desaparecer", rueda: true }, risa: { nombre: "Carcajada", rueda: true }, hielo: { nombre: "Rayo de hielo", rueda: true }, burla2: { nombre: "Reverencia burlona", rueda: true },
    descubierto: { nombre: "¡Me descubrieron!", rueda: true }, amenaza: { nombre: "No he terminado", rueda: true }, rodar: { nombre: "Rodar", rueda: true }, correr: { nombre: "Correr con capa" },
  } },
  iman: { nombre: "Amo del magnetismo", anfitrion: "magneto", movs: {
    despegue: { nombre: "Elevarse", rueda: true }, aterrizar: { nombre: "Aterrizar", rueda: true }, armar: { nombre: "Doblar metal", rueda: true }, alto: { nombre: "Nadie se va", rueda: true },
    desafio: { nombre: "Reto en el aire", rueda: true }, desafio2: { nombre: "Brazos cruzados", rueda: true }, discurso: { nombre: "Discurso", rueda: true }, correr: { nombre: "Correr con capa" },
  } },
  visor: { nombre: "Líder de los X-Men", anfitrion: "ciclope", movs: {
    barrido: { nombre: "Barrer con el rayo", rueda: true }, arriba: { nombre: "Rayo al cielo", rueda: true }, abajo: { nombre: "Rayo al piso", rueda: true }, golpes: { nombre: "Puñetazos", rueda: true },
    ajustar: { nombre: "Estirarse", rueda: true }, pensar: { nombre: "Ajustarse el visor", rueda: true }, animo: { nombre: "¡Vamos, equipo!", rueda: true },
  } },
  tecno: { nombre: "Tecnología", anfitrion: "tony-stark", movs: { gadget: { nombre: "Usar gadget", rueda: true } } },
};

const usan = (set: string, ids: string): [string, string][] => ids.trim().split(/\s+/).map(id => [id, set]);

/** Sets propios de cada personaje, además de «base» (que tienen todos los minifig). El primero manda en andar. */
export const SETS_DE: Readonly<Record<Id, readonly string[]>> = (() => {
  const m: Record<Id, string[]> = {};
  for (const [id, s] of [
    ...usan("chatarra", "iron-man-mk1"), ...usan("armadura", "iron-man iron-man-mk1 iron-man-mk6 iron-man-mk7 iron-man-mk42"),
    ...usan("blindaje", "hulkbuster"), ...usan("jefe", "centinela"), ...usan("fiera", "bestia"), ...usan("tirano", "doctor-doom"), ...usan("trueno", "thor"),
    ...usan("leyenda", "capitan-america steve-rogers"), ...usan("engano", "loki"), ...usan("iman", "magneto"), ...usan("visor", "ciclope ciclope-chamarra"),
    ...usan("espada", `darth-vader darth-maul luke-skywalker anakin-skywalker yoda blade deadpool elektra gamora mujer-maravilla sif
      heimdall psylocke malekith`),
    ...usan("magia", `harry-potter hermione-granger ron-weasley voldemort doctor-strange loki jean-grey fenix fenix-oscura mysterio
      emma-frost profesor-x magneto polaris doctor-doom mandarin yoda`),
    ...usan("dospistolas", `star-lord nick-fury black-widow mistica deadpool jango-fett`),
    ...usan("pistola", `coulson maria-hill craneo-rojo union-jack rocket viper bullseye buitre taskmaster`),
    ...usan("rifle", `punisher soldado-del-invierno mandaloriano`),
    ...usan("arco", `hawkeye taskmaster`),
    ...usan("garras", `wolverine black-panther dientes-de-sable kraven gata-negra`),
    ...usan("vuelo", `iron-man iron-man-clasico iron-man-mk42 iron-man-mk7 iron-patriot war-machine rescue thor superman tormenta falcon nova
      silver-surfer capitan-britania antorcha-humana magneto polaris doctor-strange arcangel buitre duende-verde jean-grey fenix
      fenix-oscura mandaloriano jango-fett`),
    ...usan("fuerza", `superman mujer-maravilla thor jane-foster she-hulk super-skrull capitan-britania coloso juggernaut la-mole
      aquaman odin ronan thanos rino`),
    ...usan("mente", `profesor-x jean-grey fenix fenix-oscura emma-frost psylocke magneto polaris doctor-strange loki mysterio
      yoda luke-skywalker anakin-skywalker darth-vader darth-maul harry-potter hermione-granger ron-weasley voldemort
      spider-man iron-spider superior-spider-man spider-woman spider-man-negro peter-parker stan-lee`),
    ...usan("acrobacia", `ciclope ciclope-chamarra spider-man iron-spider superior-spider-man spider-woman spider-man-negro peter-parker gwen-stacy
      black-widow black-panther daredevil batman batman-returns robin robin-lego-batman elektra gamora deadpool
      capitan-america steve-rogers capitan-america-clasico gata-negra moon-knight iron-fist psylocke mistica taskmaster bullseye
      luke-skywalker anakin-skywalker darth-maul yoda ms-marvel chica-ardilla avispa ant-man gambito soldado-del-invierno
      kraven union-jack`),
    ...usan("tecno", `tony-stark iron-man iron-man-clasico iron-man-mk42 iron-man-mk7 iron-patriot war-machine rescue batman batman-returns
      bruce-wayne black-widow maria-hill pepper-potts coulson nick-fury rocket star-lord robin robin-lego-batman
      ant-man avispa mr-fantastico doctor-octopus arnim-zola mandaloriano`),
    // Tanda 2 y figuras LDraw que no tenían set (Elías, 27 nov 2026: «que todos tengan movimientos que puedan ir con ellos
    // y sonidos»). Van al final para no cambiar el set que manda en andar de los que ya estaban.
    ...usan("espada", `mace-windu darth-vader-minifig emperador-palpatine jack-sparrow finn`),
    ...usan("magia", `harry-potter-quidditch harry-potter-chamarra-abierta harry-potter-chamarra-azul harry-potter-dimensions
      hermione-chamarra voldemort-dimensions bellatrix-lestrange loki-minifig emperador-palpatine elsa bruja-malvada raven
      marceline tormenta-minifig`),
    ...usan("pistola", `han-solo jack-sparrow harley-quinn marvin-marciano`),
    ...usan("rifle", `soldado-del-invierno-minifig`),
    ...usan("garras", `wolverine-mascara`),
    ...usan("vuelo", `iron-man-mk42-minifig iron-man-mk6 thor-minifig tormenta-minifig superman-ojos-rojos omni-man homelander
      starfire raven bombon burbuja bellota baymax marceline`),
    ...usan("fuerza", `omni-man homelander superman-ojos-rojos thor-minifig mujer-maravilla-clasica mr-increible baymax cyborg
      starfire bombon burbuja bellota jake`),
    ...usan("mente", `harry-potter-quidditch harry-potter-chamarra-abierta harry-potter-chamarra-azul harry-potter-dimensions
      hermione-chamarra voldemort-dimensions bellatrix-lestrange mace-windu emperador-palpatine darth-vader-minifig raven et
      miles-morales spider-gwen spider-man-minifig spider-man-simbionte`),
    ...usan("acrobacia", `miles-morales spider-gwen spider-man-minifig spider-man-simbionte batman-excalibur batman-logo-dorado
      batman-gris-oscuro batman-gris-claro batman-logo-amarillo batgirl robin-dimensions mace-windu jack-sparrow harley-quinn
      chico-bestia sonic finn mujer-maravilla-clasica bugs-bunny`),
    ...usan("tecno", `iron-man-mk42-minifig iron-man-mk6 batman-excalibur batman-logo-dorado batman-gris-oscuro batman-gris-claro
      batman-logo-amarillo batgirl cyborg doc-brown marty-mcfly sheldon-cooper edna-moda baymax c-3po`),
    ...usan("hechicero", "doctor-strange-pelicula"), ...usan("pato", "daisy"), ...usan("coloso", "hulk"),
  ] as [string, string][]) (m[id] ??= []).push(s);
  return m;
})();

/** Sets que tienen todos los minifig, después de los propios. «base» va primero de estos: manda en andar. */
export const SETS_TODOS = ["base", "pelea", "gestos", "reacciones"] as const;

/** Los sets que usa un personaje, en orden (los propios primero; luego los de todos). */
export const setsDe = (id: Id): string[] => [...(SETS_DE[id] ?? []), ...SETS_TODOS];

// ---------- Sonidos de los movimientos (Elías, 27 nov: «al disparar, mover espada láser, volar, golpear…») ----------
// [sonido, segundo del clip en que suena]. El sonido es un nombre de src/app/sonido.ts (sintetizado, sin archivos).
// Bailes, burlas y nervios no llevan: ya se entienden sin sonido y taparían la música.
type Toque = readonly [string, number];
export const SONIDOS_MOV: Readonly<Record<string, readonly Toque[]>> = {
  "base-combo": [["zas", 0.08], ["zas", 0.28], ["zas", 0.48]], "base-voltereta": [["zas", 0.15]], "base-salto": [["salto", 0.05], ["aterrizar", 0.8]],
  "espada-combo": [["espada", 0.05], ["espada", 0.28]], "espada-estocada": [["espada", 0.25]], "espada-desenvainar": [["desenvainar", 0.4]],
  "magia-hechizo": [["hechizo", 0.6]], "magia-conjuro": [["conjuro", 0.3]], "magia-levantar": [["campo", 0.1]], "magia-escudo": [["escudo", 0.2]],
  "magia-baston": [["zas", 0.05], ["golpe-seco", 0.3]],
  "pistola-disparar": [["disparo", 0.3]], "pistola-sacar": [["enfundar", 0.4]],
  "dospistolas-disparar": [["disparo", 0.2], ["disparo", 0.45]], "dospistolas-sacar": [["enfundar", 0.4]],
  "rifle-disparar": [["rifle", 0.15]], "rifle-combo": [["zas", 0.1], ["golpe-seco", 0.3]],
  "arco-disparar": [["arco-tensar", 0.2], ["flecha", 0.75]],
  "garras-voltereta": [["garras", 0], ["zas", 0.3]],
  "vuelo-despegar": [["despegue", 0]],
  // El golpe conecta casi al presionar (motor-personajes.js se salta la pose congelada del clip).
  "pelea-golpe1": [["zas", 0], ["puno", 0.08]], "pelea-golpe2": [["zas", 0], ["puno", 0.08]], "pelea-golpe3": [["zas", 0], ["puno", 0.08]],
  "pelea-golpe4": [["zas", 0], ["golpe-fuerte", 0.08]], "pelea-golpe5": [["zas", 0], ["golpe-fuerte", 0.08]],
  "pelea-estocada": [["zas", 0.15]],
  "gestos-festejo": [["festejo", 0.2]], "gestos-festejo2": [["festejo", 0.2]], "gestos-sigilo": [["puntitas", 0.1], ["puntitas", 0.75]], "gestos-deslizarse": [["barrida", 0.2]],
  "reacciones-golpeado": [["recibir", 0.05]], "reacciones-golpeado2": [["recibir", 0.05]], "reacciones-aturdido": [["mareo", 0.1]],
  "reacciones-al-suelo": [["recibir", 0], ["caer", 0.6]], "reacciones-aplastado": [["aplastar", 0.15]],
  "fuerza-levantar": [["esfuerzo", 0.3], ["golpe-seco", 1.6]], "fuerza-arrancar": [["arrancar", 0.9]], "fuerza-golpe-muro": [["zas", 0.6], ["derrumbe", 0.85]],
  "fuerza-agarrar": [["zas", 0.2]], "fuerza-azotar": [["golpe-fuerte", 0.9], ["golpe-fuerte", 1.6]],
  "mente-control": [["campo", 0.3]], "mente-levitar": [["levitar", 0.1]], "mente-sentido": [["sentido", 0.1]],
  "acrobacia-barra": [["zas", 0.2], ["zas", 0.5]], "acrobacia-columpio": [["zas", 0.2]], "acrobacia-salto-pared": [["salto", 0.1], ["aterrizar", 0.7]],
  "acrobacia-impulso": [["salto", 0.1]],
  "tecno-gadget": [["gadget", 0.15]],
  "hechicero-latigo": [["conjuro", 0], ["zas", 0.2]], "hechicero-levitar": [["levitar", 0.1]], "hechicero-futuro": [["sentido", 0.2]], "hechicero-meditar": [["conjuro", 0.2]],
  "pato-indignada": [["graznido", 0.2]], "pato-puntitas": [["puntitas", 0.1], ["puntitas", 0.6]],
  "coloso-embestida": [["esfuerzo", 0], ["golpe-fuerte", 1]], "coloso-furia": [["esfuerzo", 0.2], ["derrumbe", 1.5]], "coloso-remate": [["golpe-fuerte", 0.9]], "coloso-mareado": [["mareo", 0.1]], "coloso-festejo": [["festejo", 0.2]],
  "armadura-aterrizar": [["aterrizar", 0], ["golpe-fuerte", 0.05]], "armadura-descarga": [["conjuro", 0.1], ["golpe-fuerte", 0.35]], "armadura-cargar": [["campo", 0.1]], "armadura-falla": [["mareo", 0.6]],
  "armadura-misil": [["disparo", 0.4]], "armadura-picada": [["derrumbe", 0.6]], "armadura-pose": [["gadget", 0.6]],
  "chatarra-salida": [["despegue", 0.2]], "chatarra-revisar": [["gadget", 0.6]], "chatarra-rodar": [["zas", 0.1]], "chatarra-pose": [["gadget", 0.5]],
  "blindaje-festejo": [["festejo", 0.2]], "blindaje-presumir": [["golpe-seco", 0.9]], "blindaje-embestida": [["esfuerzo", 0], ["golpe-fuerte", 0.4]], "blindaje-remate": [["golpe-fuerte", 2.6]],
  "blindaje-azote": [["despegue", 0], ["derrumbe", 0.9]], "blindaje-muro": [["zas", 0.6], ["derrumbe", 0.85]], "blindaje-misil": [["disparo", 0.3]], "blindaje-flotar": [["despegue", 0]],
  "jefe-llegada": [["despegue", 0], ["derrumbe", 1.5]], "jefe-pisoton": [["golpe-fuerte", 1.2]], "jefe-lanzar": [["esfuerzo", 0.6]], "jefe-manotazo": [["golpe-fuerte", 1.7]],
  "fiera-festejo": [["festejo", 0.2]], "fiera-barrida": [["barrida", 0.4]], "fiera-remate": [["zas", 0.5], ["golpe-fuerte", 3.1]], "fiera-lanzar": [["esfuerzo", 0.4], ["zas", 2.6]], "fiera-arrancar": [["esfuerzo", 0.4], ["arrancar", 1.95]], "fiera-lentes": [["puntitas", 0.6]],
  "tirano-poder": [["conjuro", 0.5], ["golpe-fuerte", 2.8]], "tirano-levitar": [["levitar", 0.5]], "tirano-azote": [["despegue", 0.5], ["derrumbe", 1.3]], "tirano-furia": [["golpe-seco", 2.25], ["golpe-seco", 3.9]], "tirano-golpeado": [["recibir", 0.3]], "tirano-orden": [["zas", 2.65]],
  "trueno-cargar": [["campo", 0.8], ["golpe-fuerte", 2.6]], "trueno-muro": [["zas", 1.7], ["derrumbe", 1.9]], "trueno-lanzar": [["zas", 0.3]], "trueno-atrapar": [["golpe-seco", 3.6]], "trueno-vuelo": [["despegue", 0.4]], "trueno-falla": [["mareo", 4]],
  "leyenda-alerta": [["golpe-seco", 0.45]], "leyenda-golpes": [["zas", 0.1], ["golpe-seco", 0.3]], "leyenda-desviar": [["escudo", 0], ["golpe-seco", 0.45]], "leyenda-guardia": [["zas", 0.3], ["zas", 2.6]],
  "leyenda-salto": [["zas", 0.1], ["golpe-fuerte", 0.55]], "leyenda-voltereta": [["zas", 0.25]], "leyenda-brinco": [["salto", 0.1], ["aterrizar", 0.9]],
  "engano-doble": [["conjuro", 1.5]], "engano-hielo": [["conjuro", 1.4]], "engano-descubierto": [["recibir", 0.1]], "engano-amenaza": [["golpe-seco", 2.7]], "engano-rodar": [["zas", 0.2]],
  "iman-despegue": [["levitar", 0.2]], "iman-aterrizar": [["aterrizar", 0.4]], "iman-armar": [["arrancar", 0.4], ["golpe-seco", 1.6]], "iman-alto": [["campo", 2.6]], "iman-desafio": [["levitar", 0.2]], "iman-desafio2": [["levitar", 0.2]],
  "visor-barrido": [["conjuro", 0.3]], "visor-arriba": [["conjuro", 0.1]], "visor-abajo": [["conjuro", 0.1]], "visor-golpes": [["zas", 0.1], ["golpe-seco", 0.3]], "visor-ajustar": [["zas", 2.2]], "visor-pensar": [["gadget", 2.9]], "visor-animo": [["festejo", 0.3]],
  "jefe-recarga": [["campo", 0.6]], "jefe-apagado": [["mareo", 0.4]], "jefe-azote": [["derrumbe", 0.3]],
};

/** Personajes que suenan distinto con el mismo set: sable láser en Star Wars, bláster, varita en Harry Potter. */
const cambia = (ids: string, de: Record<string, string>): [string, Record<string, string>][] => ids.trim().split(/\s+/).map(id => [id, de]);
export const SONIDO_PROPIO: Readonly<Record<Id, Readonly<Record<string, string>>>> = Object.fromEntries([
  ...cambia("darth-vader darth-maul luke-skywalker anakin-skywalker yoda", { espada: "sable", desenvainar: "sable-encender" }),
  ...cambia("jango-fett mandaloriano", { disparo: "blaster", rifle: "blaster" }),
  ...cambia("harry-potter hermione-granger ron-weasley voldemort", { hechizo: "varita", conjuro: "varita" }),
  ...cambia("mace-windu darth-vader-minifig emperador-palpatine", { espada: "sable", desenvainar: "sable-encender" }),
  ...cambia("han-solo", { disparo: "blaster" }),
  ...cambia(`harry-potter-quidditch harry-potter-chamarra-abierta harry-potter-chamarra-azul harry-potter-dimensions
    hermione-chamarra voldemort-dimensions bellatrix-lestrange`, { hechizo: "varita", conjuro: "varita" }),
]);

// ---------- Efectos de los movimientos (Elías, 27 nov: «mejorar los efectos visuales de los disparos») ----------
// Mismo dibujo que los poderes (tools/personajes/efectos.js). `retraso` = segundo del clip en que sale, igual que su sonido.
// Mudos: el sonido ya lo pone SONIDOS_MOV en su segundo.
const BALA = "#ffd27a", BLASTER = "#ff3b30";
export const EFECTOS_MOV: Readonly<Record<string, readonly Efecto[]>> = {
  "pistola-disparar": [{ tipo: "disparo", desde: "mano_der", color: BALA, retraso: 0.3, mudo: true }],
  "dospistolas-disparar": [{ tipo: "disparo", modo: "doble", color: BALA, retraso: 0.2, tiros: [0, 0.25], mudo: true }],
  "rifle-disparar": [{ tipo: "disparo", modo: "rafaga", desde: "mano_der", color: BALA, retraso: 0.15, mudo: true }],
  "arco-disparar": [{ tipo: "disparo", modo: "flecha", desde: "mano_izq", color: "#cfe8ff", retraso: 0.75, mudo: true }],
  "hechicero-latigo": [{ tipo: "rayo", modo: "fino", desde: "mano_der", color: "#ff5a0a", dura: 0.5, mudo: true }],
  "hechicero-meditar": [{ tipo: "volar", color: "#ff5a0a", color2: "#ff9a2e", a: 0.25, dura: 4, mudo: true }],
  "hechicero-futuro": [{ tipo: "hechizo", desde: "torso", color: "#18e04a", retraso: 0.3, dura: 2.6, mudo: true }],
  "pato-baile": [{ tipo: "petalos", color: "#ff8fd0", color2: "#ffffff", retraso: 0.3, dura: 3, mudo: true }],
  "coloso-embestida": [{ tipo: "golpe", color: "#62ff6e", retraso: 1, dura: 0.7, mudo: true }],
  "coloso-furia": [{ tipo: "golpe", color: "#62ff6e", retraso: 1.5, dura: 0.9, mudo: true }],
  "armadura-descarga": [{ tipo: "onda", desde: "torso", color: "#bff0ff", retraso: 0.35, dura: 0.7, mudo: true }],
  "armadura-aterrizar": [{ tipo: "golpe", color: "#9fe2ff", retraso: 0.05, dura: 0.6, mudo: true }],
  "armadura-misil": [{ tipo: "disparo", desde: "mano_der", color: "#ffb13a", retraso: 0.4, mudo: true }],
  "blindaje-misil": [{ tipo: "disparo", desde: "mano_der", color: "#ffb13a", retraso: 0.3, mudo: true }],
  "blindaje-azote": [{ tipo: "golpe", color: "#ffd23a", retraso: 0.9, dura: 0.9, mudo: true }],
  "blindaje-muro": [{ tipo: "golpe", color: "#d8c7a8", retraso: 0.85, dura: 0.6, mudo: true }],
  "fiera-remate": [{ tipo: "golpe", color: "#4f8cff", retraso: 3.1, dura: 0.7, mudo: true }],
  "tirano-poder": [{ tipo: "hechizo", desde: "torso", color: "#3cff7a", retraso: 0.4, dura: 2.2, mudo: true }, { tipo: "onda", desde: "torso", color: "#3cff7a", retraso: 2.8, dura: 0.7, mudo: true }],
  "tirano-azote": [{ tipo: "golpe", color: "#3cff7a", retraso: 1.3, dura: 0.8, mudo: true }],
  "trueno-cargar": [{ tipo: "electrico", desde: "mano_der", color: "#7fd4ff", cielo: true, retraso: 0.9, dura: 2.2, mudo: true }],
  "trueno-muro": [{ tipo: "golpe", color: "#7fd4ff", retraso: 1.9, dura: 0.7, mudo: true }],
  ...Object.fromEntries([["golpes", 0.6], ["desviar", 1.3], ["guardia", 4], ["brinco", 1.1]].map(([m, dura]) => [`leyenda-${m}`, [{ tipo: "escudo", modo: "mano", desde: "mano_izq", dura: dura as number, mudo: true }]])),
  "leyenda-salto": [{ tipo: "golpe", color: "#ffffff", retraso: 0.6, dura: 0.6, mudo: true }],
  "engano-doble": [{ tipo: "invisible", color: "#3cff7a", retraso: 1.2, dura: 1.6, mudo: true }],
  "engano-hielo": [{ tipo: "hielo", desde: "mano_der", color: "#9fe8ff", retraso: 1.5, dura: 1.3, mudo: true, directo: true }],
  "iman-despegue": [{ tipo: "campo", color: "#b86bff", retraso: 0.2, dura: 1, mudo: true }],
  "iman-armar": [{ tipo: "hechizo", desde: "mano_der", color: "#b86bff", retraso: 0.4, dura: 1.6, mudo: true }],
  "iman-alto": [{ tipo: "onda", desde: "torso", color: "#b86bff", retraso: 2.7, dura: 0.8, mudo: true }],
  "visor-barrido": [{ tipo: "rayo", modo: "barre", desde: "cabeza", color: "#ff3b30", retraso: 0.3, dura: 3.2, mudo: true }],
  "visor-arriba": [{ tipo: "rayo", sube: 0.9, desde: "cabeza", color: "#ff3b30", retraso: 0.1, dura: 1.4, mudo: true }],
  "visor-abajo": [{ tipo: "rayo", sube: -0.45, desde: "cabeza", color: "#ff3b30", retraso: 0.1, dura: 1.4, mudo: true }],
  "jefe-pisoton": [{ tipo: "golpe", color: "#ff5ad1", retraso: 1.2, dura: 0.8, mudo: true }],
  "jefe-llegada": [{ tipo: "golpe", color: "#ff5ad1", retraso: 1.5, dura: 0.8, mudo: true }],
  "jefe-azote": [{ tipo: "golpe", color: "#ff5ad1", retraso: 0.3, dura: 0.8, mudo: true }],
  "fuerza-golpe-muro": [{ tipo: "golpe", color: "#d8c7a8", retraso: 0.85, dura: 0.6, mudo: true }],
  "fuerza-azotar": [{ tipo: "golpe", color: "#d8c7a8", retraso: 0.9, dura: 0.6, mudo: true }],
};

/** Efectos de un movimiento para un personaje: con bláster (sonido propio) la bala es roja. */
export function efectosDe(id: Id, mov: string): Efecto[] {
  const blaster = SONIDO_PROPIO[id]?.disparo === "blaster";
  return (EFECTOS_MOV[mov] ?? []).map(e => (blaster && e.tipo === "disparo" ? { ...e, color: BLASTER } : { ...e }));
}

/** Sonidos de un movimiento («<set>-<mov>») para un personaje, ya con sus cambios. */
export function sonidosDe(id: Id, mov: string): { cual: string; t: number }[] {
  const propio = SONIDO_PROPIO[id] ?? {};
  return (SONIDOS_MOV[mov] ?? []).map(([s, t]) => ({ cual: propio[s] ?? s, t }));
}
