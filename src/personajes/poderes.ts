// Poderes de personaje (Elías, 27 nov 2026): el movimiento sale del GLB «poderes» del juego (bloque `poderes` de la ficha,
// laboratorio-iron-man/herramientas/entregar_poderes.py) y las luces y elementos los dibuja tools/personajes/efectos.js.
// Aquí solo hay datos: qué poderes se ofrecen, en qué orden, con qué nombre y con qué efecto. Agregar uno no cambia el motor.
// Un poder que la ficha no trae (o que aquí no tiene efecto) no se ofrece.
import type { Id } from "./tipos";

export type TipoEfecto = "rayo" | "electrico" | "fuego" | "telarana" | "escudo" | "invisible" | "encoger" | "golpe" | "onda" | "campo"
  | "hechizo" | "volar" | "estirar" | "hielo" | "hormigas" | "velocidad" | "disparo" | "portal" | "graznido" | "petalos";
export interface Efecto {
  tipo: TipoEfecto;
  /** Hueso lógico de donde sale (cabeza, mano_der, mano_izq, torso). */
  desde?: "cabeza" | "mano_der" | "mano_izq" | "torso";
  color?: string;
  color2?: string;
  /** Segundos desde que empieza el clip hasta que sale el efecto. */
  retraso?: number;
  /** Segundos que dura el efecto. */
  dura?: number;
  /** Rayo que baja del cielo (Tormenta, Thor). */
  cielo?: boolean;
  /** fuego: "cuerpo" (se enciende entero) o bola; telaraña: "arriba" (columpio); rayo: "fino" o "furia" (abanico sin control hacia arriba);
   *  disparo: "doble" (alterna manos), "rafaga" (3 tiros) o "flecha". */
  modo?: "cuerpo" | "cabeza" | "arriba" | "fino" | "doble" | "rafaga" | "flecha" | "mano" | "barre" | "furia";
  /** disparo: segundo de cada tiro, contado desde `retraso`. */
  tiros?: number[];
  /** No pide su sonido (los movimientos de los sets ya suenan con SONIDOS_MOV). */
  mudo?: boolean;
  /** Sale a su tiempo, sin esperar a que el brazo llegue al frente (brazos cortos de las figuras grandes). */
  directo?: boolean;
  /** encoger: tamaño al que llega (más de 1, crece); volar: altura en altos de figura. */
  a?: number;
  /** rayo: cuánto sube (o baja, negativo) por cada paso al frente. */
  sube?: number;
}
export interface PoderDef { nombre: string; efecto: Efecto; efectos?: Efecto[];
  /** Clave del clip en la ficha, si no es la del poder. */
  clip?: string;
  /** Corta el clip del juego en este segundo (cuando su final se ve mal) y vuelve a reposo. */
  hasta?: number;
  /** Repite el clip este tiempo (s) y luego vuelve a reposo (volar: flotar parado). */
  bucle?: number;
  /** Sale solo al elegir la figura en el selector (Cíclope sin visor, Elías 31 dic 2026). */
  alElegir?: boolean }

const AZUL = "#7fd8ff", ROJO = "#ff3b30", FUEGO = "#ff6a1a", AMARILLO = "#ffd23a", ELECTRICO = "#bfe3ff", VERDE = "#62ff6e";

/** Por personaje, en el orden en que se ofrecen (el primero es el poder principal: RT del mando). */
export const PODERES: Readonly<Record<Id, Readonly<Record<string, PoderDef>>>> = {
  "capitan-america": {
    escudo: { nombre: "Lanzar escudo", efecto: { tipo: "escudo", desde: "mano_der", color: "#ffffff", retraso: 0.35, dura: 1.4 } },
    correr: { nombre: "Carrera de supersoldado", bucle: 2.2, efecto: { tipo: "velocidad", color: "#4f8cff", color2: "#ffffff", retraso: 0, dura: 2.2 } },
  },
  "mr-fantastico": {
    // El final de ARMZIP_STRETCH despega la cabeza (espera mallas del juego): se corta antes.
    estirar: { nombre: "Estirarse", hasta: 1.8, efecto: { tipo: "estirar", retraso: 0.1, dura: 1.6 } },
    forma: { nombre: "Cambiar de forma", efecto: { tipo: "estirar", retraso: 0, dura: 1.2 } },
  },
  "mujer-invisible": {
    invisible: { nombre: "Volverse invisible", efecto: { tipo: "invisible", color: "#9fd6ff", retraso: 0.2, dura: 3 } },
    campo: { nombre: "Campo de fuerza", efecto: { tipo: "campo", color: "#7fc8ff", retraso: 0.2, dura: 2.2 } },
  },
  "antorcha-humana": {
    encender: { nombre: "¡Llamas!", efecto: { tipo: "fuego", modo: "cuerpo", color: FUEGO, color2: AMARILLO, retraso: 0.2, dura: 2.6 } },
    fuego: { nombre: "Bola de fuego", efecto: { tipo: "fuego", desde: "mano_der", color: FUEGO, color2: AMARILLO, retraso: 0.25, dura: 1 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: FUEGO, color2: AMARILLO, dura: 3 },
      efectos: [{ tipo: "fuego", modo: "cuerpo", color: FUEGO, color2: AMARILLO, dura: 3 }] },
  },
  "la-mole": {
    golpe: { nombre: "Golpe al piso", efecto: { tipo: "golpe", color: "#ffb347", retraso: 0.6, dura: 0.8 } },
    aplauso: { nombre: "Aplauso de trueno", efecto: { tipo: "onda", desde: "mano_der", color: "#ffffff", retraso: 0.45, dura: 0.7 } },
  },
  ciclope: {
    rayo: { nombre: "Rayo óptico", efecto: { tipo: "rayo", desde: "cabeza", color: ROJO, retraso: 0.15, dura: 1.4 } },
    barrido: { nombre: "Rayo sostenido", clip: "apuntar", efecto: { tipo: "rayo", desde: "cabeza", color: ROJO, retraso: 0.3, dura: 3 } },
  },
  // Sin visor no controla el rayo: se le escapa hacia arriba.
  ...Object.fromEntries(["ciclope-ojos-rojos", "ciclope-doomsday-ojos"].map(id => [id, {
    furia: { nombre: "Furia sin visor", alElegir: true, efecto: { tipo: "rayo", modo: "furia", desde: "cabeza", color: ROJO, retraso: 0.25, dura: 2 } },
    barrido: { nombre: "Rayo sostenido", clip: "apuntar", efecto: { tipo: "rayo", desde: "cabeza", color: ROJO, retraso: 0.3, dura: 3 } },
  } satisfies Record<string, PoderDef>])),
  gambito: { cartas: { nombre: "Cartas cargadas", efecto: { tipo: "rayo", desde: "mano_izq", color: "#ff4fd8", modo: "fino", retraso: 0.2, dura: 0.7 } } },
  "ant-man": {
    // El clip SHRINK del juego ya encoge y regresa: el efecto solo pone las chispas al encoger y al crecer.
    encoger: { nombre: "Encogerse", efecto: { tipo: "encoger", color: "#ff5a5a", a: 1, dura: 1.6 } },
    gigante: { nombre: "Gigante", clip: "hormigas", efecto: { tipo: "encoger", color: "#ff5a5a", a: 1.6, dura: 3 } },
    hormigas: { nombre: "Llamar hormigas", efecto: { tipo: "hormigas", retraso: 0.3, dura: 3 } },
  },
  thor: {
    // El primero es el de △. La Fuerza de Odín la pidió Elías (28 dic 2026, figura de Doomsday).
    odin: { nombre: "Fuerza de Odín", efecto: { tipo: "electrico", desde: "mano_der", color: ELECTRICO, cielo: true, retraso: 0.4, dura: 1.8 },
      efectos: [{ tipo: "onda", desde: "torso", color: ELECTRICO, retraso: 1.5, dura: 0.7 }] },
    martillo: { nombre: "Martillazo", efecto: { tipo: "golpe", color: ELECTRICO, retraso: 0.55, dura: 0.8 },
      efectos: [{ tipo: "electrico", desde: "mano_der", color: ELECTRICO, cielo: true, retraso: 0.45, dura: 0.6 }] },
    rayo: { nombre: "Rayo", efecto: { tipo: "electrico", desde: "mano_der", color: ELECTRICO, cielo: true, retraso: 0.3, dura: 1.6 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: "#ffffff", color2: ELECTRICO, dura: 3 } },
  },
  tormenta: {
    rayo: { nombre: "Rayos", efecto: { tipo: "electrico", desde: "mano_der", color: ELECTRICO, cielo: true, retraso: 0.2, dura: 1.8 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: "#ffffff", color2: "#cfe8ff", dura: 3 } },
  },
  iceman: {
    hielo: { nombre: "Rayo de hielo", efecto: { tipo: "hielo", desde: "mano_der", color: "#4fc3ff", retraso: 0.2, dura: 1.6 } },
  },
  "spider-man": {
    telarana: { nombre: "Telaraña", efecto: { tipo: "telarana", desde: "mano_der", retraso: 0.15, dura: 1.6 } },
    columpio: { nombre: "Columpiarse", efecto: { tipo: "telarana", desde: "mano_der", modo: "arriba", retraso: 0, dura: 2 } },
  },
  hulk: {
    // El primero es el de △ (Elías, 27 dic 2026: «su poder especial de aplauso que levanta rocas»).
    aplauso: { nombre: "Aplauso de trueno", efecto: { tipo: "onda", desde: "mano_der", color: "#ffffff", retraso: 0.5, dura: 0.8 },
      efectos: [{ tipo: "golpe", color: VERDE, retraso: 0.5, dura: 0.8 }] },
    golpe: { nombre: "Golpe al piso", efecto: { tipo: "golpe", color: VERDE, retraso: 0.7, dura: 0.9 } },
  },
  "iron-man": {
    repulsor: { nombre: "Repulsor", efecto: { tipo: "rayo", desde: "mano_der", color: AZUL, modo: "fino", retraso: 0.2, dura: 0.7 } },
    pecho: { nombre: "Rayo del pecho", efecto: { tipo: "rayo", desde: "torso", color: "#dff6ff", retraso: 0.5, dura: 1.2 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: "#9fe2ff", color2: "#ffffff", dura: 3 } },
  },
  "iron-man-clasico": {
    repulsor: { nombre: "Repulsor", efecto: { tipo: "rayo", desde: "mano_der", color: AZUL, modo: "fino", retraso: 0.2, dura: 0.7 } },
    pecho: { nombre: "Rayo del pecho", efecto: { tipo: "rayo", desde: "torso", color: "#dff6ff", retraso: 0.5, dura: 1.2 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: "#9fe2ff", color2: "#ffffff", dura: 3 } },
  },
  // Primera tanda de figuras nuevas (28 dic 2026). Los minijuegos usan los dos primeros.
  "iron-man-mk1": {
    llamas: { nombre: "Lanzallamas", efecto: { tipo: "fuego", desde: "mano_der", color: FUEGO, color2: AMARILLO, retraso: 0.35, dura: 1 } },
    golpe: { nombre: "Puño de hierro", efecto: { tipo: "golpe", color: "#d0d8e0", retraso: 0.2, dura: 0.6 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", color: FUEGO, color2: AMARILLO, dura: 3 } },
  },
  hulkbuster: {
    repulsor: { nombre: "Repulsor gigante", efecto: { tipo: "rayo", desde: "mano_der", color: AZUL, retraso: 0.15, dura: 0.9, directo: true } },
    golpe: { nombre: "Golpe al piso", efecto: { tipo: "golpe", color: AMARILLO, retraso: 0.7, dura: 0.9 } },
    volar: { nombre: "Volar", bucle: 2.4, efecto: { tipo: "volar", color: "#9fe2ff", color2: "#ffffff", dura: 2.4 } },
  },
  centinela: {
    pisoton: { nombre: "Pisotón", hasta: 2.2, efecto: { tipo: "golpe", color: "#ff5ad1", retraso: 1.2, dura: 0.9 } },
    rayo: { nombre: "Rayo de los ojos", efecto: { tipo: "rayo", desde: "cabeza", color: "#ff5ad1", retraso: 0.1, dura: 0.9 } },
    manos: { nombre: "Rayo de las manos", efecto: { tipo: "rayo", desde: "mano_der", color: "#ff9a3a", retraso: 0.3, dura: 1.2 } },
  },
  // Segunda tanda (28 dic 2026).
  "doctor-doom": {
    hechizo: { nombre: "Hechizo de Latveria", efecto: { tipo: "hechizo", desde: "mano_der", color: "#3cff7a", retraso: 0.5, dura: 1.4 } },
    piso: { nombre: "Piso electrificado", efecto: { tipo: "golpe", color: "#3cff7a", retraso: 1, dura: 0.9 },
      efectos: [{ tipo: "electrico", desde: "mano_izq", color: "#3cff7a", retraso: 1, dura: 1.2 }] },
    rayo: { nombre: "Rayo del guante", efecto: { tipo: "rayo", desde: "mano_der", color: "#3cff7a", retraso: 0.15, dura: 0.9 } },
  },
  bestia: {
    brinco: { nombre: "Salto salvaje", clip: "salto", efecto: { tipo: "golpe", color: "#4f8cff", retraso: 1.5, dura: 0.9 } },
    golpe: { nombre: "Golpe al piso", efecto: { tipo: "golpe", color: "#4f8cff", retraso: 0.9, dura: 0.8 } },
  },
  // Tercera tanda (28 dic 2026).
  magneto: {
    iman: { nombre: "Atraer con magnetismo", efecto: { tipo: "hechizo", desde: "mano_der", color: "#b86bff", retraso: 0.6, dura: 2.6 } },
    volar: { nombre: "Volar", bucle: 3, efecto: { tipo: "volar", a: 0.3, color: "#b86bff", color2: "#e0c8ff", dura: 3 } },
    campo: { nombre: "Campo magnético", clip: "jalon", efecto: { tipo: "campo", color: "#b86bff", retraso: 0.2, dura: 1.6 } },
  },
  loki: {
    hechizo: { nombre: "Hechizo verde", efecto: { tipo: "hechizo", desde: "mano_der", color: "#3cff7a", retraso: 0.1, dura: 1.6 } },
    copia: { nombre: "Desaparecer", efecto: { tipo: "invisible", color: "#3cff7a", retraso: 1.2, dura: 1.6 } },
    mente: { nombre: "Control mental", efecto: { tipo: "hechizo", desde: "cabeza", color: "#3cff7a", retraso: 1.6, dura: 1.6 } },
  },
  // Piloto de la bio (Elías, 28 dic 2026): graznido que avienta, el salto más alto, que cae aleteando, y sus flores.
  daisy: {
    graznido: { nombre: "Graznido", hasta: 1.6, efecto: { tipo: "graznido", desde: "cabeza", color: "#ff2f9e", retraso: 0.3, dura: 0.9 } },
    falda: { nombre: "Salto con aleteo", efecto: { tipo: "petalos", color: "#b86bff", color2: "#ffb3e0", retraso: 0.1, dura: 0.8 } },
    flores: { nombre: "Flores", efecto: { tipo: "petalos", desde: "mano_der", color: "#ff8fd0", color2: "#ffe27a", retraso: 0.2, dura: 1.4 } },
  },
  "doctor-strange": {
    hechizo: { nombre: "Hechizo", efecto: { tipo: "hechizo", desde: "mano_der", color: "#ffae3a", retraso: 0.1, dura: 1.8 } },
    levitar: { nombre: "Levitar", bucle: 3, efecto: { tipo: "volar", a: 0.3, color: "#ffae3a", color2: "#ffd27a", dura: 3 } },
  },
};

/**
 * Poderes prestados (Elías, 27 nov 2026: «a Superman volar, golpear y rayos con los ojos; a Flash correr rápido…»).
 * Un personaje sin GLB de poderes propio toma el movimiento del GLB de otro con el mismo esqueleto (`de` + `poder`: la
 * clave del clip en la ficha del donante) y, si quiere, cambia nombre, colores o efecto. Si el personaje trae poderes
 * propios, estos no se usan. Si el donante no está en el catálogo o es de otra familia, ese poder no se ofrece.
 */
export interface Prestado extends Partial<Omit<PoderDef, "efecto">> { de: Id; poder: string; efecto?: Partial<Efecto> }

const p = (de: Id, poder: string, extra: Omit<Prestado, "de" | "poder"> = {}): Prestado => ({ de, poder, ...extra });
const VOLAR_IM = p("iron-man", "volar"), REPULSOR = p("iron-man", "repulsor"), PECHO = p("iron-man", "pecho");
const TELA = p("spider-man", "telarana"), COLUMPIO = p("spider-man", "columpio");
const hechizo = (nombre: string, color: string) => p("doctor-strange", "hechizo", { nombre, efecto: { color } });
const LEVITAR = p("doctor-strange", "levitar");
const GOLPE = p("thor", "martillo", { nombre: "Supergolpe", efecto: { color: "#ffffff" }, efectos: [] });
const FUERZA = (color: string) => hechizo("La Fuerza", color);
const BLASTER = p("iron-man", "repulsor", { nombre: "Bláster", efecto: { color: "#ff8a3a" } });
const JETPACK = p("iron-man", "volar", { nombre: "Jetpack", efecto: { color: FUEGO, color2: AMARILLO } });
const GANCHO = p("spider-man", "columpio", { nombre: "Gancho", efecto: { color: "#b0b0b0" } });

const RAYO = (nombre: string, color: string) => p("iron-man", "repulsor", { nombre, efecto: { color } });
const TIRO = (nombre: string, modo?: Efecto["modo"], color = "#ffd27a") => p("iron-man", "repulsor", { nombre, efecto: { tipo: "disparo", color, modo } });
const PUNO = (nombre: string, color: string) => p("thor", "martillo", { nombre, efecto: { color }, efectos: [] });
const CORRE = (nombre: string, color: string, color2 = "#ffffff") => p("capitan-america", "correr", { nombre, bucle: 2.2, efecto: { tipo: "velocidad", color, color2, retraso: 0, dura: 2.2 } });
const JALA = (nombre: string, color: string) => p("spider-man", "telarana", { nombre, efecto: { color } });
const LANZA = (nombre: string, color: string) => p("capitan-america", "escudo", { nombre, efecto: { color } });
const SIGILO = (nombre: string) => p("mujer-invisible", "invisible", { nombre });
const FLOTA = (color: string, color2 = "#ffffff") => p("doctor-strange", "levitar", { efecto: { color, color2 } });
// Los grandes solo pueden usar los movimientos de otro grande.
const PISO = (nombre: string, color: string) => p("hulk", "golpe", { nombre, efecto: { color } });
const TRUENO = (nombre: string, efecto: Partial<Efecto> = {}) => p("hulk", "aplauso", { nombre, efecto, efectos: [] });

const SUPERMAN: Readonly<Record<string, Prestado>> = {
  volar: p("iron-man", "volar", { efecto: { color: "#ffffff", color2: "#9fd0ff" } }),
  golpe: GOLPE,
  rayo: p("ciclope", "rayo", { nombre: "Visión de calor", efecto: { color: "#ff2a1a" } }),
};

export const PRESTADOS: Readonly<Record<Id, Readonly<Record<string, Prestado>>>> = {
  superman: SUPERMAN,
  "omni-man": SUPERMAN,     // Elías, 27 nov 2026: «que tengan los poderes de Superman»
  homelander: SUPERMAN,
  flash: {
    correr: p("capitan-america", "correr", { nombre: "Supervelocidad", bucle: 2.2,
      efecto: { tipo: "velocidad", color: AMARILLO, color2: ROJO, retraso: 0, dura: 2.2 } }),
  },
  "mujer-maravilla": { lazo: p("spider-man", "telarana", { nombre: "Lazo de la verdad", efecto: { color: AMARILLO } }), golpe: GOLPE },
  "capitan-britania": { volar: VOLAR_IM, golpe: GOLPE },
  batman: { gancho: p("spider-man", "columpio", { nombre: "Gancho", efecto: { color: "#b0b0b0" } }) },
  "batman-returns": { gancho: p("spider-man", "columpio", { nombre: "Gancho", efecto: { color: "#b0b0b0" } }) },
  robin: { gancho: p("spider-man", "columpio", { nombre: "Gancho", efecto: { color: "#b0b0b0" } }) },
  "robin-lego-batman": { gancho: p("spider-man", "columpio", { nombre: "Gancho", efecto: { color: "#b0b0b0" } }) },
  "iron-man-mk42": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  "iron-patriot": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  "war-machine": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  rescue: { repulsor: REPULSOR, volar: VOLAR_IM },
  "iron-spider": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-negro": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-maguire": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-maguire-rota": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-maguire-sin-mascara": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-rojo-azul-rostro": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-clasico": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-clasico-rostro": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-golpeado-mascara": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-golpeado-lentes": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-arana": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-arana-rostro": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-rojo-negro": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-rojo-negro-lentes": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-holland-golpeado": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-cientifico": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-cientifico-mascara": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-cientifico-traje": { telarana: TELA, columpio: COLUMPIO },
  "ciclope-chamarra": { rayo: p("ciclope", "rayo"), barrido: p("ciclope", "barrido") },
  "ciclope-doomsday": { rayo: p("ciclope", "rayo"), barrido: p("ciclope", "barrido") },
  "ciclope-doomsday-chaqueta": { rayo: p("ciclope", "rayo"), barrido: p("ciclope", "barrido") },
  "doctor-doom-doomsday": { hechizo: p("doctor-doom", "hechizo"), piso: p("doctor-doom", "piso"), rayo: p("doctor-doom", "rayo") },
  "doctor-doom-doomsday-blanco": { hechizo: p("doctor-doom", "hechizo"), piso: p("doctor-doom", "piso"), rayo: p("doctor-doom", "rayo") },
  "doctor-doom-doomsday-sin-capucha": { hechizo: p("doctor-doom", "hechizo"), piso: p("doctor-doom", "piso"), rayo: p("doctor-doom", "rayo") },
  "doctor-doom-doomsday-sin-mascara": { hechizo: p("doctor-doom", "hechizo"), piso: p("doctor-doom", "piso"), rayo: p("doctor-doom", "rayo") },
  "groot-adolescente": { ramas: TRUENO("Ramas", { tipo: "telarana", color: "#8a5a2b" }), golpe: PISO("Raíces", "#8a5a2b") },
  "groot-adolescente-sonriente": { ramas: TRUENO("Ramas", { tipo: "telarana", color: "#8a5a2b" }), golpe: PISO("Raíces", "#8a5a2b") },
  "groot-adolescente-seis-brazos": { ramas: TRUENO("Ramas", { tipo: "telarana", color: "#8a5a2b" }), golpe: PISO("Raíces", "#8a5a2b") },
  "groot-adolescente-gancho": { ramas: TRUENO("Ramas", { tipo: "telarana", color: "#8a5a2b" }), golpe: PISO("Raíces", "#8a5a2b") },
  "gambito-pelicula": { cartas: p("gambito", "cartas") },
  "gambito-pelicula-cargado": { cartas: p("gambito", "cartas") },
  "wolverine-pelicula": { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  "wolverine-pelicula-sin-mascara": { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  "wolverine-pelicula-limpio": { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  "wolverine-pelicula-limpio-sin-mascara": { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  "superior-spider-man": { telarana: TELA, columpio: COLUMPIO },
  "spider-woman": { telarana: TELA, rayo: p("tormenta", "rayo", { nombre: "Descarga", efecto: { color: "#d8ff4a", cielo: false } }) },
  venom: { telarana: TELA, columpio: COLUMPIO },
  carnage: { telarana: p("spider-man", "telarana", { efecto: { color: "#e0262d" } }) },
  "capitan-america-clasico": { escudo: p("capitan-america", "escudo") },
  "steve-rogers": { escudo: p("capitan-america", "escudo"), correr: p("capitan-america", "correr") },
  "jane-foster": { rayo: p("thor", "rayo"), martillo: p("thor", "martillo") },
  "jean-grey": { telequinesis: hechizo("Telequinesis", "#ff5ad1"), levitar: LEVITAR },
  fenix: { telequinesis: hechizo("Fuerza Fénix", FUEGO), levitar: p("doctor-strange", "levitar", { efecto: { color: FUEGO, color2: AMARILLO } }) },
  "fenix-oscura": { telequinesis: hechizo("Fuerza Fénix", ROJO), levitar: p("doctor-strange", "levitar", { efecto: { color: ROJO, color2: FUEGO } }) },
  "profesor-x": { telepatia: hechizo("Telepatía", "#c58bff") },
  psylocke: { cuchilla: hechizo("Cuchilla psíquica", "#ff5ad1") },
  "emma-frost": { telepatia: hechizo("Telepatía", "#ffffff") },
  polaris: { magnetismo: hechizo("Magnetismo", VERDE), levitar: p("doctor-strange", "levitar", { efecto: { color: VERDE, color2: "#c8ffcc" } }) },
  havok: { plasma: p("iron-man", "pecho", { nombre: "Plasma", efecto: { color: "#ffb000" } }) },
  electro: { rayo: p("tormenta", "rayo", { nombre: "Descarga", efecto: { color: "#d8ff4a", cielo: false } }) },
  "silver-surfer": { volar: p("iron-man", "volar", { efecto: { color: "#e8f4ff", color2: "#ffffff" } }), rayo: p("iron-man", "repulsor", { nombre: "Energía cósmica", efecto: { color: "#e8f4ff" } }) },
  nova: { volar: VOLAR_IM, rayo: p("iron-man", "repulsor", { nombre: "Ráfaga", efecto: { color: AMARILLO } }) },
  falcon: { volar: p("iron-man", "volar", { efecto: { color: "#ffffff", color2: "#d0d0d0" } }) },
  pyro: { fuego: p("antorcha-humana", "fuego", { nombre: "Lanzallamas" }) },
  "ghost-rider": { llamas: p("antorcha-humana", "encender", { nombre: "Cráneo en llamas", efecto: { modo: "cabeza" } }), fuego: p("antorcha-humana", "fuego") },
  mysterio: { hechizo: hechizo("Ilusión", VERDE) },
  mandarin: { anillos: p("iron-man", "repulsor", { nombre: "Anillos", efecto: { color: "#ff5a5a" } }) },
  "star-lord": { blaster: BLASTER },
  avispa: { encoger: p("ant-man", "encoger", { efecto: { color: AMARILLO } }), gigante: p("ant-man", "gigante", { efecto: { color: AMARILLO } }), aguijon: p("iron-man", "repulsor", { nombre: "Aguijón", efecto: { color: AMARILLO } }) },
  "ms-marvel": { estirar: p("mr-fantastico", "estirar") },
  "super-skrull": { fuego: p("antorcha-humana", "fuego"), invisible: p("mujer-invisible", "invisible"), estirar: p("mr-fantastico", "estirar") },
  "harry-potter": { hechizo: hechizo("Hechizo", ROJO) },
  "hermione-granger": { hechizo: hechizo("Hechizo", AZUL) },
  "ron-weasley": { hechizo: hechizo("Hechizo", AMARILLO) },
  voldemort: { hechizo: hechizo("Hechizo", "#3cff3c") },
  "darth-vader": { fuerza: FUERZA(ROJO) },
  "darth-maul": { fuerza: FUERZA(ROJO) },
  "luke-skywalker": { fuerza: FUERZA(AZUL) },
  "anakin-skywalker": { fuerza: FUERZA(AZUL) },
  yoda: { fuerza: FUERZA(VERDE), levitar: p("doctor-strange", "levitar", { efecto: { color: VERDE, color2: "#c8ffcc" } }) },
  mandaloriano: { volar: JETPACK, blaster: BLASTER },
  "jango-fett": { volar: JETPACK, blaster: BLASTER },
  // Tanda 2 y figuras LDraw sin poderes (Elías, 27 nov 2026: «que todos tengan movimientos que puedan ir con ellos»).
  "superman-ojos-rojos": SUPERMAN,
  "mujer-maravilla-clasica": { lazo: p("spider-man", "telarana", { nombre: "Lazo de la verdad", efecto: { color: AMARILLO } }), golpe: GOLPE },
  "thor-minifig": { rayo: p("thor", "rayo"), martillo: p("thor", "martillo"), volar: p("thor", "volar") },
  "tormenta-minifig": { rayo: p("tormenta", "rayo"), volar: p("tormenta", "volar") },
  "iron-man-mk42-minifig": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  "iron-man-mk6": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  "iron-man-mk7": { repulsor: REPULSOR, pecho: PECHO, volar: VOLAR_IM },
  "spider-man-minifig": { telarana: TELA, columpio: COLUMPIO },
  "spider-man-simbionte": { telarana: TELA, columpio: COLUMPIO },
  "spider-gwen": { telarana: TELA, columpio: COLUMPIO },
  "miles-morales": { telarana: TELA, columpio: COLUMPIO,
    descarga: p("tormenta", "rayo", { nombre: "Descarga venenosa", efecto: { color: "#ffe14a", cielo: false } }) },
  "batman-excalibur": { gancho: GANCHO }, "batman-logo-dorado": { gancho: GANCHO }, "batman-gris-oscuro": { gancho: GANCHO },
  "batman-gris-claro": { gancho: GANCHO }, "batman-logo-amarillo": { gancho: GANCHO }, batgirl: { gancho: GANCHO },
  "robin-dimensions": { gancho: GANCHO },
  "darth-vader-minifig": { fuerza: FUERZA(ROJO) },
  "emperador-palpatine": { rayos: p("tormenta", "rayo", { nombre: "Rayos Sith", efecto: { color: "#9fc4ff", cielo: false } }), fuerza: FUERZA(ROJO) },
  "mace-windu": { fuerza: FUERZA("#b04cff") },
  "han-solo": { blaster: BLASTER },
  "harry-potter-quidditch": { hechizo: hechizo("Hechizo", ROJO) },
  "harry-potter-chamarra-abierta": { hechizo: hechizo("Hechizo", ROJO) },
  "harry-potter-chamarra-azul": { hechizo: hechizo("Hechizo", ROJO) },
  "harry-potter-dimensions": { hechizo: hechizo("Hechizo", ROJO) },
  "hermione-chamarra": { hechizo: hechizo("Hechizo", AZUL) },
  "voldemort-dimensions": { hechizo: hechizo("Hechizo", "#3cff3c") },
  "bellatrix-lestrange": { hechizo: hechizo("Maldición", "#3cff3c") },
  "loki-minifig": { hechizo: hechizo("Hechizo", "#3cff7a") },
  elsa: { hielo: p("iceman", "hielo", { nombre: "Hielo", efecto: { color: "#bfefff" } }) },
  "mr-increible": { golpe: GOLPE },
  baymax: { volar: p("iron-man", "volar", { nombre: "Volar", efecto: { color: "#ff6a1a", color2: "#ffd23a" } }) },
  cyborg: { canon: p("iron-man", "repulsor", { nombre: "Cañón sónico", efecto: { color: "#7fd8ff" } }) },
  starfire: { volar: p("iron-man", "volar", { efecto: { color: VERDE, color2: "#c8ffcc" } }), rayo: p("iron-man", "repulsor", { nombre: "Starbolt", efecto: { color: VERDE } }) },
  raven: { hechizo: hechizo("Magia oscura", "#b86bff"), levitar: p("doctor-strange", "levitar", { efecto: { color: "#b86bff", color2: "#e0c8ff" } }) },
  bombon: { volar: p("iron-man", "volar", { efecto: { color: "#ff7ac8", color2: "#ffffff" } }), rayo: p("ciclope", "rayo", { nombre: "Rayo", efecto: { color: "#ff7ac8" } }) },
  burbuja: { volar: p("iron-man", "volar", { efecto: { color: "#7fd8ff", color2: "#ffffff" } }), rayo: p("ciclope", "rayo", { nombre: "Rayo", efecto: { color: "#7fd8ff" } }) },
  bellota: { volar: p("iron-man", "volar", { efecto: { color: VERDE, color2: "#ffffff" } }), rayo: p("ciclope", "rayo", { nombre: "Rayo", efecto: { color: VERDE } }) },
  "marvin-marciano": { blaster: p("iron-man", "repulsor", { nombre: "Pistola de rayos", efecto: { color: VERDE } }) },
  // Que nadie se quede sin poder (Elías, 27 dic 2026). Versiones de película: los mismos de su versión de cómic.
  "doctor-strange-pelicula": { portal: p("doctor-strange", "aparecer", { nombre: "Portal", efecto: { tipo: "portal", color: "#ff9a2e", retraso: 0, dura: 1.5 } }), levitar: LEVITAR, hechizo: p("doctor-strange", "hechizo", { nombre: "Escudo de mandala", efecto: { color: "#ffb347" } }) },
  "ant-man-pelicula": { encoger: p("ant-man", "encoger"), gigante: p("ant-man", "gigante"), hormigas: p("ant-man", "hormigas") },
  "avispa-pelicula": { encoger: p("ant-man", "encoger", { efecto: { color: AMARILLO } }), gigante: p("ant-man", "gigante", { efecto: { color: AMARILLO } }), aguijon: RAYO("Aguijón", AMARILLO) },
  "duende-verde": { bomba: p("antorcha-humana", "fuego", { nombre: "Bomba calabaza" }), volar: FLOTA("#7bff5a", "#b86bff") },
  "duende-verde-pelicula": { bomba: p("antorcha-humana", "fuego", { nombre: "Bomba calabaza" }), risa: PUNO("Furia del Duende", VERDE) },
  "mysterio-pelicula": { hechizo: hechizo("Ilusión", VERDE), levitar: FLOTA(VERDE) },
  "mysterio-pelicula-casco": { hechizo: hechizo("Ilusión", VERDE), levitar: FLOTA(VERDE) },
  "electro-pelicula": { rayo: p("tormenta", "rayo", { nombre: "Descarga", efecto: { color: "#5ab4ff", cielo: false } }), levitar: FLOTA("#5ab4ff") },
  "star-lord-pelicula": { blaster: BLASTER, volar: JETPACK },
  "star-lord-pelicula-casco": { blaster: BLASTER, volar: JETPACK },
  "star-lord-pelicula-abierto": { blaster: BLASTER, volar: JETPACK },
  "gamora-pelicula": { espada: PUNO("Godslayer", "#c8ff8a"), velocidad: CORRE("Asalto", VERDE) },
  "drax-pelicula": { furia: PUNO("Furia de Drax", ROJO) },
  "hawkeye-pelicula": { flecha: TIRO("Flecha explosiva", "flecha", FUEGO), gancho: GANCHO },
  "bruja-escarlata": { caos: hechizo("Magia del caos", ROJO), levitar: FLOTA(ROJO, "#ff9ad0") },
  vision: { rayo: p("ciclope", "rayo", { nombre: "Gema de la Mente", efecto: { color: AMARILLO } }), levitar: FLOTA(AMARILLO) },
  "capitana-marvel": { fotones: RAYO("Ráfaga de fotones", "#ffb347"), volar: p("iron-man", "volar", { efecto: { color: "#ffb347", color2: "#fff2c0" } }) },
  // Marvel.
  "black-panther": { garras: PUNO("Energía cinética", "#b86bff"), velocidad: CORRE("Pantera", "#b86bff") },
  "black-widow": { aguijon: p("tormenta", "rayo", { nombre: "Mordida de viuda", efecto: { color: AZUL, cielo: false } }), gancho: GANCHO },
  hawkeye: { flecha: TIRO("Flecha explosiva", "flecha", "#b86bff"), gancho: GANCHO },
  "nick-fury": { pistola: TIRO("Doble disparo", "doble") },
  "she-hulk": { golpe: PUNO("Golpe esmeralda", VERDE) },
  "bruce-banner": { gamma: PUNO("Rabia gamma", VERDE) },
  "tony-stark": { repulsor: RAYO("Guante repulsor", AZUL) },
  "peter-parker": { telarana: TELA },
  "gwen-stacy": { telarana: TELA },
  "mary-jane": { correr: CORRE("A escena", "#ff6a3a") },
  "pepper-potts": { repulsor: RAYO("Guante repulsor", AZUL) },
  "stan-lee": { hechizo: hechizo("¡Excelsior!", AMARILLO) },
  buitre: { volar: p("iron-man", "volar", { efecto: { color: VERDE, color2: "#ffffff" } }), garra: JALA("Garras", "#7bbf5a") },
  "craneo-rojo": { cubo: RAYO("Teseracto", "#4fb8ff") },
  "dientes-de-sable": { garras: PUNO("Zarpazo", "#ffb347") },
  "doctor-octopus": { tentaculos: JALA("Tentáculos", "#9aa4ad"), golpe: PUNO("Golpe de tentáculos", "#9aa4ad") },
  "hombre-de-arena": { arena: PUNO("Tormenta de arena", "#d9b36a"), estirar: p("mr-fantastico", "estirar", { nombre: "Puños de arena" }) },
  kraven: { lanza: LANZA("Lanza", "#c98a4a") },
  mistica: { invisible: SIGILO("Camuflaje") },
  modok: { mente: p("ciclope", "rayo", { nombre: "Rayo mental", efecto: { color: AMARILLO } }), levitar: FLOTA(AMARILLO) },
  taskmaster: { escudo: LANZA("Lanzar escudo", "#ff9a3a"), flecha: TIRO("Flecha", "flecha") },
  viper: { veneno: hechizo("Veneno", VERDE) },
  whiplash: { latigo: JALA("Látigo eléctrico", "#ffb000") },
  blade: { espada: PUNO("Espadazo", "#e8f4ff"), velocidad: CORRE("Cazador", ROJO) },
  daredevil: { baston: LANZA("Bastón", ROJO), gancho: GANCHO },
  deadpool: { pistolas: TIRO("Doble pistola", "doble"), puf: CORRE("Teletransporte", ROJO, "#b0b0b0") },
  elektra: { sai: LANZA("Sai", ROJO) },
  "gata-negra": { gancho: GANCHO, suerte: hechizo("Mala suerte", "#ffffff") },
  "iron-fist": { puno: PUNO("Puño de hierro", AMARILLO) },
  "moon-knight": { dardo: LANZA("Dardo luna", "#ffffff"), levitar: FLOTA("#ffffff", "#cfe0ff") },
  odin: { gungnir: RAYO("Gungnir", AMARILLO) },
  punisher: { rifle: TIRO("Ráfaga", "rafaga") },
  sif: { espada: PUNO("Espada de Asgard", "#cfe8ff") },
  "soldado-del-invierno": { brazo: PUNO("Brazo de metal", "#d0d8e0"), rifle: TIRO("Ráfaga", "rafaga") },
  "soldado-del-invierno-minifig": { brazo: PUNO("Brazo de metal", "#d0d8e0"), rifle: TIRO("Ráfaga", "rafaga") },
  wolverine: { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  "wolverine-mascara": { garras: PUNO("Garras de adamantio", "#e8f4ff"), furia: CORRE("Furia", AMARILLO) },
  gamora: { espada: PUNO("Godslayer", "#c8ff8a"), velocidad: CORRE("Asalto", VERDE) },
  drax: { furia: PUNO("Furia de Drax", ROJO) },
  rocket: { canon: p("iron-man", "pecho", { nombre: "Cañón enorme", efecto: { color: FUEGO, desde: "mano_der" } }) },
  arcangel: { volar: p("iron-man", "volar", { efecto: { color: "#cfe0ff", color2: "#b86bff" } }), plumas: TIRO("Plumas de metal", "rafaga", "#cfe0ff") },
  abominacion: { aplauso: TRUENO("Rugido"), golpe: PISO("Golpe al piso", "#a8c85a") },
  coloso: { golpe: PISO("Puño de acero", "#d0d8e0") },
  "duende-verde-ultimate": { fuego: TRUENO("Bola de fuego", { tipo: "fuego", color: FUEGO, color2: AMARILLO }), golpe: PISO("Golpe al piso", VERDE) },
  groot: { ramas: TRUENO("Ramas", { tipo: "telarana", color: "#8a5a2b" }), golpe: PISO("Raíces", "#8a5a2b") },
  "hulk-rojo": { aplauso: p("hulk", "aplauso", { nombre: "Aplauso de fuego", efecto: { color: FUEGO } }), golpe: PISO("Golpe al piso", ROJO) },
  juggernaut: { embestida: PISO("Imparable", ROJO), aplauso: TRUENO("Cabezazo") },
  kingpin: { golpe: PISO("Pisotón", "#ffffff") },
  lagarto: { cola: TRUENO("Coletazo", { color: VERDE }), golpe: PISO("Golpe al piso", VERDE) },
  rino: { embestida: PISO("Embestida", "#b0b0b0") },
  thanos: { guante: TRUENO("Guantelete", { tipo: "rayo", color: "#b86bff" }), golpe: PISO("Golpe al piso", "#b86bff") },
  "venom-grande": { simbionte: TRUENO("Simbionte", { tipo: "telarana", color: "#2a2a35" }), golpe: PISO("Golpe al piso", "#8a5cff") },
  // DC y las demás sagas.
  ...Object.fromEntries(["batman-pattinson", "bruce-pattinson"].map(id => [id, { bengala: p("antorcha-humana", "fuego", { nombre: "Bengala roja", efecto: { color: "#ff0a06", color2: "#ff2010" } }), gancho: GANCHO }])),
  "bruce-wayne": { gancho: GANCHO }, "chico-bestia": { salto: PUNO("Gorila", VERDE) }, "harley-quinn": { mazo: PUNO("Mazo", "#ff5ad1") },
  joker: { gas: hechizo("Gas de la risa", VERDE) }, "joker-clasico": { gas: hechizo("Gas de la risa", VERDE) }, "joker-caballero-oscuro": { gas: hechizo("Gas de la risa", VERDE) },
  taz: { giro: CORRE("Torbellino", "#c98a4a", "#e8d2a8") },
  sonic: { correr: CORRE("Supersónico", "#2f7bff") }, "speedy-gonzalez": { correr: CORRE("¡Ándale!", AMARILLO, ROJO) },
  "bugs-bunny": { zanahoria: TIRO("Zanahoria", "flecha", FUEGO) }, "lola-bunny": { canasta: LANZA("Balonazo", FUEGO) }, "pato-lucas": { rabieta: CORRE("Rabieta", "#ffffff") },
  coyote: { acme: p("antorcha-humana", "fuego", { nombre: "Dinamita" }) }, silvestre: { zarpazo: PUNO("Zarpazo", ROJO) }, piolin: { volar: p("iron-man", "volar", { efecto: { color: AMARILLO } }) },
  "c-3po": { luz: hechizo("Seis millones de idiomas", AMARILLO) },
  "jack-sparrow": { pistola: TIRO("Disparo pirata"), espada: PUNO("Espadazo", "#e8f4ff") },
  finn: { espada: PUNO("Espada demoníaca", ROJO) }, jake: { estirar: p("mr-fantastico", "estirar"), gigante: p("ant-man", "gigante", { nombre: "Jake gigante", efecto: { color: AMARILLO } }) },
  et: { dedo: hechizo("Dedo luminoso", FUEGO), levitar: FLOTA(AMARILLO) }, gizmo: { canto: hechizo("Canto", AMARILLO) },
  "doc-brown": { rayo: p("tormenta", "rayo", { nombre: "1.21 gigawatts" }) }, "marty-mcfly": { patineta: CORRE("Patineta", "#ff5ad1", AZUL), guitarra: p("thor", "martillo", { nombre: "Guitarrazo", efecto: { tipo: "onda", color: AMARILLO }, efectos: [] }) },
  "mickey-mouse": { magia: hechizo("Magia", AZUL) }, "minnie-mouse": { magia: hechizo("Moños", "#ff5a8a") }, "pato-donald": { rabieta: PUNO("Rabieta", ROJO) },
  animal: { bateria: PUNO("Solo de batería", FUEGO) }, fozzie: { chiste: hechizo("Chiste malo", FUEGO) }, "miss-piggy": { karate: PUNO("¡Hi-yá!", "#ff7ac8") },
  "bart-simpson": { patineta: CORRE("Patineta", AMARILLO) }, "homero-simpson": { panza: PUNO("Panzazo", AMARILLO) }, "marge-simpson": { regano: hechizo("Regaño", AZUL) },
  krusty: { pastel: LANZA("Pastelazo", "#ffffff") }, "ned-flanders": { fe: hechizo("Hola, holita", VERDE) },
  "pedro-picapiedra": { boliche: PUNO("¡Yabba dabba doo!", FUEGO) }, shaggy: { correr: CORRE("¡Un fantasma!", VERDE) }, "sheldon-cooper": { mente: hechizo("Bazinga", ROJO) },
  "don-alvur": { magia: hechizo("Truco de feria", AMARILLO) },
  ...Object.fromEntries(["cristiano-ronaldo", "cristiano-ronaldo-madrid-2018", "cristiano-ronaldo-united-2008", "kylian-mbappe", "lionel-messi", "vinicius-junior"]
    .map(id => [id, { balon: LANZA("Balonazo", "#ffffff"), sprint: CORRE("Sprint", VERDE) }])),
  marceline: { volar: p("doctor-strange", "levitar", { nombre: "Flotar", efecto: { color: "#ff5a7a", color2: "#ffc0cc" } }) },
};

/** Un poder listo para la escena: el GLB y el clip (null si se dibuja solo el efecto), y sus efectos. */
export interface PoderPlano { id: string; nombre: string; glb: string; clip: string; efectos: Efecto[]; hasta?: number; bucle?: number; alElegir?: boolean;
  /** Movimientos: sonidos y el segundo del clip en que suenan (sets.ts SONIDOS_MOV). */ sonidos?: { cual: string; t: number }[] }
