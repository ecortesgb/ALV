// Protagonistas de la Arena (29 dic 2026, 31 en cuatro tandas): personajes con rasgo, poder, definitiva y punto débil propios. Con
// `?protagonistas=0` nadie es protagonista y la Arena queda como antes. Solo datos: las reglas están en arena.ts, el poder es una
// clase de arena-poderes.ts, la definitiva una forma de arena-formas.ts, y lo que se ve en tools/personajes/minijuegos/arena-protagonistas.js.
import { principalDe } from "../estilos";
import type { Clase } from "./arena-poderes";
import type { Forma } from "./arena-formas";
import type { Bajada, ModoVuelo } from "./arena-caidas";

export type Prota = "arana" | "strange" | "flash" | "joker" | "garras"
  | "murcielago" | "engano" | "iman" | "sith" | "pantera" | "simbionte" | "mercenario"
  | "acero" | "amazona" | "arlequin" | "maestro" | "cazador" | "erizo" | "mago" | "forajido" | "viltrumita" | "patriota"
  | "hierro" | "capitan" | "arbol" | "cartas" | "hormiga" | "optico" | "coloso" | "trueno" | "antorcha";
export interface DatosProta { clase: Clase; poder: string; forma: Forma; color: string; /** Con cuánta vida empieza y hasta dónde se cura. */ vida: number; rasgo: string; debil: string; /** Cómo vuela (nulo: aunque su ficha diga que vuela, aquí no) y cómo baja de la nave; sin esto, lo de su ficha. */ vuelo?: ModoVuelo | null; baja?: Bajada; /** Su transformación, si dura o hace algo distinto a lo de siempre (arena-formas.ts). */ dura?: number; que?: string }
export const PROTA: Readonly<Record<Prota, DatosProta>> = {
  arana: { clase: "pegajosa", poder: "Telaraña al piso", forma: "redada", color: "#e8edf5", vida: 85, rasgo: "Te avisa si te apuntan por la espalda", debil: "Poca vida" },
  strange: { clase: "portal", poder: "Portales", forma: "abismo", color: "#ff9a2e", vida: 100, rasgo: "Caes flotando", debil: "Recarga lenta" },
  flash: { clase: "regreso", poder: "Regreso en el tiempo", forma: "lento", color: "#ffd21f", vida: 44, rasgo: "A toda velocidad las balas no te dan y pegas al pasar", debil: "Quieto o cansado cae con dos tiros" },
  joker: { clase: "caja", poder: "Caja sorpresa", forma: "gas", color: "#7be04a", vida: 100, rasgo: "Recargas en cuanto alguien cae en tu trampa", debil: "Débil de frente" },
  garras: { clase: "zarpazo", poder: "Salto con garras", forma: "inmortal", color: "#ffc52e", vida: 100, rasgo: "Te curas si pasas un rato sin daño", debil: "No pega de lejos" },
  murcielago: { clase: "humo", poder: "Bomba de humo", forma: "noche", color: "#5b6cff", vida: 100, rasgo: "Por la espalda pegas más", debil: "De frente aguanta como cualquiera" },
  engano: { clase: "copia", poder: "Copia", forma: "copias", color: "#3fe08a", vida: 100, rasgo: "Agachado y quieto casi no se te ve", debil: "Pega menos" },
  iman: { clase: "imanta", poder: "Regresar balas", forma: "chatarra", color: "#c04be8", vida: 100, rasgo: "Flotas: las trampas del piso no te hacen nada", debil: "Los golpes de cerca le duelen más" },
  sith: { clase: "asfixia", poder: "Levantar", forma: "silencio", color: "#ff3b3b", vida: 100, rasgo: "Caminando recibes menos daño", debil: "No corre" },
  pantera: { clase: "cinetica", poder: "Energía cinética", forma: "caceria", color: "#a06bff", vida: 100, rasgo: "No te oyen llegar", debil: "De lejos pega menos" },
  simbionte: { clase: "tentaculo", poder: "Tentáculo", forma: "devora", color: "#8fa3d8", vida: 110, rasgo: "Trepas cualquier pared: salta y empuja hacia ella", debil: "El fuego y las explosiones le duelen más" },
  mercenario: { clase: "puf", poder: "Teletransporte", forma: "balacera", color: "#ff4a4a", vida: 90, rasgo: "Una vez por partida te levantas solo", debil: "Sus tiros pegan menos" },
  acero: { clase: "soplo", poder: "Supersoplo", forma: "meteoro", color: "#4a90ff", vida: 100, rasgo: "Vuelas: salta dos veces", debil: "Volar te cansa y algunas cajas traen kriptonita", vuelo: "poder", baja: "vuelo" },
  amazona: { clase: "lazo", poder: "Lazo de la verdad", forma: "combo", color: "#ffcf4a", vida: 100, rasgo: "Al caer de lo alto sacudes el piso", debil: "De lejos depende de las armas que encuentre", vuelo: null, baja: "directo" },
  arlequin: { clase: "mazo", poder: "Mazazo", forma: "ruleta", color: "#ff5fa8", vida: 95, rasgo: "Das una voltereta más en el aire", debil: "Ni ella sabe qué le va a salir", vuelo: null },
  maestro: { clase: "giro", poder: "Salto con sable", forma: "torbellino", color: "#8dff6a", vida: 70, rasgo: "Por tu tamaño es difícil atinarte", debil: "Chiquito también de vida", vuelo: null },
  cazador: { clase: "jet", poder: "Jetpack", forma: "silbadores", color: "#9fc4d8", vida: 100, rasgo: "Ves las huellas frescas de los demás", debil: "El jetpack se calienta: entre más vuela, más espera", vuelo: null, baja: "vuelo" },
  erizo: { clase: "bolita", poder: "Bolita", forma: "super", color: "#2f7bff", vida: 80, rasgo: "Corriendo juntas anillos, y los pierdes antes que la vida", debil: "Le cuesta frenar", vuelo: null },
  mago: { clase: "desarma", poder: "Expelliarmus", forma: "patronus", color: "#a9d8ff", vida: 85, rasgo: "La capa te cubre la espalda", debil: "Aguanta poco", vuelo: null },
  forajido: { clase: "descarga", poder: "Descarga elemental", forma: "musica", color: "#ff8a4a", vida: 100, rasgo: "Después del segundo salto flotas con las botas cohete", debil: "Sin su música pega poco", vuelo: null },
  viltrumita: { clase: "embestida", poder: "Embestida", forma: "sismo", color: "#ff3f52", vida: 100, rasgo: "Vuelas, y entre menos vida te queda más pegas", debil: "Las explosiones lo marean y lo bajan del vuelo", vuelo: "poder", baja: "vuelo" },
  patriota: { clase: "barrido", poder: "Mirada láser", forma: "desatado", color: "#ff2f6a", vida: 115, rasgo: "Vuelas y ves a los que tengas cerca tras las paredes", debil: "Su ego: después de cada baja todos ven dónde está", vuelo: "poder", baja: "vuelo" },
  hierro: { clase: "repulsor", poder: "Repulsor", forma: "hulkbuster", color: "#7ff0ff", vida: 100, rasgo: "Vuelas con los propulsores", debil: "Sin energía cae y queda lento", vuelo: "propulsores", baja: "vuelo" },
  capitan: { clase: "escudazo", poder: "Lanzar el escudo", forma: "carga", color: "#4a78ff", vida: 100, rasgo: "Tu escudo frena la mitad de los tiros de frente", debil: "Mientras el escudo vuela no lo cubre", vuelo: null, baja: "escudo" },
  arbol: { clase: "raices", poder: "Muro de raíces", forma: "domo", color: "#c0955a", vida: 108, rasgo: "Quieto echas raíces y te curas", debil: "Es lento y el fuego le duele más", vuelo: null },
  cartas: { clase: "cargado", poder: "Objeto cargado", forma: "abanico", color: "#ff4fd8", vida: 95, rasgo: "Cada tercera carta explota", debil: "Todo lo suyo llega cerca", vuelo: null },
  hormiga: { clase: "encoge", poder: "Encogerse", forma: "gigantesco", color: "#ff6a5a", vida: 105, rasgo: "Chiquito cabes por huecos y casi no te atinan", debil: "Chiquito aguanta menos y de gigante es blanco fácil", vuelo: null },
  optico: { clase: "laser", poder: "Rayo óptico", forma: "sinvisor", color: "#ff1f1f", vida: 108, rasgo: "Tu puntería es más firme", debil: "El rayo se queda sin carga", vuelo: null },
  coloso: { clase: "aplauso", poder: "Aplauso", forma: "hulk", color: "#5fd13a", vida: 70, rasgo: "Empiezas como Banner y cada golpe te enoja", debil: "Dura poco: al calmarse vuelve a ser Banner, con poca vida", que: "Nada te daña y rompes autos y cajas. Sin armas", dura: 18 },
  trueno: { clase: "relampago", poder: "Rayo", forma: "odin", color: "#8fd0ff", vida: 100, rasgo: "Los rayos de tu martillo saltan a otro rival", debil: "Con el poder de Odín no se cubre ni se cura", vuelo: "martillo", baja: "vuelo" },
  antorcha: { clase: "llamarada", poder: "Llamas", forma: "fuego", color: "#ff7a1a", vida: 115, rasgo: "Después del segundo salto planeas con fuego", debil: "El hielo y el soplo lo apagan" },
};
const DE: Readonly<Record<string, Prota>> = { "spider-man": "arana", "doctor-strange-pelicula": "strange", flash: "flash", joker: "joker", wolverine: "garras",
  batman: "murcielago", loki: "engano", magneto: "iman", "darth-vader": "sith", "black-panther": "pantera", venom: "simbionte", deadpool: "mercenario",
  superman: "acero", "mujer-maravilla": "amazona", "harley-quinn": "arlequin", yoda: "maestro", mandaloriano: "cazador", sonic: "erizo", "harry-potter": "mago", "star-lord-pelicula": "forajido", "omni-man": "viltrumita", homelander: "patriota",
  "iron-man": "hierro", "capitan-america": "capitan", groot: "arbol", gambito: "cartas", "ant-man": "hormiga", ciclope: "optico", hulk: "coloso", thor: "trueno", "antorcha-humana": "antorcha" };
export const protaDe = (id: string): Prota | null => { const p = principalDe(id); return Object.hasOwn(DE, p) ? DE[p]! : null; };

/** Flash: segundos corriendo para llegar al tope, cuánto más rápido va ahí, y a dónde regresa. */
export const RACHA = { sube: 1.2, baja: 0.5, tope: 0.8 } as const, REGRESO_MS = 3000;
/** Qué tan lento corre el tiempo para quien queda dentro de la burbuja de Flash. */
export const CAMARA_LENTA = 0.15;
/** Joker: cuántas cajas puede tener puestas, a qué distancia se activan, segundos que tarda en reventar ya activada, hasta dónde pega y cuánto dura puesta. */
export const CAJA = { tope: 3, cerca: 1.9, mecha: 0.45, radio: 4.2, dano: 55, dura: 90, frente: 1.05 } as const;
/** Spider-Man: la bola de telaraña viaja, así que se puede esquivar. */
export const TELA = { vel: 34, dura: 1.1, pega: 2, dano: 10 } as const;
/** Desde dónde le avisa: distancia y qué tan cerca de él pasa la mira. */
export const SENTIDO = { alcance: 60, margen: 1.6 } as const;
/** Strange: segundos abiertos, a qué distancia se cruzan, espera para volver a cruzar y qué tan rápido cae flotando. */
export const PORTAL = { dura: 14, cerca: 1.15, espera: 1.2, cae: 3.2 } as const;
/** Al que se le abre el piso: a cuántos, hasta dónde, desde qué alto cae y cuánto le duele. */
export const CAIDA = { cuantos: 3, alcance: 32, alto: 20, dano: 40 } as const;
/** Wolverine: segundos sin daño para empezar a curarse y vida por segundo; y su salto. */
export const SANA = { espera: 5, porSeg: 5 } as const, ZARPA = { dura: 0.75, vel: 18, sube: 7.5, alcance: 2.5, dano: 35 } as const;
/** Sus garras son su única arma. */
export const GARRAS = { dano: 21, cadaMs: 480, alcance: 3.6, vel: 1.08 } as const;

/** Batman por la espalda; Loki, Deadpool y Pantera de lejos: por cuánto se multiplica el daño que hacen. */
export const PEGA = { espalda: 1.18, engano: 0.88, mercenario: 0.85, lejos: 0.75, desde: 18 } as const;
/** Por cuánto se multiplica el que reciben: Magneto de cerca, Venom con fuego, Vader caminando y Pantera guardando. */
export const RECIBE = { cerca: 1.3, fuego: 1.35, paso: 0.88, guarda: 0.5 } as const;
/** Loki: cuántas copias caben y cuánto duran. */
export const COPIA = { tope: 3, dura: 8 } as const;
/** Vader: segundos que sostiene, a qué altura, cada cuánto lastima; y cuánto más rápido camina, porque no corre. */
export const ALZA = { dura: 1.2, alto: 2, cadaMs: 400, vel: 1.3 } as const;
/** Magneto: qué parte del daño regresa. Pantera: tope de lo que guarda y cuánto más corre cazando. Venom: qué tan rápido trepa, con cuánta vida se traga a alguien y cuánto se cura. */
export const REGRESA = 0.7, GUARDA_MAX = 55, CAZA_VEL = 1.25, TREPA_VEL = 5, DEVORA = { vida: 45, cura: 50, dano: 28 } as const;
/** Deadpool: con cuánta vida se levanta y milisegundos sin daño; su balacera. */
export const VUELVE = { vida: 45, salvo: 1200 } as const, BALACERA = { cadaMs: 250, dano: 5, alcance: 15 } as const;
/** Hasta dónde ve la CPU en la noche de Batman, y desde dónde oye a Pantera. */
export const NOCHE_VE = 9, SIGILO = 2.5;

/** Superman: cuánto más rápido gasta el vuelo y cuánto más rápido lo recupera; una de cada tantas cajas trae kriptonita, segundos sin poderes y cuánto más le duele. */
export const CANSA_VUELO = 4.5, REPONE_VUELO = 2.5, KRIPTONITA = { cada: 4, dura: 6, duele: 1.25 } as const;
/** Mujer Maravilla: qué tan rápido tiene que caer para sacudir, hasta dónde y cuánto; su lazo amarra y luego se ve a su equipo tras las paredes. */
export const SACUDE = { desde: 15, radio: 5.5, dano: 20 } as const, LAZO = { amarra: 1.8, revela: 8 } as const, COMBO_VEL = 1.2;
/** Harley: cómo sale volando el que recibe el mazo; lo que cura la suerte y segundos bailando. */
export const MAZO = { lanza: 16, sube: 10 } as const, RULETA = { cura: 45, baila: 2, radio: 9 } as const;
/** Yoda: su tamaño y su salto con giro. */
export const CHAPARRO = 0.65, GIRO = { dura: 0.7, vel: 14, sube: 8, radio: 2.7, dano: 30, empuja: 6, alza: 4 } as const;
/** Mandaloriano: misiles que persiguen. */
export const SILBA = { cuantos: 5, alcance: 45, vel: 21, dura: 3, dano: 13, gira: 4.5 } as const;
/** Los que se lanzan contra los demás (Sonic hecho bolita, Omni-Man volando): segundos, velocidad, cuánto voltean por segundo, hasta dónde pegan, cuánto y cómo avientan. */
export const BOLA: Partial<Record<Clase, { dura: number; vel: number; gira: number; radio: number; dano: number; empuja: number; alza: number }>> = {
  bolita: { dura: 1, vel: 17, gira: 2.2, radio: 1.8, dano: 22, empuja: 7, alza: 7 },
  embestida: { dura: 0.75, vel: 21, gira: 0.8, radio: 2.2, dano: 32, empuja: 13, alza: 6 },
};
/** Sonic: cuánto más corre (y de súper), qué tan rápido frena (los demás, 13), metros por anillo, cuántos caben y cuánto recibe de súper. */
export const ERIZO = { vel: 1.15, super: 1.4, frena: 3.5, metros: 5, tope: 20, recibe: 0.4 } as const;
/** Harry: lo que recibe por la espalda, milisegundos sin disparar si solo traía su pistola, y su ciervo: velocidad, cuánto cura y hasta dónde. */
export const CAPA_CUBRE = 0.65, DESARMA_MS = 2500, PATRONUS = { vel: 18, cura: 35, alcance: 40 } as const;
/** Star-Lord: qué tan rápido cae con las botas prendidas, cuánto más avanza, lo que pega sin música y segundos que aturde. */
export const BOTAS = { cae: 2.6, vel: 1.25 } as const, SIN_MUSICA = 0.85, ATURDE = 1.6;
/** Omni-Man: cuánto más pega con la vida en ceros, y segundos que lo marea una explosión (también lo baja del vuelo). */
export const IRA = 0.4, OIDO = 0.7;
/** Homelander: hasta dónde ve tras las paredes, qué tan abierto barre su mirada (coseno) y segundos que todos lo ven después de una baja. */
export const RAYOS_X = 24, BARRE = 0.9, EGO = 4;

/** Iron Man: cuánto más rápido gasta y repone el tanque, segundos lento si se le acaba, lo que gasta un repulsor en vuelo, y su empujón: al rival y a él. Hulkbuster: lo que recibe y qué tan rápido va. */
export const HIERRO = { gasta: 3, repone: 2.5, agota: 3.5, tiro: 0.08, avienta: 11, patea: 12 } as const, BUSTER = { recibe: 0.5, vel: 1.2 } as const;
/** Capitán América: qué parte de un tiro de frente pasa el escudo, y su carga (como `BOLA`). */
export const ESCUDO_PASA = 0.5, CARGA = { dura: 1.2, vel: 20, gira: 1, radio: 2.4, dano: 45, empuja: 12, alza: 8 } as const;
/** Groot: segundos quieto para echar raíces, vida por segundo, qué tan lento va y lo que le hace el fuego. */
export const RAIZ = { espera: 1.5, porSeg: 4, vel: 0.88, fuego: 1.4 } as const;
/** Su muro son columnas: cuántas, su ancho, su alto, cada cuánto van, a qué distancia salen, segundos que duran y cuántos muros caben. */
export const MURO = { columnas: 4, ancho: 1.4, alto: 2.9, separa: 1.25, lejos: 2.6, dura: 10, tope: 2 } as const;
/** Gambito: su tercera carta (hasta dónde y cuánto), qué parte del alcance de un arma le sirve, lo que deja cargado (como `CAJA`) y su baraja. */
export const CARTA = { cada: 3, radio: 3.2, dano: 14 } as const, CORTO = 0.55, CARGADO = { tope: 2, cerca: 2.4, mecha: 0.5, radio: 4.2, dano: 45, dura: 45 } as const, ABANICO = { cadaMs: 300, dano: 12, alcance: 17, abre: 0.62 } as const;
/** Ant-Man: chiquito corre más y le duele más; de gigante recibe menos y da zancadas. */
export const HORMIGA = { vel: 1.35, recibe: 1.25 } as const, GIGANTE = { recibe: 0.5, vel: 1.25 } as const;
/** Cíclope: qué tan cerrados le salen los tiros, cuánto más rápido gasta y repone el rayo, y sin visor: cada cuánto pega, cuánto, qué tan ancho y hasta dónde. */
export const VISOR = { firme: 0.5, gasta: 4, repone: 3.5 } as const, SIN_VISOR = { cadaMs: 200, dano: 8, ancho: 1.3, alcance: 48, /** A quién salpica donde pega: a esta distancia, la mitad del daño. */ salpica: 3.5 } as const;
/** Hulk: cuánto más lo enoja el daño, qué tan rápido cambia de rumbo (los demás, 13) y cuánto más pega y corre. Thor: a qué distancia salta su tiro y con cuánto; radio de su rayo. */
/** Hulk: segundos que dura; con cuánta vida queda Banner; de qué tan cerca rompe al correr, al golpear y al caer (y desde qué velocidad). */
export const CALMA = 60, ROMPE = { corre: 0.6, golpe: 3.4, cae: 3, desde: 12 } as const;
/** Flash: lo que hace al pasar corriendo junto a un rival. */
export const PASADA = { alcance: 2.1, dano: 45, cadaMs: 350 } as const;
/** Flash: desde qué racha esquiva balas y cuánto aguante le cuesta cada una. */
export const ESQUIVA = { desde: 0.4, gasta: 0.03 } as const;
export const BANNER = { enoja: 0.8, gira: 4, pega: 1, vel: 1.1 } as const, SALTA = { alcance: 9, parte: 0.4 } as const, RELAMPAGO = 3;
/** Antorcha: qué tan rápido cae planeando y cuánto más avanza; lo que recibe en llamas. */
export const PLANEA = { cae: 3, vel: 1.45 } as const, EN_LLAMAS = 0.75;

/** Definitivas que se marcan en el piso antes de pegar: radio, segundos de aviso y lo que les hace. */
export type TipoArea = "redada" | "abismo" | "lento" | "gas" | "humo" | "chatarra" | "silencio" | "devora"
  | "meteoro" | "confeti" | "torbellino" | "patronus" | "musica" | "sismo" | "domo";
export const AREA: Readonly<Record<TipoArea, { r: number; aviso: number; efecto: number }>> = {
  redada: { r: 10, aviso: 0.9, efecto: 3 },
  abismo: { r: 2.4, aviso: 1.1, efecto: 0 },
  lento: { r: 17, aviso: 0.8, efecto: 6 },
  gas: { r: 8, aviso: 1.1, efecto: 3 },
  humo: { r: 5, aviso: 0, efecto: 7 },
  chatarra: { r: 3, aviso: 1.3, efecto: 45 /* daño */ },
  silencio: { r: 15, aviso: 0.9, efecto: 8 },
  devora: { r: 4.5, aviso: 0.7, efecto: 0 },
  meteoro: { r: 6.5, aviso: 1.1, efecto: 48 /* daño */ },
  confeti: { r: 8, aviso: 0.9, efecto: 40 /* daño */ },
  torbellino: { r: 7.5, aviso: 0.7, efecto: 7 /* daño por jalón */ },
  patronus: { r: 3, aviso: 0.5, efecto: 42 /* daño */ },
  musica: { r: 7.5, aviso: 0.8, efecto: 9 /* daño por rebote, y lo mismo cura */ },
  sismo: { r: 11, aviso: 1.7, efecto: 62 /* daño */ },
  domo: { r: 7, aviso: 0.4, efecto: 7 },
};
/** Segundos que se quedan pegando después del aviso (las demás, un instante), y cada cuánto pegan. */
export const SIGUE: Partial<Record<TipoArea, number>> = { lento: AREA.lento.efecto, gas: 1.5, torbellino: 3, patronus: 2.4, musica: 7, domo: AREA.domo.efecto }, TICS: Partial<Record<TipoArea, number>> = { torbellino: 0.4, musica: 0.9 };
