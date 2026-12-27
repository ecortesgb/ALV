// Tienda de ALV (Maestro v1.48, enfoque A; valores aprobados por Elías en v1.49). Precios y probabilidades
// se pueden ajustar después de probar con jugadores. Plan completo en ALV_PLAN_TIENDA.md (fuera del repo).
// Cuando exista la migración de la tienda, sus datos se generan de aquí y una prueba compara las dos.
import { RAREZA, type Rareza } from "./rarezas";

export type IdSobre = "basico" | "accesorios" | "comodines" | "mixto" | "epico";
export const DORSO_SOBRE = "sobre-dorso-alv-v2.webp";
/** Rarezas que salen en sobres de piezas (lo común ya es libre en el personalizador). */
export type RarezaSobre = Exclude<Rareza, "comun">;

export interface Sobre {
  id: IdSobre;
  nombre: string;
  precio: number;
  /** Cuántas piezas y cuántos comodines trae. */
  piezas: number;
  comodines: number;
  /** Pesos por rareza de cada pieza (se normalizan). */
  pesos: Record<RarezaSobre, number>;
  /** Solo piezas de estas secciones (sin lista = todas). */
  secciones?: Seccion[];
  /** Al menos una pieza de esta rareza o mejor. */
  minimo?: RarezaSobre;
  /** Color de su luz y su brillo. */
  color: string;
  frase: string;
}

/** Lo que la apertura necesita para pintar el sobre. `src`: dirección completa de la portada. */
export interface SobreVisual { nombre: string; color: string; src: string; foil?: string }

export type Seccion = "pelo" | "casco" | "rostro" | "detalle" | "cuello" | "torso" | "objeto" | "momentos";

export const SOBRES: Sobre[] = [
  { id: "basico", nombre: "Sobre básico", precio: 50, piezas: 2, comodines: 0,
    pesos: { rara: 88, epica: 11, legendaria: 1 }, color: "#3fb6ff", frase: "Dos piezas para empezar tu colección." },
  { id: "accesorios", nombre: "Sobre de accesorios", precio: 120, piezas: 3, comodines: 0,
    pesos: { rara: 65, epica: 28, legendaria: 7 }, secciones: ["casco", "detalle", "cuello", "objeto"], color: "#2ee6c5",
    frase: "Cascos, lentes, cuellos, capas y objetos." },
  { id: "comodines", nombre: "Sobre de comodines", precio: 150, piezas: 0, comodines: 3,
    pesos: { rara: 0, epica: 0, legendaria: 0 }, color: "#ff3fb4", frase: "Tres comodines para salvarte en la partida." },
  { id: "mixto", nombre: "Sobre mixto", precio: 180, piezas: 2, comodines: 2,
    pesos: { rara: 60, epica: 32, legendaria: 8 }, color: "#b06bff", frase: "Dos piezas y dos comodines." },
  { id: "epico", nombre: "Sobre épico", precio: 200, piezas: 3, comodines: 0,
    pesos: { rara: 40, epica: 45, legendaria: 15 }, minimo: "epica", color: "#ffb21f", frase: "Tres piezas, mínimo una épica." },
];
export const sobrePorId = (id: string) => SOBRES.find(s => s.id === id) ?? null;

/**
 * Los tres sobres de cartas (Elías, 27 dic 2026). Igual que privado.sobres_cartas en la migración 083 (una prueba compara).
 * Cada ranura es una carta; «extra» es mitad personaje, mitad coleccionable. Salen repetidas y también personajes que ya
 * usas; solo no se repite una carta dentro del mismo sobre. La carta asegurada nunca es el comodín.
 */
export type IdSobreAlv = "basico" | "epico" | "legendario";
export type RanuraSobre = "comodin" | "coleccionable" | "personaje" | "extra";
export interface SobreAlv {
  id: IdSobreAlv; nombre: string; corto: string; precio: number; color: string; frase: string;
  ranuras: RanuraSobre[];
  /** Porcentaje por rareza de cada personaje o coleccionable. */
  pesos: Record<Rareza, number>;
  asegura?: Rareza;
  /** Portadas para escoger por superstición (`sobres/<nivel>-<id>.webp`, privadas). No cambian lo que sale. */
  disenos: { id: string; nombre: string }[];
}
const FIJAS: RanuraSobre[] = ["comodin", "coleccionable", "personaje"];
export const SOBRES_ALV: SobreAlv[] = [
  { id: "basico", nombre: "Sobre básico", corto: "Básico", precio: 100, color: "#3fb6ff", ranuras: FIJAS,
    pesos: { comun: 60, rara: 30, epica: 8.5, legendaria: 1.5 }, frase: "Tres cartas para empezar tu colección.",
    disenos: [{ id: "spider-man", nombre: "Spider-Man" }, { id: "flash", nombre: "Flash" }, { id: "harry-potter", nombre: "Harry Potter" }, { id: "sonic", nombre: "Sonic" }] },
  { id: "epico", nombre: "Sobre épico", corto: "Épico", precio: 200, color: "#b06bff", ranuras: [...FIJAS, "extra"],
    pesos: { comun: 35, rara: 42, epica: 19, legendaria: 4 }, asegura: "epica", frase: "Cuatro cartas, y una es épica o mejor.",
    disenos: [{ id: "doctor-strange", nombre: "Doctor Strange" }, { id: "batman", nombre: "Batman" }, { id: "iron-man", nombre: "Iron Man" }, { id: "lionel-messi", nombre: "Messi" }] },
  { id: "legendario", nombre: "Sobre legendario", corto: "Legendario", precio: 350, color: "#ffb21f", ranuras: [...FIJAS, "extra", "extra"],
    pesos: { comun: 15, rara: 43, epica: 32, legendaria: 10 }, asegura: "legendaria", frase: "Cinco cartas, y una es legendaria.",
    disenos: [{ id: "thanos", nombre: "Thanos" }, { id: "moon-knight", nombre: "Moon Knight" }, { id: "superman", nombre: "Superman" }, { id: "cristiano-ronaldo", nombre: "Cristiano Ronaldo" }] },
];
export const sobreAlvPorId = (id: string) => SOBRES_ALV.find(s => s.id === id) ?? null;
/** Monedas por descartar una repetida. Siempre queda una de cada carta. */
export const PAGO_REPETIDA: Record<Rareza, number> = { comun: 5, rara: 10, epica: 25, legendaria: 75 };

/** Garantía anti-mala-racha: al sobre número N sin esa rareza, una pieza sale de esa rareza o mejor. */
export const GARANTIA = { epica: 8, legendaria: 25 } as const;

// ---------- Comodines ----------
export interface ComodinTienda { id: string; nombre: string; efecto: string; especial: boolean; icono: string; arte?: string; trampa?: boolean; reposicion: number }
const BASICOS: ComodinTienda[] = [
  { id: "turno", nombre: "Pasa turno", efecto: "Tu turno pasa al siguiente jugador.", especial: false, icono: "⏭️", arte: "carta-pasa-turno.webp", reposicion: 65 },
  { id: "cambio", nombre: "Cambio de pregunta", efecto: "Cambia la carta que te tocó por otra.", especial: false, icono: "🔄", arte: "carta-cambio-pregunta.webp", reposicion: 75 },
];

const cartaEnPreparacion = (id: string, nombre: string, efecto: string, icono: string, reposicion: number, familia: "normal" | "especial" | "trampa" = "normal"): ComodinTienda =>
  ({ id, nombre, efecto, icono, reposicion, especial: familia !== "normal", trampa: familia === "trampa", arte: "carta-" + id + ".webp" });

const NUEVOS = [
  cartaEnPreparacion("escudo", "Escudo", "Cancela un castigo que ya te asignaron.", "🛡️", 85),
  cartaEnPreparacion("salvavidas", "Salvavidas", "Cancela el castigo de otra persona o líbrala de ser mesero.", "◉", 95, "especial"),
  cartaEnPreparacion("relevo", "Relevo", "Elige a otra persona para que cumpla tu castigo.", "⇢", 100, "especial"),
  cartaEnPreparacion("doble-castigo", "Doble castigo", "El siguiente castigo compatible de la persona que elijas se cumple dos veces.", "×2", 115, "trampa"),
  cartaEnPreparacion("mesero", "Cambio de mesero", "Pasa el delantal de mesero a otra persona.", "♢", 85, "especial"),
  cartaEnPreparacion("suerte", "¿Voy a tener suerte?", "Al azar, tu reto o castigo se suaviza, se duplica, se anula, pasa a otra persona o lo cumple toda la mesa.", "✦", 130, "especial"),
  cartaEnPreparacion("prorroga", "Prórroga", "Añade tiempo a tu reto antes de que venza el reloj.", "⌛", 65),
  cartaEnPreparacion("segundo-intento", "Segundo intento", "Repite una vez un reto compatible antes de registrar el fallo.", "↶", 75),
  cartaEnPreparacion("rebaja", "Rebaja", "Reduce a la mitad el tiempo o las repeticiones de tu reto o castigo.", "½", 80),
  cartaEnPreparacion("dos-caminos", "Dos caminos", "La app te muestra dos retos compatibles. Elige cuál cumplir.", "⑂", 95, "especial"),
  cartaEnPreparacion("mano-amiga", "Mano amiga", "Invita a otra persona a ayudarte en un reto que admita parejas.", "✦", 90, "especial"),
  cartaEnPreparacion("rebote", "Rebote", "Devuelve una carta dirigida contra ti si su efecto admite ese objetivo.", "↪", 120, "trampa"),
  cartaEnPreparacion("contrarreloj", "Contrarreloj", "Reduce el tiempo del próximo reto compatible de la persona que elijas.", "◷", 95, "trampa"),
  cartaEnPreparacion("candado", "Candado", "Bloquea el próximo comodín dirigido contra ti durante esta ronda.", "🔒", 105, "trampa"),
  cartaEnPreparacion("pista-extra", "Pista extra", "Revela una pista de tu pregunta si hay una disponible.", "⌕", 65),
  cartaEnPreparacion("duelo-dados", "Duelo de dados", "Reta a otra persona a tirar los dados. Quien pierda cumple el reto que mostró la app.", "⚄", 110, "especial"),
];
/** Comodines a la venta y en sobres: los 18 (Elías, 27 nov, Maestro v1.67). Igual que las migraciones 036 y 052.
 *  En el sobre todos salen con la misma probabilidad, como en el servidor. */
export const COMODINES: ComodinTienda[] = [...BASICOS, ...NUEVOS];
/** Los especiales y las trampas cuentan como raros. */
export const rarezaComodin = (c: Pick<ComodinTienda, "especial">): Rareza => c.especial ? "rara" : "comun";
export const comodinPorId = (id: string) => COMODINES.find(c => c.id === id) ?? null;
/** Máximo por tipo; si ya lo tienes, esa carta se cambia por monedas. */
export const TOPE_COMODIN = 9;
export const MONEDAS_SI_TOPE = 10;

// ---------- Monedas ----------
/** Por juego terminado: participar + bono por lugar con la regla de podio de la XP. Tope diario y regalo de bienvenida. */
export const MONEDAS = { participar: 10, lugar: [8, 5, 3], topeDia: 300, bienvenida: 150 } as const;
/** Saldo con que arranca la demostración (sin nube). */
export const MONEDAS_DEMO = 600;

// ---------- Piezas que pueden salir ----------
/** Sección de cada pieza bloqueada, para filtrar sobres y armar la colección. */
export function seccionDe(id: string): Seccion {
  if (id.startsWith("MOM_")) return "momentos";
  if (id.startsWith("HAIR_")) return "pelo";
  if (id.startsWith("HELM_") || /^FACE_01[2-5]$/.test(id)) return "casco";
  if (id.startsWith("FACE_")) return "rostro";
  if (id.startsWith("DETAIL_")) return "detalle";
  if (id.startsWith("NECK_") || id.startsWith("CAPE_")) return "cuello";
  if (id.startsWith("PRINT_")) return "torso";
  return "objeto";
}
export const NOMBRE_SECCION: Record<Seccion, string> = {
  pelo: "Pelo", casco: "Cascos y máscaras", rostro: "Rostros", detalle: "Detalles", cuello: "Cuello y capa",
  torso: "Torsos", objeto: "Objetos", momentos: "Momentos",
};
export const ORDEN_SECCIONES: Seccion[] = ["pelo", "casco", "rostro", "detalle", "cuello", "torso", "objeto", "momentos"];

/** Todas las piezas que se coleccionan (las bloqueadas de rarezas.ts). */
export const PIEZAS_COLECCION: { id: string; rareza: RarezaSobre; seccion: Seccion }[] = Object.entries(RAREZA)
  .filter((e): e is [string, RarezaSobre] => e[1] !== "comun")
  .map(([id, rareza]) => ({ id, rareza, seccion: seccionDe(id) }));

/** Piezas que puede traer un sobre. */
export const piezasDeSobre = (s: Sobre) => PIEZAS_COLECCION.filter(p => !s.secciones || s.secciones.includes(p.seccion));
