// El ambiente de cada sección del álbum en una sola tabla: lugar de fondo, dos colores, papel de la hoja y un efecto propio y ligero.
// Lo que no está en la tabla hereda de su saga. Datos puros, sin pantalla.
import { COLOR2_SAGA, SUBSAGAS, colorSaga, LUGAR_S, lugarDeSaga } from "../../personajes/niveles/paraAlbum";

export type Efecto = "vinetas" | "chispas" | "rayos" | "estrellas" | "hilos" | "humo" | "holograma" | "nada";
export interface Lugar { /** Imagen de arte/lugares. */ fondo: string; color: string; color2: string; /** Tono de la hoja. */ papel: string; efecto: Efecto }

/** Sagas que ya tienen portada de sección y páginas especiales. La muestra es solo Marvel (Elías, 31 dic 2026). */
export const CON_SECCION: ReadonlySet<string> = new Set(["marvel"]);
/** Quién representa a cada sección en la portada de su saga. */
export const CARA_SECCION: Readonly<Record<string, string>> = { avengers: "capitan-america", "x-men": "wolverine", guardianes: "star-lord", "cuatro-fantasticos": "la-mole", "mundo-aracnido": "spider-man", "villanos-marvel": "thanos", otros: "deadpool" };
const PROPIO: Readonly<Record<string, Partial<Lugar>>> = {
  marvel: { color2: "#f2b632", papel: "#33090f", efecto: "vinetas" },
  "marvel/avengers": { papel: "#0d1d42", efecto: "chispas" },
  "marvel/x-men": { papel: "#2c2608", efecto: "rayos" },
  "marvel/guardianes": { papel: "#24103c", efecto: "estrellas" },
  "marvel/cuatro-fantasticos": { papel: "#08304b", efecto: "estrellas" },
  "marvel/mundo-aracnido": { papel: "#380a12", efecto: "hilos" },
  "marvel/villanos-marvel": { papel: "#1d0c2c", efecto: "humo" },
  "marvel/otros": { papel: "#1c1f2b", efecto: "humo" },
};
export function ambienteDe(saga: string, sub?: string): Lugar {
  const s = SUBSAGAS[saga]?.find(x => x.id === sub), k = sub ? `${saga}/${sub}` : saga;
  return { fondo: LUGAR_S[k] ?? lugarDeSaga(saga), color: s?.color ?? colorSaga(saga), color2: s?.color2 ?? COLOR2_SAGA[saga] ?? colorSaga(saga), papel: "#171a30", efecto: "nada", ...PROPIO[k] };
}
