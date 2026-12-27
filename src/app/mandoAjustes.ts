// El mando de cada quien: qué hace cada botón y qué logo lleva en medio (Elías, 26 dic 2026).
// Lo leen la app y el control de los minijuegos (tools/personajes/minijuegos/control.js), por eso no usa React ni Supabase.
// Hay dos repartos: el de los menús y el de los minijuegos de moverse. En las preguntas y en Digno cada símbolo es siempre
// el suyo, porque la pantalla pide «✕» o «○» por su dibujo.

/** Los ocho botones que se pueden cambiar, como están en el mando. */
export const BOTONES_MANDO = ["x", "o", "c", "t", "l1", "r1", "sel", "start"] as const;
export type BotonFisico = (typeof BOTONES_MANDO)[number];
export type Grupo = "menus" | "juego";
/** En los menús, la función se llama igual que el botón que la trae de fábrica. */
export const FUNCIONES: Record<Grupo, Record<string, string>> = {
  menus: { x: "Aceptar", o: "Atrás", c: "Acción cuadrado", t: "Acción triángulo", l1: "Sección anterior", r1: "Sección siguiente", sel: "Movimientos", start: "Jugar o ¡Listo!" },
  juego: { saltar: "Saltar", golpe: "Golpe", patada: "Patada", poder: "Poder", fijar: "Apuntar a un rival", cubrir: "Cubrirse", movs: "Movimientos", pausa: "Pausa" },
};
export type Reparto = Record<BotonFisico, string>;
export const DE_FABRICA: Record<Grupo, Reparto> = {
  menus: { x: "x", o: "o", c: "c", t: "t", l1: "l1", r1: "r1", sel: "sel", start: "start" },
  juego: { x: "saltar", o: "golpe", c: "patada", t: "poder", l1: "fijar", r1: "cubrir", sel: "movs", start: "pausa" },
};
export const LOGOS_MANDO = ["bloques", "linea", "rombo", "letras"] as const;
export type LogoMando = (typeof LOGOS_MANDO)[number];
export interface AjustesMando { logo: LogoMando; menus: Reparto; juego: Reparto; /** Las dos palancas cambian de lado. */ zurdo: boolean; /** Cuántas veces se ha cambiado: gana el más nuevo entre el celular y la pantalla. */ v: number }

const CLAVE = "alv-mando";
export const ajustesDeFabrica = (v = 0): AjustesMando => ({ logo: "bloques", menus: { ...DE_FABRICA.menus }, juego: { ...DE_FABRICA.juego }, zurdo: false, v });

/** Lo guardado antes del 26 dic trae las funciones que estaban en esos botones. */
const ANTES: Record<string, string> = { poder2: "fijar", festejo: "cubrir" };
/** Vale solo si cada función está una vez: nadie se puede quedar sin «Aceptar» o sin «Pausa». */
function reparto(g: Grupo, x: unknown): Reparto {
  const o = x && typeof x === "object" ? x as Record<string, unknown> : {}, puestas = BOTONES_MANDO.map(b => ANTES[String(o[b])] ?? o[b]), todas = Object.keys(FUNCIONES[g]);
  return todas.every(f => puestas.includes(f)) ? Object.fromEntries(BOTONES_MANDO.map((b, i) => [b, puestas[i]])) as Reparto : { ...DE_FABRICA[g] };
}
/** Lo guardado o lo que llega de otro aparato no es confiable: lo que no cuadra vuelve a como viene de fábrica. */
export function limpiarAjustes(x: unknown): AjustesMando {
  const o = x && typeof x === "object" ? x as Record<string, unknown> : {};
  return { logo: LOGOS_MANDO.includes(o.logo as LogoMando) ? o.logo as LogoMando : "bloques", menus: reparto("menus", o.menus), juego: reparto("juego", o.juego),
    zurdo: o.zurdo === true, v: Number.isSafeInteger(o.v) && (o.v as number) >= 0 ? o.v as number : 0 };
}
/** Pone una función en un botón; el que la tenía se queda con la que había ahí. */
export function ponerFuncion(r: Reparto, b: BotonFisico, funcion: string): Reparto {
  const otro = BOTONES_MANDO.find(k => r[k] === funcion);
  return !otro || otro === b ? r : { ...r, [b]: funcion, [otro]: r[b] };
}
/** En qué botón quedó una función. */
export const botonDe = (r: Reparto, funcion: string): BotonFisico => BOTONES_MANDO.find(b => r[b] === funcion) ?? "x";

const leer = () => { try { return limpiarAjustes(JSON.parse(localStorage.getItem(CLAVE) ?? "null")); } catch { return ajustesDeFabrica(); } };
let ajustes = leer();
const oyentes = new Set<() => void>();
export const ajustesMando = () => ajustes;
export const alCambiarMando = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const poner = (a: AjustesMando) => { ajustes = a; try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch { /* sin almacenamiento: vale para esta visita */ } oyentes.forEach(f => f()); };
export const guardarMando = (c: Partial<Omit<AjustesMando, "v">>) => poner(limpiarAjustes({ ...ajustes, ...c, v: ajustes.v + 1 }));
export const mandoDeFabrica = () => poner(ajustesDeFabrica(ajustes.v + 1));
/** Lo que se cambió en la pantalla llega al celular del mismo anfitrión, y al revés. */
export function recibirMando(x: unknown) {
  if (!x || typeof x !== "object") return;
  const a = limpiarAjustes(x); if (a.v > ajustes.v) poner(a);
}
if (typeof window !== "undefined") window.addEventListener("storage", e => { if (e.key === CLAVE) { ajustes = leer(); oyentes.forEach(f => f()); } });

// ---------- El logo ----------
const LETRAS: Record<LogoMando, string> = {
  bloques: '<path fill="#ff4d57" d="M11 71 31 29 51 71z"/><path fill="#ffd21a" d="M36 29H45L61 63H87V71H55z"/><path fill="#4f8bff" d="M50 29H89L66 57z"/>',
  linea: '<g fill="none" stroke="#fff" stroke-width="9.5" stroke-linejoin="round" stroke-linecap="round"><path d="M17 70 36 30M64 70 83 30M27 57H42"/><path stroke="#ffd21a" d="M36 30 53 70H64"/></g>',
  rombo: '<g fill="none" stroke="#fff" stroke-width="8.5" stroke-linejoin="round" stroke-linecap="round"><path d="M21 45 50 14 79 45M21 56 50 87 79 56"/><path stroke="#ffd21a" d="M43 36V62H60"/></g>',
  letras: '<path fill="none" stroke="#fff" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round" d="M11 68 28 32 34 68M18 56H32M50 32 44 68H58M65 32 69 68 88 32"/>',
};
export const NOMBRE_LOGO: Record<LogoMando, string> = { bloques: "Tres piezas", linea: "Una línea", rombo: "Emblema", letras: "Letras" };
/** El logo como imagen, para la app y para el control de los minijuegos. */
export const srcLogo = (l: LogoMando) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#ffd21a"/><circle cx="50" cy="50" r="43.5" fill="#0d0e1a"/><g transform="translate(50 50) scale(.86) translate(-50 -50)">${LETRAS[l]}</g></svg>`)}`;

// ---------- Qué hace cada botón en cada parte ----------
export type Control = BotonFisico | "pal" | "cruz" | "der";
export interface EscenaMando { id: string; nombre: string; /** Con qué reparto se lee; sin él, los símbolos son fijos. */ grupo?: Grupo; pal: string; cruz: string; der: string; /** Por función (o por botón, si es fijo). Lo que falta no hace nada ahí. */ hace: Record<string, string> }
export const ESCENAS_MANDO: EscenaMando[] = [
  { id: "menus", nombre: "Menús", grupo: "menus", pal: "Elegir opción", cruz: "Elegir opción", der: "Girar al personaje y correr listas", hace: { x: "Aceptar", o: "Atrás", c: "Acción cuadrado", t: "Acción triángulo", l1: "Sección anterior", r1: "Sección siguiente", sel: "Movimientos", start: "Jugar" } },
  { id: "sala", nombre: "Lobby", grupo: "menus", pal: "Elegir opción", cruz: "Elegir opción", der: "Girar a tu personaje", hace: { x: "Aceptar", o: "Atrás", c: "Cambiar figura", t: "Opciones", l1: "Anterior", r1: "Siguiente", sel: "Movimientos", start: "¡Listo!" } },
  { id: "movs", nombre: "Movimientos", grupo: "menus", pal: "Elegir movimiento", cruz: "Elegir movimiento", der: "Girar al personaje", hace: { x: "Hacerlo", o: "Cerrar", c: "Repetir el último", t: "Poderes", l1: "Volver", r1: "Ver más", sel: "Cerrar" } },
  { id: "preguntas", nombre: "Preguntas", pal: "", cruz: "", der: "", hace: { x: "Respuesta equis", o: "Respuesta círculo", c: "Respuesta cuadrado", t: "Respuesta triángulo" } },
  { id: "mesa", nombre: "Mesa y tablero", grupo: "menus", pal: "Elegir carta o casilla", cruz: "Elegir carta o casilla", der: "Girar al personaje y correr listas", hace: { x: "Jugar o tirar", o: "Regresar", c: "Acción cuadrado", t: "Acción triángulo", l1: "Anterior", r1: "Siguiente", sel: "Movimientos · sostén: comodines", start: "Pausa" } },
  { id: "fisicos", nombre: "ALVacío y Piso falso", grupo: "juego", pal: "Moverte", cruz: "Gestos rápidos", der: "Agarrar, o elegir a quién apuntas", hace: { saltar: "Saltar", golpe: "Golpe", patada: "Patada", poder: "Poder · sostén: el segundo", fijar: "Apuntar · otra vez: al siguiente · sostén: a nadie", cubrir: "Sostén para cubrirte", movs: "Movimientos", pausa: "Pausa" } },
  { id: "reflejos", nombre: "Digno", pal: "", cruz: "", der: "", hace: { x: "Cuando salga equis", o: "Cuando salga círculo", c: "Cuando salga cuadrado", t: "Cuando salga triángulo" } },
];
/** Lo que hace cada control en esa parte, ya con los cambios de cada quien. Vacío: ahí no se usa. */
export function rotulos(e: EscenaMando, a: AjustesMando): Record<Control, string> {
  const r = Object.fromEntries(BOTONES_MANDO.map(b => [b, e.hace[e.grupo ? a[e.grupo][b] : b] ?? ""])) as Record<BotonFisico, string>;
  return { ...r, pal: a.zurdo ? e.der : e.pal, der: a.zurdo ? e.pal : e.der, cruz: e.cruz };
}
