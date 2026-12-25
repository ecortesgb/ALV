// Escenarios de ALVacío (Elías, 24 dic 2026: «un ring de lucha, un edificio alto, un avión y caminar sobre él»).
// Lógica pura: de qué losas está hecho cada uno, cuándo se cae cada losa y qué viento hace. La TV solo los dibuja.

export type IdEscenario = "azotea" | "ring" | "rascacielos" | "avion";
export const ESCENARIOS: { id: IdEscenario; nombre: string; aviso: string }[] = [
  { id: "azotea", nombre: "Azotea", aviso: "¡La plataforma se encoge!" },
  { id: "ring", nombre: "Ring", aviso: "¡Las cuerdas rebotan!" },
  { id: "rascacielos", nombre: "Rascacielos", aviso: "¡Cuidado con las ráfagas!" },
  { id: "avion", nombre: "Avión", aviso: "¡El viento te jala hacia la cola!" },
];
export const escenarioDe = (id: unknown): IdEscenario | null => ESCENARIOS.find(e => e.id === id)?.id ?? null;
/** «mezcla»: uno distinto por ronda, empezando en cualquiera. */
export const escenarioDeRonda = (elegido: IdEscenario | null, inicio: number, ronda: number): IdEscenario =>
  elegido ?? ESCENARIOS[(inicio + ronda - 1) % ESCENARIOS.length]!.id;

/** Losa: centro, medidas y en qué momento se cae (0 a 1 del tiempo en que se encoge; 2 = nunca). `parte` es solo para pintarla. */
export interface Losa { x: number; z: number; w: number; d: number; cae: number; parte: "lona" | "techo" | "tubo" | "ala" }

function cuadricula(n: number, lado: number, parte: Losa["parte"], quedan: number): Losa[] {
  const l: Losa[] = [], m = (n - 1) / 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const aro = Math.max(Math.abs(i - m), Math.abs(j - m)), mio = (i * 7 + j * 13) % 10 / 10; // de la orilla al centro, no todas a la vez
    l.push({ x: (i - m) * lado, z: (j - m) * lado, w: lado, d: lado, parte, cae: aro <= quedan ? 2 : Math.min(1, (m - aro + mio * 0.9) / (m - quedan + 0.4)) });
  }
  return l;
}
/** Media cancha del ring (hasta las cuerdas). */
export const MEDIO_RING = 5.7;
/** Cuándo se rompen las cuerdas (antes de que se caiga la primera losa). */
export const CUERDAS_HASTA = 0;
const LOSAS: Record<Exclude<IdEscenario, "azotea">, Losa[]> = {
  ring: cuadricula(6, 2, "lona", 0.5),
  rascacielos: cuadricula(5, 2.7, "techo", 0),
  // El tubo a lo largo de x (la nariz a la izquierda) y un ala a cada lado, que se desarman de la punta hacia adentro.
  avion: [
    ...Array.from({ length: 10 }, (_, i): Losa => ({ x: -9 + i * 2, z: 0, w: 2, d: 4.4, parte: "tubo", cae: i >= 3 && i <= 6 ? 2 : i < 3 ? 0.75 + (2 - i) * -0.12 : 0.5 + (9 - i) * 0.15 })),
    ...[-1, 1].flatMap(lado => Array.from({ length: 4 }, (_, i): Losa => ({ x: -0.6 + i * 0.35, z: lado * (3.2 + i * 2), w: 5.4 - i * 0.5, d: 2, parte: "ala", cae: 0.65 - i * 0.2 }))),
  ],
};
export const losasDe = (id: IdEscenario): readonly Losa[] => (id === "azotea" ? [] : LOSAS[id]);
/** ¿Sigue puesta con ese avance? */
export const puesta = (l: Losa, avance: number) => avance < l.cae;
/** ¿Está por caerse? (parpadea) */
export const avisa = (l: Losa, avance: number) => l.cae <= 1 && avance >= l.cae - 0.09 && avance < l.cae;
/** ¿Hay piso ahí? */
export const hayPisoEn = (losas: readonly Losa[], x: number, z: number, avance: number) =>
  losas.some(l => Math.abs(x - l.x) <= l.w / 2 + 0.02 && Math.abs(z - l.z) <= l.d / 2 + 0.02 && puesta(l, avance));

/** Radio para acomodar a la gente al empezar y para la cámara. */
export const RADIO: Record<IdEscenario, { sale: number; vista: number }> = {
  azotea: { sale: 4.2, vista: 7.5 }, ring: { sale: 3.9, vista: 7 }, rascacielos: { sale: 4.1, vista: 8 }, avion: { sale: 5, vista: 9 },
};
/** Dónde empieza cada quien, mirando al centro. En el avión, en dos filas sobre el tubo. */
export function salidas(id: IdEscenario, n: number): { x: number; z: number }[] {
  if (id === "avion") return Array.from({ length: n }, (_, i) => ({ x: (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 2.4, z: i % 2 ? 1 : -1 }));
  const r = RADIO[id].sale;
  return Array.from({ length: n }, (_, i) => ({ x: Math.sin((i / n) * Math.PI * 2) * r, z: Math.cos((i / n) * Math.PI * 2) * r }));
}

/** Viento en el segundo s de la ronda. `llega` = ya se siente venir (aviso). */
export function vientoEn(id: IdEscenario, s: number, ronda = 1): { x: number; z: number; llega: boolean } {
  if (id === "avion") { const f = 0.7 + Math.max(0, Math.sin(s * 0.7)) * 0.9; return s < 2 ? { x: 0, z: 0, llega: false } : { x: f, z: Math.sin(s * 0.45) * 0.35, llega: false }; }
  if (id !== "rascacielos") return { x: 0, z: 0, llega: false };
  const CADA = 7, n = Math.floor(s / CADA), k = s - n * CADA, a = n * 2.4 + ronda * 1.3; // cada 7 s: avisa 1.2 s y sopla 1.8 s
  if (n < 1) return { x: 0, z: 0, llega: k > CADA - 1.2 };
  const f = k < 1.8 ? Math.sin((k / 1.8) * Math.PI) * 2.6 : 0;
  return { x: Math.cos(a) * f, z: Math.sin(a) * f, llega: k > CADA - 1.2 };
}
