// Tienda de ALV (Maestro v1.48, enfoque A; valores aprobados por Elías en v1.49). Precios y probabilidades
// se pueden ajustar después de probar con jugadores. Plan completo en ALV_PLAN_TIENDA.md (fuera del repo).
// Cuando exista la migración de la tienda, sus datos se generan de aquí y una prueba compara las dos.
import { EFECTO_EN_PARTIDA, type IdCartaNueva, type IdComodinPartida } from "./comodinesPartida";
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
  { id: "comodines", nombre: "Sobre de tácticas", precio: 150, piezas: 0, comodines: 3,
    pesos: { rara: 0, epica: 0, legendaria: 0 }, color: "#ff3fb4", frase: "Tres tácticas para salvarte en la partida." },
  { id: "mixto", nombre: "Sobre mixto", precio: 180, piezas: 2, comodines: 2,
    pesos: { rara: 60, epica: 32, legendaria: 8 }, color: "#b06bff", frase: "Dos piezas y dos tácticas." },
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
/** Lo que cuesta una carta suelta, igual para personajes, artes y tácticas (Elías, 1 ene 2027). En la nube el precio lo pone el servidor. */
export const PRECIO_CARTA: Record<Rareza, number> = { comun: 80, rara: 250, epica: 900, legendaria: 3000 };
/** Monedas por descartar una repetida. Siempre queda una de cada carta. */
export const PAGO_REPETIDA: Record<Rareza, number> = { comun: 5, rara: 10, epica: 25, legendaria: 75 };

/** Garantía anti-mala-racha: al sobre número N sin esa rareza, una pieza sale de esa rareza o mejor. */
export const GARANTIA = { epica: 8, legendaria: 25 } as const;

// ---------- Comodines ----------
export interface ComodinTienda { id: string; nombre: string; efecto: string; especial: boolean; icono: string; arte?: string; trampa?: boolean; reposicion: number; /** Solo las cartas nuevas: las 18 de siempre usan `especial`. */ rareza?: Rareza }
/** Lo que hace cada uno se escribe una sola vez, en comodinesPartida.ts. */
type SinEfecto = Omit<ComodinTienda, "efecto">;
const BASICOS: SinEfecto[] = [
  { id: "turno", nombre: "Invisible", especial: false, icono: "⏭️", arte: "carta-pasa-turno.webp", reposicion: 65 },
  { id: "cambio", nombre: "Portal mágico", especial: false, icono: "🔄", arte: "carta-cambio-pregunta.webp", reposicion: 75 },
];

const cartaEnPreparacion = (id: string, nombre: string, icono: string, reposicion: number, familia: "normal" | "especial" | "trampa" = "normal"): SinEfecto =>
  ({ id, nombre, icono, reposicion, especial: familia !== "normal", trampa: familia === "trampa", arte: "carta-" + id + ".webp" });

const NUEVOS = [
  cartaEnPreparacion("escudo", "Escudo de vibranium", "🛡️", 85),
  cartaEnPreparacion("salvavidas", "Salvavidas", "◉", 95, "especial"),
  cartaEnPreparacion("relevo", "Engaño de Loki", "⇢", 100, "especial"),
  cartaEnPreparacion("doble-castigo", "Broma del Joker", "×2", 115, "trampa"),
  cartaEnPreparacion("mesero", "Cambio de mesero", "♢", 85, "especial"),
  cartaEnPreparacion("suerte", "Caos mágico", "✦", 130, "especial"),
  cartaEnPreparacion("prorroga", "+30 segundos", "⌛", 65),
  cartaEnPreparacion("segundo-intento", "Viaje en el tiempo", "↶", 75),
  cartaEnPreparacion("rebaja", "Micro tamaño", "½", 80),
  cartaEnPreparacion("dos-caminos", "Dos caminos", "⑂", 95, "especial"),
  cartaEnPreparacion("mano-amiga", "Mano amiga", "✦", 90, "especial"),
  cartaEnPreparacion("rebote", "Defensa divina", "↪", 120, "trampa"),
  cartaEnPreparacion("contrarreloj", "Bomba de tiempo", "◷", 95, "trampa"),
  cartaEnPreparacion("candado", "Campo de fuerza", "🔒", 105, "trampa"),
  cartaEnPreparacion("pista-extra", "Leer la mente", "⌕", 65),
  cartaEnPreparacion("duelo-dados", "Duelo de dados", "⚄", 110, "especial"),
];
/** Los especiales y las trampas cuentan como raros. */
export const rarezaComodin = (c: Pick<ComodinTienda, "especial" | "rareza">): Rareza => c.rareza ?? (c.especial ? "rara" : "comun");

/** Las 26 cartas nuevas (27 dic 2026), iguales a la migración 087. En la nube el precio lo manda el servidor. */
const PRECIO_NUEVA: Record<Rareza, number> = { comun: 80, rara: 120, epica: 180, legendaria: 300 };
const nueva = (id: IdCartaNueva, nombre: string, icono: string, rareza: Rareza): ComodinTienda =>
  ({ id, nombre, icono, rareza, especial: rareza !== "comun", reposicion: PRECIO_NUEVA[rareza], efecto: EFECTO_EN_PARTIDA[id] });
export const COMODINES_NUEVOS: ComodinTienda[] = [
  nueva("congelado", "Congelado", "❄", "epica"), nueva("regenera", "Factor regenerativo", "✚", "epica"), nueva("velocidad", "Velocidad extrema", "»", "rara"),
  nueva("thor", "Ira de Thor", "ϟ", "epica"), nueva("furia", "Furia verde", "×2", "rara"), nueva("telarana", "Telaraña", "⌘", "comun"),
  nueva("chasquido", "El chasquido", "✦", "legendaria"), nueva("magnetico", "Campo magnético", "⊃", "rara"), nueva("penitencia", "Penitencia", "◉", "epica"),
  nueva("simbiosis", "Simbiosis", "◐", "epica"), nueva("lado-oscuro", "Lado oscuro", "●", "epica"), nueva("kriptonita", "Kriptonita", "◆", "rara"),
  nueva("desaparicion", "Desaparición", "↷", "rara"), nueva("repulsor", "Repulsor", "◎", "rara"), nueva("pirata", "Suerte pirata", "☠", "rara"),
  nueva("piedra", "Piel de piedra", "▣", "comun"), nueva("cuarta-pared", "Cuarta pared", "❚", "legendaria"), nueva("marejada", "Marejada", "≈", "epica"),
  nueva("anillos", "Anillos de Sonic", "○", "comun"), nueva("humor", "Cambio de humor", "⇄", "rara"), nueva("kraken", "El Kraken", "§", "epica"),
  nueva("jumanji", "Jumanji", "⚄", "epica"), nueva("guantelete", "Infinity Gauntlet", "✦", "legendaria"), nueva("dragon", "Dragon Ball", "★", "legendaria"),
  nueva("anillo", "El Anillo Único", "○", "legendaria"), nueva("reliquias", "Las Reliquias de la Muerte", "△", "legendaria"),
];
/** Los 44 comodines, en sobres y en Colección: 18 de siempre (036 y 052) y 26 nuevas (087). En el sobre salen según su rareza. */
export const COMODINES: ComodinTienda[] = [...[...BASICOS, ...NUEVOS].map(c => ({ ...c, efecto: EFECTO_EN_PARTIDA[c.id as IdComodinPartida] })), ...COMODINES_NUEVOS];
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
