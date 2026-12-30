// Transformaciones de la Arena (28 dic 2026): duran un par de minutos, se ganan jugando y siempre cuestan algo. Solo datos; las reglas están
// en arena.ts y lo que se ve en tools/personajes/minijuegos/arena-formas.js.
import type { Clase } from "./arena-poderes";
export type Forma = "hulk" | "odin" | "fuego"
  /** Definitivas de los protagonistas (arena-protagonistas.ts). */ | "redada" | "abismo" | "lento" | "gas" | "inmortal" | "noche" | "copias" | "chatarra" | "silencio" | "caceria" | "devora" | "balacera"
  | "meteoro" | "combo" | "ruleta" | "torbellino" | "silbadores" | "super" | "patronus" | "musica" | "sismo" | "desatado"
  | "hulkbuster" | "carga" | "domo" | "abanico" | "gigantesco" | "sinvisor";
export interface DatosForma {
  nombre: string; color: string; que: string; /** Segundos que dura. */ dura: number; talla: number;
  /** Lo que hace su poder mientras dura (nulo: ninguno) y cada cuánto. */ clase: Clase | null; poder: string; recarga: number;
  /** Con qué pelea en vez de las armas (nulo: las conserva). */ ataque: { dano: number; cadaMs: number; alcance: number } | null;
  /** Definitiva corta: el daño no le quita tiempo y al terminar no queda cansado. */ corta?: true;
}
export const FORMA: Readonly<Record<Forma, DatosForma>> = {
  hulk: { nombre: "Hulk", color: "#5fd13a", que: "Golpea, salta muy alto y las balas le hacen la mitad. Sin armas", dura: 120, talla: 1.2, clase: "fuerza", poder: "Aplauso", recarga: 4, ataque: { dano: 22, cadaMs: 700, alcance: 3.8 } },
  odin: { nombre: "Poder de Odín", color: "#8fd0ff", que: "Vuela sin gastar tanque y su rayo salta a otros dos. No se cubre ni se cura", dura: 120, talla: 1, clase: "rayo", poder: "Rayo de Odín", recarga: 3, ataque: null },
  fuego: { nombre: "En llamas", color: "#ff7a1a", que: "Vuela, lanza fuego y quema de cerca. Sin armas; el hielo lo apaga", dura: 120, talla: 1, clase: null, poder: "", recarga: 1, ataque: { dano: 18, cadaMs: 330, alcance: 45 } },
  redada: { nombre: "Red gigante", color: "#e8edf5", que: "Atrapa tres segundos a los que tengas cerca", dura: 1, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  abismo: { nombre: "Piso abierto", color: "#ff9a2e", que: "Abre el piso bajo tus rivales y los suelta desde arriba", dura: 1.2, talla: 1, clase: null, poder: "", recarga: 38, ataque: null, corta: true },
  lento: { nombre: "Cámara lenta", color: "#ffd21f", que: "Los que tengas cerca se mueven y disparan lento", dura: 6.8, talla: 1, clase: "regreso", poder: "Regreso en el tiempo", recarga: 6, ataque: null, corta: true },
  gas: { nombre: "Gas de la risa", color: "#7be04a", que: "Pone a bailar tres segundos a quien lo respire", dura: 1.2, talla: 1, clase: null, poder: "", recarga: 12, ataque: null, corta: true },
  inmortal: { nombre: "Imparable", color: "#ffc52e", que: "Diez segundos sin que puedan eliminarte", dura: 10, talla: 1, clase: "zarpazo", poder: "Salto con garras", recarga: 4, ataque: null, corta: true },
  noche: { nombre: "La noche", color: "#5b6cff", que: "Siete segundos: los demás casi no ven y tú los ves a todos", dura: 7, talla: 1, clase: "humo", poder: "Bomba de humo", recarga: 6, ataque: null, corta: true },
  copias: { nombre: "Tres copias", color: "#3fe08a", que: "Salen tres copias y puedes cambiar de lugar con ellas", dura: 8, talla: 1, clase: "trueque", poder: "Cambiar de lugar", recarga: 3, ataque: null, corta: true },
  chatarra: { nombre: "Lluvia de metal", color: "#c04be8", que: "Deja caer un contenedor sobre tres rivales", dura: 1.6, talla: 1, clase: null, poder: "", recarga: 15, ataque: null, corta: true },
  silencio: { nombre: "Lado oscuro", color: "#ff3b3b", que: "Apaga ocho segundos los poderes de los que tengas cerca", dura: 1.2, talla: 1, clase: null, poder: "", recarga: 14, ataque: null, corta: true },
  caceria: { nombre: "Cacería", color: "#a06bff", que: "Diez segundos corres más y ves a los rivales tras las paredes", dura: 10, talla: 1, clase: "cinetica", poder: "Energía cinética", recarga: 6, ataque: null, corta: true },
  devora: { nombre: "Devorar", color: "#8fa3d8", que: "Se traga a un rival cercano con poca vida y te cura", dura: 1, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  balacera: { nombre: "Balacera", color: "#ff4a4a", que: "Tres segundos girando y disparando a todos lados", dura: 3, talla: 1, clase: null, poder: "", recarga: 8, ataque: null, corta: true },
  meteoro: { nombre: "Caída del cielo", color: "#4a90ff", que: "Subes y caes a toda velocidad donde apuntas", dura: 1.2, talla: 1, clase: null, poder: "", recarga: 11, ataque: null, corta: true },
  combo: { nombre: "Espada y escudo", color: "#ffcf4a", que: "Siete segundos de espadazos que nadie puede interrumpir", dura: 7, talla: 1, clase: null, poder: "", recarga: 11, ataque: { dano: 24, cadaMs: 420, alcance: 4 }, corta: true },
  ruleta: { nombre: "Ruleta", color: "#ff5fa8", que: "Puede tronar todo, curarte o ponerte a bailar", dura: 1, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  torbellino: { nombre: "Torbellino de la Fuerza", color: "#8dff6a", que: "Tres segundos jala y levanta a los que tengas cerca", dura: 3.7, talla: 1, clase: null, poder: "", recarga: 8, ataque: null, corta: true },
  silbadores: { nombre: "Silbadores", color: "#9fc4d8", que: "Cinco misiles que persiguen", dura: 1, talla: 1, clase: null, poder: "", recarga: 15, ataque: null, corta: true },
  super: { nombre: "Súper Sonic", color: "#ffe14d", que: "Ocho segundos corres más, casi no te hacen daño y la bolita sale seguido", dura: 8, talla: 1, clase: "bolita", poder: "Bolita", recarga: 2, ataque: null, corta: true },
  patronus: { nombre: "Patronus", color: "#a9d8ff", que: "Un ciervo de luz arrasa en línea y cura a tu equipo", dura: 1, talla: 1, clase: null, poder: "", recarga: 11, ataque: null, corta: true },
  musica: { nombre: "Mezcla explosiva", color: "#ff8a4a", que: "Siete segundos su música te sigue: cura a tu equipo y cada golpe de bajo avienta a los rivales", dura: 7.8, talla: 1, clase: null, poder: "", recarga: 13, ataque: null, corta: true },
  sismo: { nombre: "Golpe viltrumita", color: "#ff3f52", que: "Avisa, y luego parte el piso a todo su alrededor", dura: 1.8, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  desatado: { nombre: "Sin control", color: "#ff2f6a", que: "Siete segundos su mirada láser sale una y otra vez", dura: 7, talla: 1, clase: "barrido", poder: "Mirada láser", recarga: 1.4, ataque: null, corta: true },
  hulkbuster: { nombre: "Hulkbuster", color: "#7ff0ff", que: "Doce segundos dentro del Hulkbuster: golpes enormes y la mitad del daño", dura: 12, talla: 1.3, clase: "repulsor", poder: "Repulsor", recarga: 4, ataque: { dano: 27, cadaMs: 650, alcance: 4.4 }, corta: true },
  carga: { nombre: "Carga del Capitán", color: "#4a78ff", que: "Corre con el escudo al frente y derriba a todos los que estén en línea", dura: 1.4, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  domo: { nombre: "Domo de raíces", color: "#c0955a", que: "Siete segundos: lo que venga de afuera no lastima a tu equipo", dura: 1, talla: 1, clase: null, poder: "", recarga: 14, ataque: null, corta: true },
  abanico: { nombre: "Baraja completa", color: "#ff4fd8", que: "Lanza toda la baraja en abanico y cada carta explota", dura: 1.3, talla: 1, clase: null, poder: "", recarga: 9, ataque: null, corta: true },
  gigantesco: { nombre: "Gigante", color: "#ff6a5a", que: "Doce segundos enorme: golpeas lejos y nadie te avienta, pero todos te ven", dura: 12, talla: 1.9, clase: null, poder: "", recarga: 11, ataque: { dano: 30, cadaMs: 750, alcance: 5.6 }, corta: true },
  sinvisor: { nombre: "Sin visor", color: "#ff1f1f", que: "Cinco segundos de rayo ancho que revienta donde pega y deshace muros y trampas", dura: 5, talla: 1, clase: null, poder: "", recarga: 30, ataque: null, corta: true },
};
/** El medidor (0 a 1): cuánto sube por segundo, por punto de daño que hace y por punto que recibe. */
export const FURIA = { seg: 1 / 150, hace: 1 / 140, recibe: 1 / 220 };
/** Cada punto de daño le quita este tiempo; al acabarse, segundos cansado (camina, sin saltar ni rodar). */
export const POR_DANO = 0.35, CANSADO = 2;
/** El rayo de Odín salta a otros dos rivales; las bolas de fuego y las llamas le cuestan más daño recibido. */
export const CADENA = { cuantos: 2, dano: 24, alcance: 12 }, FUEGO_RECIBE = 1.15, HULK_BALAS = 0.5, HULK_SALTO = 17;

const DE: Readonly<Record<string, Forma>> = { hulk: "hulk", "bruce-banner": "hulk", thor: "odin", "thor-minifig": "odin", "antorcha-humana": "fuego" };
/** En qué se transforma un personaje; nulo si no se transforma. */
export const formaDe = (id: string): Forma | null => (Object.hasOwn(DE, id) ? DE[id]! : null);
