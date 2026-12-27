// Medallón del personaje (diseño «Círculos de los personajes», 22 dic 2026): rango por nivel, qué aro se ve,
// tamaños de los dígitos dibujados de la medalla y fondo amarillo o celeste según el color de la foto.

export type Rango = "comun" | "rara" | "epica" | "legendaria" | "maestro" | "gran-maestro" | "diamante" | "campeon" | "mitico" | "inmortal" | "leyenda";
export type Saga = "saga-magia" | "saga-heroes" | "saga-noche" | "saga-galaxia" | "saga-cuento" | "saga-caricatura";
export type Aro = Rango | Saga | "blanco";

/** Un rango cada 10 niveles (1–9 común … 90–99 inmortal), Leyenda ALV en el 100. */
const RANGOS: readonly Rango[] = ["comun", "rara", "epica", "legendaria", "maestro", "gran-maestro", "diamante", "campeon", "mitico", "inmortal"];
export const SAGAS: readonly Saga[] = ["saga-magia", "saga-heroes", "saga-noche", "saga-galaxia", "saga-cuento", "saga-caricatura"];
/** Nombre de cada saga en pantalla (sin marcas). */
export const NOMBRE_SAGA: Record<Saga, string> = {
  "saga-magia": "Magia", "saga-heroes": "Héroes", "saga-noche": "Noche", "saga-galaxia": "Galaxia", "saga-cuento": "Cuento", "saga-caricatura": "Caricatura",
};

export function rangoDeNivel(n: number): Rango {
  if (!Number.isFinite(n) || n < 1) return "comun";
  if (n >= 100) return "leyenda";
  return RANGOS[Math.floor(n / 10)]!;
}

export const esSaga = (a: string): a is Saga => (SAGAS as readonly string[]).includes(a);

/** El aro de cada saga del catálogo (`ficha.saga`). La que no está aquí lleva el de caricatura. */
const ARO_DE: Record<string, Saga> = {
  marvel: "saga-heroes", invincible: "saga-heroes", "the-boys": "saga-heroes", increibles: "saga-heroes", dc: "saga-noche", gremlins: "saga-noche", monstruos: "saga-noche",
  "star-wars": "saga-galaxia", et: "saga-galaxia", "volver-al-futuro": "saga-galaxia", "harry-potter": "saga-magia", "senor-de-los-anillos": "saga-magia", "mago-de-oz": "saga-magia",
  disney: "saga-cuento", piratas: "saga-cuento",
};
/** El aro es el de la saga del personaje; sin personaje conocido, el blanco (Elías, 27 dic 2026: «solo el aro de cada saga»). */
export const aroDeSaga = (saga: string | null | undefined): Saga | "blanco" => (saga ? ARO_DE[saga] ?? "saga-caricatura" : "blanco");

/** Ancho de cada dígito dibujado cuando mide 120 px de alto (`arte-niveles/digitos/anchos.json`). */
export const ANCHOS_DIGITO: Record<string, number> = { 0: 87, 1: 54, 2: 79, 3: 81, 4: 87, 5: 83, 6: 83, 7: 79, 8: 83, 9: 83 };

/** Dígitos del nivel para una cara de medalla de `cara` px: 62 / 56 / 42 % de alto según 1, 2 o 3 cifras. */
export function digitosDe(n: number, cara: number) {
  const v = Math.max(1, Math.min(100, Math.floor(Number.isFinite(n) ? n : 1)));
  const s = String(v);
  const alto = cara * (s.length >= 3 ? 0.42 : s.length === 2 ? 0.56 : 0.62);
  return [...s].map(d => ({ d, alto, ancho: ANCHOS_DIGITO[d]! / 120 * alto, margen: alto * 0.04 }));
}

export const FONDOS: Record<"amarillo" | "celeste", readonly [string, string, string]> = {
  amarillo: ["#fff7c2", "#f7dc55", "#f3a93d"],
  celeste: ["#f2feff", "#a8ecf7", "#52c9e6"],
};

/** Color dominante de la figura (pixeles opacos y saturados): cálida → celeste, fría → amarillo. */
export function tonoDePixeles(d: Uint8ClampedArray): "amarillo" | "celeste" {
  let cal = 0, fri = 0;
  for (let i = 0; i + 3 < d.length; i += 4) {
    if (d[i + 3]! < 200) continue;
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    if (c < 40) continue;
    let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
    h = (h * 60 + 360) % 360;
    const w = c / 255;
    if (h < 75 || h > 330) cal += w; else if (h > 150 && h < 300) fri += w; else fri += w * 0.4;
  }
  return cal > fri ? "celeste" : "amarillo";
}

/** Archivos dentro de `public/arte/` (la pantalla les pone la base con `urlArte`). */
export const archivoAro = (a: Aro, frente = false) => `niveles/aros/aro-${a}${frente ? "-frente" : ""}.webp`;
export const archivoMedalla = (a: Aro, frente = false) => `niveles/medallas/medalla-${a}${frente ? "-frente" : ""}.webp`;
export const archivoDigito = (d: string) => `niveles/digitos/${d}.webp`;
