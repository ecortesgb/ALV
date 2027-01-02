// Poderes de la Arena (27 dic 2026). Cada personaje usa el que ya tiene en ALV, con su nombre y su color; aquí solo se dice
// qué hace en la pelea. Son 14 clases, sin DOM ni 3D. Las reglas están en arena.ts y los efectos en tools/personajes/minijuegos/arena-poderes.js.
export type Clase = "rayo" | "bomba" | "hielo" | "fuerza" | "gancho" | "vuelo" | "onda" | "rapido" | "invisible" | "escudo" | "chico" | "gigante" | "llamas" | "laser"
  /** De un solo protagonista (arena-protagonistas.ts). */ | "pegajosa" | "portal" | "regreso" | "caja" | "zarpazo"
  | "humo" | "copia" | "trueque" | "imanta" | "asfixia" | "cinetica" | "tentaculo" | "puf"
  | "soplo" | "lazo" | "mazo" | "giro" | "jet" | "bolita" | "desarma" | "descarga" | "embestida" | "barrido"
  | "repulsor" | "escudazo" | "raices" | "cargado" | "encoge" | "aplauso" | "relampago" | "llamarada";
export interface DatosPoder { /** Segundos para volver a usarlo, contados desde que se acaba. */ recarga: number; /** Segundos que dura puesto. */ dura: number; /** Mientras dura, cada cuántos segundos se puede volver a lanzar (0: no se lanza, se trae puesto). */ cada: number; dano: number; alcance: number; color: string; que: string }
export const PODER: Readonly<Record<Clase, DatosPoder>> = {
  rayo: { recarga: 60, dura: 60, cada: 5, dano: 40, alcance: 60, color: "#7fd8ff", que: "Pega fuerte a donde apuntas" },
  bomba: { recarga: 75, dura: 60, cada: 7, dano: 45, alcance: 45, color: "#ff7a2a", que: "Explota donde apuntas" },
  hielo: { recarga: 70, dura: 60, cada: 7, dano: 20, alcance: 40, color: "#a5ecff", que: "Pega y hace lento al rival" },
  fuerza: { recarga: 60, dura: 60, cada: 5, dano: 20, alcance: 14, color: "#b58cff", que: "Avienta a quien tienes enfrente" },
  gancho: { recarga: 45, dura: 90, cada: 3, dano: 12, alcance: 30, color: "#e8edf5", que: "Te lleva a donde apuntas o jala a un rival" },
  vuelo: { recarga: 60, dura: 60, cada: 4, dano: 0, alcance: 0, color: "#ffd23a", que: "Sube y planea" },
  onda: { recarga: 60, dura: 60, cada: 5, dano: 35, alcance: 8, color: "#ffb347", que: "Golpea a todos los que tienes cerca" },
  rapido: { recarga: 75, dura: 60, cada: 0, dano: 0, alcance: 0, color: "#ffe14d", que: "Corres más y sin cansarte" },
  invisible: { recarga: 90, dura: 60, cada: 0, dano: 0, alcance: 0, color: "#cfd8ff", que: "Casi no te ven hasta que disparas" },
  escudo: { recarga: 90, dura: 60, cada: 0, dano: 0, alcance: 0, color: "#6fc8ff", que: "Recibes una cuarta parte del daño" },
  chico: { recarga: 75, dura: 60, cada: 0, dano: 0, alcance: 0, color: "#ff5b52", que: "Te haces chico y rápido" },
  gigante: { recarga: 90, dura: 60, cada: 0, dano: 0, alcance: 0, color: "#ff5b52", que: "Creces y aguantas más" },
  llamas: { recarga: 90, dura: 60, cada: 0, dano: 5, alcance: 4, color: "#ff6a1a", que: "Quemas a quien se te acerque" },
  laser: { recarga: 90, dura: 60, cada: 0, dano: 10, alcance: 60, color: "#ff2a2a", que: "Rayo continuo que prendes y apagas. En el segundo salto te lanza al cielo" },
  pegajosa: { recarga: 9, dura: 0, cada: 0, dano: 10, alcance: 36, color: "#e8edf5", que: "Pega a un rival al piso dos segundos" },
  portal: { recarga: 38, dura: 0, cada: 0, dano: 0, alcance: 45, color: "#ff9a2e", que: "Abre un portal junto a ti y otro donde apuntas. Cualquiera los cruza" },
  regreso: { recarga: 13, dura: 0, cada: 0, dano: 0, alcance: 0, color: "#ffd21f", que: "Regresas a donde estabas hace tres segundos" },
  caja: { recarga: 10, dura: 0, cada: 0, dano: 55, alcance: 4.2, color: "#7be04a", que: "Deja una caja falsa que explota si se acercan" },
  zarpazo: { recarga: 9, dura: 0, cada: 0, dano: 35, alcance: 13, color: "#ffc52e", que: "Saltas sobre el rival con las garras" },
  humo: { recarga: 16, dura: 0, cada: 0, dano: 0, alcance: 0, color: "#8d97b8", que: "Suelta humo: a quien esté adentro no se le ve" },
  copia: { recarga: 11, dura: 0, cada: 0, dano: 0, alcance: 0, color: "#3fe08a", que: "Sale corriendo una copia tuya. Se deshace de un golpe" },
  trueque: { recarga: 3, dura: 0, cada: 0, dano: 0, alcance: 0, color: "#3fe08a", que: "Cambias de lugar con una copia" },
  imanta: { recarga: 11, dura: 3, cada: 0, dano: 0, alcance: 0, color: "#c04be8", que: "Tres segundos: las balas se regresan a quien las tiró" },
  asfixia: { recarga: 16, dura: 0, cada: 0, dano: 6, alcance: 18, color: "#ff3b3b", que: "Levantas a un rival y lo sostienes en el aire" },
  cinetica: { recarga: 13, dura: 4, cada: 0, dano: 15, alcance: 7.5, color: "#a06bff", que: "Cuatro segundos recibes la mitad del daño y al final lo sueltas alrededor" },
  tentaculo: { recarga: 9, dura: 0, cada: 0, dano: 18, alcance: 24, color: "#3a4258", que: "Jala a un rival hasta ti" },
  puf: { recarga: 8, dura: 0, cada: 0, dano: 0, alcance: 14, color: "#ff4a4a", que: "Apareces a donde apuntas, si está cerca" },
  soplo: { recarga: 11, dura: 0, cada: 0, dano: 14, alcance: 17, color: "#bfe6ff", que: "Empuja y hace lentos a los que tengas enfrente" },
  lazo: { recarga: 11, dura: 0, cada: 0, dano: 12, alcance: 24, color: "#ffcf4a", que: "Amarra a un rival y deja ver a su equipo tras las paredes" },
  mazo: { recarga: 9, dura: 0, cada: 0, dano: 34, alcance: 4.6, color: "#ff5fa8", que: "Manda a volar a quien tengas enfrente" },
  giro: { recarga: 8, dura: 0, cada: 0, dano: 30, alcance: 11, color: "#8dff6a", que: "Saltas girando y cortas todo lo que toques" },
  jet: { recarga: 15, dura: 7, cada: 0, dano: 0, alcance: 0, color: "#ff9a3a", que: "Vuelas siete segundos. Si aterrizas antes, espera menos" },
  bolita: { recarga: 9, dura: 0, cada: 0, dano: 22, alcance: 15, color: "#2f7bff", que: "Te haces bolita y derribas a quien se atraviese" },
  desarma: { recarga: 11, dura: 0, cada: 0, dano: 15, alcance: 34, color: "#ff6b5a", que: "Le tiras al rival el arma que trae en la mano" },
  descarga: { recarga: 13, dura: 0, cada: 0, dano: 8, alcance: 11, color: "#7fe0ff", que: "Aturde a los que tengas enfrente" },
  embestida: { recarga: 9, dura: 0, cada: 0, dano: 32, alcance: 15, color: "#ff3f52", que: "Sales disparado y te llevas a todos" },
  barrido: { recarga: 10, dura: 0, cada: 0, dano: 30, alcance: 28, color: "#ff2f3a", que: "Barre con la mirada: les da a todos los que tengas enfrente" },
  repulsor: { recarga: 8, dura: 0, cada: 0, dano: 36, alcance: 45, color: "#7ff0ff", que: "Avienta al rival y a ti te impulsa hacia atrás" },
  escudazo: { recarga: 9, dura: 1.6, cada: 0, dano: 24, alcance: 30, color: "#4a78ff", que: "Lanzas el escudo y rebota en dos rivales. Mientras regresa no te cubre" },
  raices: { recarga: 14, dura: 0, cada: 0, dano: 0, alcance: 0, color: "#c0955a", que: "Levanta un muro de raíces para cubrirte" },
  cargado: { recarga: 9, dura: 0, cada: 0, dano: 45, alcance: 16, color: "#ff4fd8", que: "Carga un objeto y lo deja como trampa donde apuntas" },
  encoge: { recarga: 11, dura: 10, cada: 0, dano: 0, alcance: 0, color: "#ff6a5a", que: "Diez segundos chiquito: corres más y cabes por huecos" },
  aplauso: { recarga: 11, dura: 0, cada: 0, dano: 16, alcance: 10, color: "#5fd13a", que: "Aplaude y avienta a los que tengas enfrente" },
  relampago: { recarga: 11, dura: 0, cada: 0, dano: 40, alcance: 42, color: "#8fd0ff", que: "Cae un rayo donde apuntas" },
  llamarada: { recarga: 11, dura: 6, cada: 0, dano: 12, alcance: 6, color: "#ff7a1a", que: "Seis segundos de llamas alrededor: quemas a quien se te acerque" },
};
/** El rayo continuo: cada cuántos milisegundos pega, con cuánta carga prende y lo que gasta y sube el mega salto. */
/** `recarga`: segundos para recargarlo como un arma. `salto`, `frena` y `llena` son del medidor `impulso`, aparte de la carga. */
export const LASER = { cadaMs: 200, minimo: 0.08, recarga: 2.5, salto: 0.6, sube: 28, frena: 0.5, baja: 6, llena: 9 } as const;
/** Al que trae escudo o creció, cada punto de daño le quita estos segundos. */
export const GOLPE_QUITA = 0.3;
export const TALLA: Partial<Record<Clase, number>> = { chico: 0.5, gigante: 1.35, encoge: 0.36 };
/** Los que se lanzan hacia la mira: cubierto, hay que asomarse. */
export const APUNTA: ReadonlySet<Clase> = new Set<Clase>(["laser", "rayo", "bomba", "hielo", "fuerza", "gancho", "pegajosa", "portal", "asfixia", "tentaculo", "puf", "soplo", "lazo", "desarma", "barrido", "repulsor", "escudazo", "cargado", "relampago"]);
export interface PoderArena { clase: Clase; nombre: string; color: string }

const DE_EFECTO: Readonly<Record<string, Clase>> = { rayo: "rayo", electrico: "rayo", disparo: "rayo", escudo: "rayo", hormigas: "rayo", fuego: "bomba", hielo: "hielo", hechizo: "fuerza", estirar: "fuerza",
  telarana: "gancho", volar: "vuelo", golpe: "onda", onda: "onda", velocidad: "rapido", invisible: "invisible", campo: "escudo", encoger: "chico" };
/** Quien trae varios usa el primero, menos estos: así no se repiten tanto. */
const PREFIERE: Readonly<Record<string, string>> = { "mujer-invisible": "campo", "ant-man-pelicula": "gigante", "avispa-pelicula": "gigante", jake: "gigante", "war-machine": "pecho", falcon: "volar", "wolverine": "furia", "wolverine-mascara": "furia", "wolverine-pelicula": "furia", "wolverine-pelicula-sin-mascara": "furia", "wolverine-pelicula-limpio": "furia", "wolverine-pelicula-limpio-sin-mascara": "furia", "deadpool": "puf", "black-panther": "velocidad", "super-skrull": "invisible" };
interface Ficha { id: string; nombre: string; efectos?: readonly { tipo?: string; modo?: string; color?: string; a?: number }[] }
/** El poder que usa un personaje en la Arena. `lista`: los suyos, como los da `poderesDeFicha`. Sin poderes: los grandes pisan fuerte y los demás corren. */
export function poderDe(id: string, lista: readonly Ficha[] | undefined, grande = false): PoderArena {
  if (/^ciclope/.test(id)) return { clase: "laser", nombre: "Rayo óptico", color: PODER.laser.color };
  const p = lista?.find(x => x.id === PREFIERE[id]) ?? lista?.[0], e = p?.efectos?.find(x => x.tipo && Object.hasOwn(DE_EFECTO, x.tipo));
  if (!p || !e) return grande ? { clase: "onda", nombre: "Pisotón", color: PODER.onda.color } : { clase: "rapido", nombre: "Impulso", color: PODER.rapido.color };
  let clase = DE_EFECTO[e.tipo!]!;
  if (e.tipo === "fuego" && (e.modo === "cuerpo" || e.modo === "cabeza")) clase = "llamas"; if (e.modo === "flecha") clase = "bomba"; if (e.tipo === "encoger" && (p.id === "gigante" || (e.a ?? 0) > 1)) clase = "gigante";
  return { clase, nombre: p.nombre, color: /^#[0-9a-f]{6}$/i.test(e.color ?? "") ? e.color! : PODER[clase].color };
}
