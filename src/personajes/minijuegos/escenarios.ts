// Escenarios de ALVacío (Elías, 24 dic 2026: «un ring de lucha, un edificio alto, un avión y caminar sobre él»).
// Lógica pura: de qué losas está hecho cada uno, cuándo se cae cada losa y qué viento hace. La TV solo los dibuja.

export type IdEscenario = "azotea" | "ring" | "rascacielos" | "avion" | "alberca" | "feria" | "volcan" | "barco" | "tren";
export const ESCENARIOS: { id: IdEscenario; nombre: string; aviso: string }[] = [
  { id: "azotea", nombre: "Azotea", aviso: "¡La plataforma se encoge!" },
  { id: "ring", nombre: "Ring", aviso: "¡Las cuerdas rebotan!" },
  { id: "rascacielos", nombre: "Rascacielos", aviso: "¡Cuidado con las ráfagas!" },
  { id: "avion", nombre: "Avión", aviso: "¡El viento te jala hacia la cola!" },
  { id: "alberca", nombre: "Alberca", aviso: "\u00a1Las balsas se hunden hacia el centro!" },
  { id: "feria", nombre: "Feria", aviso: "\u00a1La plataforma gira y pierde sectores!" },
  { id: "volcan", nombre: "Volcán", aviso: "\u00a1Las rocas se desprenden!" },
  { id: "barco", nombre: "Barco", aviso: "\u00a1La cubierta se ladea con el viento!" },
  { id: "tren", nombre: "Tren", aviso: "¡Tíralos a las vías y que se los lleve el tren!" },
];
export const escenarioDe = (id: unknown): IdEscenario | null => ESCENARIOS.find(e => e.id === id)?.id ?? null;
/** «mezcla»: uno distinto por ronda, empezando en cualquiera. */
export const escenarioDeRonda = (elegido: IdEscenario | null, inicio: number, ronda: number): IdEscenario =>
  elegido ?? ESCENARIOS[(inicio + ronda - 1) % ESCENARIOS.length]!.id;

/** Losa: centro, medidas y en qué momento se cae (0 a 1 del tiempo en que se encoge; 2 = nunca). `parte` es solo para pintarla. */
export interface Losa { x: number; z: number; w: number; d: number; cae: number; parte: "lona" | "techo" | "tubo" | "ala" | "balsa" | "gajo" | "roca" | "cubierta" | "anden" }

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
  // Alberca: las balsas de la orilla se hunden primero y el centro aguanta hasta el final.
  alberca: cuadricula(7, 1.8, "balsa", 0.5),
  // Feria: los gajos exteriores pierden piso antes que el centro.
  feria: Array.from({ length: 12 }, (_, i): Losa => { const a = i * Math.PI / 6, r = 4.2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, w: 2.25, d: 2.25, parte: "gajo", cae: 0.28 + (i % 4) * 0.12 }; }).concat(
    // El anillo de en medio une el centro con la orilla: sin él quedaba un hueco y todos se caían al acercarse.
    Array.from({ length: 8 }, (_, i): Losa => { const a = i * Math.PI / 4; return { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, w: 1.95, d: 1.95, parte: "gajo", cae: 0.78 + (i % 3) * 0.1 }; }),
    [{ x: 0, z: 0, w: 3.2, d: 3.2, parte: "gajo", cae: 2 }]),
  volcan: cuadricula(5, 2.2, "roca", 0),
  barco: Array.from({ length: 21 }, (_, i): Losa => ({ x: (Math.floor(i / 3) - 3) * 1.8, z: (i % 3 - 1) * 1.8, w: 1.8, d: 1.8, parte: "cubierta", cae: Math.max(Math.abs(Math.floor(i / 3) - 3), Math.abs(i % 3 - 1)) <= 0.5 ? 2 : Math.min(1, 0.35 + Math.abs(Math.floor(i / 3) - 3) * 0.14) })),
  // El andén no se cae: aquí se pierde en las vías, que van atrás y más abajo (VIAS y trenEn).
  tren: Array.from({ length: 14 }, (_, i): Losa => ({ x: (i % 7 - 3) * 2.4, z: i < 7 ? -1.1 : 1.9, w: 2.4, d: 3, parte: "anden", cae: 2 })),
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
  azotea: { sale: 4.2, vista: 7.5 }, ring: { sale: 3.9, vista: 7 }, rascacielos: { sale: 4.1, vista: 8 }, avion: { sale: 5, vista: 9 }, alberca: { sale: 4.3, vista: 8 }, feria: { sale: 3.7, vista: 7.5 }, volcan: { sale: 3.8, vista: 7.5 }, barco: { sale: 2.7, vista: 6.5 }, tren: { sale: 3, vista: 8.2 },
};
/** Dónde empieza cada quien, mirando al centro. En el avión, en dos filas sobre el tubo. */
export function salidas(id: IdEscenario, n: number): { x: number; z: number }[] {
  if (id === "avion") return Array.from({ length: n }, (_, i) => ({ x: (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * Math.min(2.4, 7.2 / Math.max(1, Math.ceil(n / 2) - 1)), z: i % 2 ? 1 : -1 }));
  if (id === "tren") return Array.from({ length: n }, (_, i) => ({ x: (i % 7 - (Math.min(n, 7) - 1) / 2) * Math.min(2.2, 13.2 / Math.min(n, 7)), z: n > 7 ? (i < 7 ? -0.4 : 2) : i % 2 ? 0.1 : 1.7 }));
  const r = RADIO[id].sale;
  return Array.from({ length: n }, (_, i) => ({ x: Math.sin((i / n) * Math.PI * 2) * r, z: Math.cos((i / n) * Math.PI * 2) * r }));
}

/** Viento en el segundo s de la ronda. `llega` = ya se siente venir (aviso). */
export function vientoEn(id: IdEscenario, s: number, ronda = 1): { x: number; z: number; llega: boolean } {
  if (id === "avion") { const f = 0.7 + Math.max(0, Math.sin(s * 0.7)) * 0.9; return s < 2 ? { x: 0, z: 0, llega: false } : { x: f, z: Math.sin(s * 0.45) * 0.35, llega: false }; }
  if (id === "barco") { const fase = (s + ronda * 1.7) % 8, f = fase < 1.2 ? 0 : Math.sin((fase - 1.2) / 6.8 * Math.PI) * 1.45; return { x: f, z: Math.sin(s * 0.7) * f * 0.18, llega: fase < 1.2 }; }
  // El tren jala hacia las vías mientras pasa, cada vez más: después del minuto ya nadie aguanta y la ronda termina.
  if (id === "tren") { const t = trenEn(s); return { x: 0, z: t.fase === "pasa" ? -(Math.min(2.1, 0.9 + s * 0.025) + Math.max(0, s - 60) * 0.12) : 0, llega: false }; }
  if (id !== "rascacielos") return { x: 0, z: 0, llega: false };
  const CADA = 7, n = Math.floor(s / CADA), k = s - n * CADA, a = n * 2.4 + ronda * 1.3; // cada 7 s: avisa 1.2 s y sopla 1.8 s
  if (n < 1) return { x: 0, z: 0, llega: k > CADA - 1.2 };
  const f = k < 1.8 ? Math.sin((k / 1.8) * Math.PI) * 2.6 : 0;
  return { x: Math.cos(a) * f, z: Math.sin(a) * f, llega: k > CADA - 1.2 };
}

/** Lo que hace el clima en la pista (Elías, 26 dic 2026): mojada o con nieve resbala un poco; con tormenta, además, hay rachas. */
export function climaEnPista(clima: string, s: number): { resbala: number; x: number; z: number } {
  const racha = clima === "tormenta" && s > 3 ? Math.max(0, Math.sin(s * 0.8)) * 0.9 : 0, a = Math.floor(s * 0.8 / (Math.PI * 2)) * 2.4;
  return { resbala: { lluvia: 0.14, tormenta: 0.17, nieve: 0.17 }[clima] ?? 0, x: Math.cos(a) * racha, z: Math.sin(a) * racha };
}

// ---------- Estación: el andén, las vías al fondo y el tren (Elías, 26 dic 2026) ----------
/** El andén va de `borde` a `frente`; atrás, `hondo` más abajo, están las vías hasta `fondo`. `eje`: por dónde corre el tren. */
export const VIAS = { borde: -2.6, frente: 3.4, fondo: -6.4, lado: 8.4, hondo: 1.25, eje: -4.5, ancho: 2.9, largo: 23, vel: 30, sale: 27, avisa: 1.9 } as const;
/** El tren que toca en el segundo s: `x` es el frente y `va` hacia dónde corre. Pasan más seguido conforme avanza la ronda. */
export function trenEn(s: number): { fase: "nada" | "avisa" | "pasa"; x: number; va: 1 | -1; n: number } {
  const dura = (VIAS.sale * 2 + VIAS.largo) / VIAS.vel;
  let t = 7, n = 1;
  while (s > t + dura) { t += dura + (t < 20 ? 5.2 : t < 45 ? 3.6 : 2.4); n++; }
  const va = n % 2 ? 1 : -1, x = va * (-VIAS.sale + (s - t) * VIAS.vel);
  return { fase: s >= t ? "pasa" : s >= t - VIAS.avisa ? "avisa" : "nada", x, va, n };
}
/** ¿El tren le pega a quien está ahí, abajo? (medidas del escenario, sin su talla) */
export function lePegaElTren(tren: { fase: string; x: number; va: number }, x: number, z: number, radio: number): boolean {
  if (tren.fase !== "pasa" || Math.abs(z - VIAS.eje) > VIAS.ancho / 2 + radio) return false;
  const atras = (tren.x - x) * tren.va; // cuánto pasó ya el frente
  return atras >= -radio && atras <= VIAS.largo;
}
