// Mapa «México» de la Arena (30 dic 2026): nueve ciudades con sus monumentos, 200 × 200. Puro, igual que arena-mapa.ts.
// Aquí va solo lo que estorba y cubre; cúpulas, estatuas, letreros, volcanes y ciudadanos los dibuja tools/personajes/minijuegos/arena-mexico.js.
import type { Caja, Kit, Lugar } from "./arena-mapa";

/** Letreros de las tiendas. Están juntos para poder cambiarlos o quitarlos de una vez. */
export const TIENDAS = { oxxo: "OXXO", coppel: "COPPEL", elektra: "ELEKTRA" } as const;
export type TiendaId = keyof typeof TIENDAS;
export const LUGARES_MEXICO: readonly Lugar[] = [{ n: "Ciudad de México", x: 0, z: 0 }, { n: "León", x: 0, z: 74 }, { n: "Guanajuato", x: 74, z: 74 }, { n: "Guadalajara", x: 74, z: 0 }, { n: "Monterrey", x: 74, z: -74 }, { n: "Puebla", x: 0, z: -74 }, { n: "Chichén Itzá", x: -74, z: -74 }, { n: "Querétaro", x: -74, z: 0 }, { n: "Cancún", x: -74, z: 74 }];
export const SALIDAS_MEXICO: readonly [number, number][] = [[14, 40], [-14, -40], [40, -8], [-40, 8]];
/** Dónde va cada cosa que el dibujo adorna. `g`: cuartos de vuelta. */
export interface Adorno { que: "tienda" | "letras" | "angel" | "palacio" | "arco" | "pipila" | "catedral" | "minerva" | "faroComercio" | "horno" | "iglesia" | "piramide" | "acueducto" | "palapa" | "faro" | "puesto" | "fuente" | "banca"; x: number; z: number; g: number; y?: number; marca?: TiendaId; texto?: string; color?: number }
export const ROSA = 10, AMARILLO = 11, TURQUESA = 12, NARANJA = 13, MORADO = 14, CREMA = 15, CANTERA = 16, CALIZA = 17, BLANCO = 18;

export function mapaMexico({ sitio, casa, edificio, obra, arbol, auto, caja, barrera, cofres }: Kit): Adorno[] {
  const adornos: Adorno[] = [], pon = (que: Adorno["que"], x: number, z: number, g = 0, o: Partial<Adorno> = {}) => { adornos.push({ que, x, z, g, ...o }); };
  /** Cerro de terrazas: cada una sube 0.5 y se camina. */
  const cerro = (x: number, z: number, r: number, n: number, paso: number, color = 8, tipo: Caja["tipo"] = "loma") => { const { b } = sitio(x, z); for (let i = 0; i < n; i++) { const k = r - i * paso; b(tipo, -k, k, -k * 0.85, k * 0.85, 0, 0.5 * (i + 1), color); } };
  /** Letras de la ciudad: también cubren. */
  const letras = (texto: string, x: number, z: number, g = 0) => { const l = [...texto].length * 0.75; sitio(x, z, g).b("oculta", -l, l, -0.4, 0.4, 0, 1.9, ROSA); pon("letras", x, z, g, { texto }); };
  /** Tienda a la que se entra: aparador al frente (+z), anaqueles, caja y azotea. */
  function tienda(marca: TiendaId, x: number, z: number, g: number) {
    const { b, esc, cofre } = sitio(x, z, g), c = marca === "elektra" ? AMARILLO : BLANCO; pon("tienda", x, z, g, { marca });
    b("muro", -6, 6, -4.5, -4, 0, 4, c); for (const s of [-1, 1]) { b("muro", s > 0 ? 5.5 : -6, s > 0 ? 6 : -5.5, -4, 4.5, 0, 4, c); b("muro", s > 0 ? 1.4 : -5.5, s > 0 ? 5.5 : -1.4, 4, 4.5, 0, 0.9, c); b("muro", s > 0 ? 1.4 : -1.8, s > 0 ? 1.8 : -1.4, 4, 4.5, 0.9, 2.5, c); }
    b("muro", -5.5, 5.5, 4, 4.5, 3.4, 0.6, c); b("muro", -6, 6, -4.5, 4.5, 4, 0.4, 7); b("oculta", -6.2, 6.2, 4.1, 4.7, 4.4, 1.3, c); for (const x0 of [-6, 5.6]) b("muro", x0, x0 + 0.4, -4.5, 4.1, 4.4, 0.6, c); b("muro", -5.6, 1.6, -4.5, -4.1, 4.4, 0.6, c); b("muro", 3.4, 5.6, -4.5, -4.1, 4.4, 0.6, c);
    b("oculta", -4, 0.4, -1.9, -1.1, 0, 1.6, 7); b("oculta", -4, 0.4, 0.9, 1.7, 0, 1.6, 7); b("oculta", 3, 3.9, -2.2, 1.6, 0, 1.1, 7); esc(2.5, -4.5, 0, -1, 4.4); cofre(4.7, -2.6); cofre(-3, 0, 4.4);
  }
  const puesto = (x: number, z: number, g: number, color: number) => { sitio(x, z, g).b("oculta", -1.7, 1.7, -0.6, 0.6, 0, 1.15, color); pon("puesto", x, z, g, { color }); };
  const fuente = (x: number, z: number) => { const { b } = sitio(x, z); b("piedra", -3.4, 3.4, -3.4, -2.8, 0, 0.8, CANTERA); b("piedra", -3.4, 3.4, 2.8, 3.4, 0, 0.8, CANTERA); for (const s of [-3.4, 2.8]) b("piedra", s, s + 0.6, -2.8, 2.8, 0, 0.8, CANTERA); b("bloque", -2.8, 2.8, -2.8, 2.8, 0, 0.35, 4); b("piedra", -0.7, 0.7, -0.7, 0.7, 0.35, 1.8, CANTERA); pon("fuente", x, z); };
  const banca = (x: number, z: number, g: number) => { sitio(x, z, g).b("oculta", -1.2, 1.2, -0.35, 0.35, 0, 0.55, 5); pon("banca", x, z, g); };
  const taxi = (x: number, z: number, g: number) => auto(x, z, g, ROSA), pesero = (x: number, z: number, g: number, c = 19) => { const { b } = sitio(x, z, g); b("auto", -3.1, 3.1, -1.15, 1.15, 0, 2.6, c); };
  const arboles = (color: number, l: readonly (readonly [number, number])[]) => l.forEach(([x, z]) => arbol(x, z, 0, color));

  // ---------- Ciudad de México: Reforma, el Ángel y Bellas Artes ----------
  { const { b, esc, cofre } = sitio(0, 0); pon("angel", 0, 0); for (const [i, r] of [9.5, 8.6, 7.7].entries()) b("piedra", -r, r, -r, r, 0, 0.5 * (i + 1), CALIZA); b("piedra", -3.4, 3.4, -3.4, 3.4, 1.5, 4, CALIZA); b("oculta", -1.2, 1.2, -1.2, 1.2, 5.5, 22, CALIZA); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) b("piedra", x * 6 - 0.9, x * 6 + 0.9, z * 6 - 0.9, z * 6 + 0.9, 1.5, 1.8, CALIZA); esc(3.4, 0, 1, 0, 5.5); cofre(-2.4, 2.4, 5.5); cofre(0, -5.6, 1.5); }
  { const X = -30, { b, esc, cofre } = sitio(X, 0, 1); pon("palacio", X, 0, 1); // el frente ve a la glorieta
    b("muro", -11, -2, 6.5, 7, 0, 6, BLANCO); b("muro", 2, 11, 6.5, 7, 0, 6, BLANCO); b("muro", -2, 2, 6.5, 7, 4.2, 1.8, BLANCO); b("muro", -11, -1.5, -7, -6.5, 0, 6, BLANCO); b("muro", 1.5, 11, -7, -6.5, 0, 6, BLANCO); b("muro", -1.5, 1.5, -7, -6.5, 3.4, 2.6, BLANCO);
    for (const s of [-1, 1]) { const x = (a: number, c: number): [number, number] => (s > 0 ? [a, c] : [-c, -a]); b("muro", ...x(10.5, 11), -6.5, -1.5, 0, 6, BLANCO); b("muro", ...x(10.5, 11), 1.5, 6.5, 0, 6, BLANCO); b("muro", ...x(10.5, 11), -1.5, 1.5, 0, 1.2, BLANCO); b("muro", ...x(10.5, 11), -1.5, 1.5, 3.4, 2.6, BLANCO); for (const z of [-3, 3]) b("piedra", s * 5 - 0.6, s * 5 + 0.6, z - 0.6, z + 0.6, 0, 6, CALIZA); }
    b("muro", -11, 11, -7, 7, 6, 0.4, 7); b("oculta", -3.6, 3.6, -3.6, 3.6, 6.4, 3.2, NARANJA); b("oculta", -2, 2, -2, 2, 9.6, 1.6, NARANJA); b("piedra", -2.4, 2.4, -1, 1, 0, 1.1, CALIZA); esc(7, -7, 0, -1, 6.4); cofre(0, -3); cofre(8, 3, 0); cofre(-8, 0, 6.4); }
  tienda("oxxo", 24, 20, 3); tienda("elektra", 26, -20, 3); edificio(-22, 28, 1, ROSA); edificio(-24, -28, 0, TURQUESA); edificio(38, 34, 2, AMARILLO); casa(34, 2, 1, MORADO); casa(-38, 36, 0, NARANJA); casa(38, -37, 3, ROSA);
  letras("CDMX", 0, 14); taxi(4, 26, 0); taxi(-4, -24, 0); pesero(3.6, -36, 1); auto(-4, 38, 0, 4); auto(16, 5, 1, 5); puesto(13, 32, 3, 3); puesto(13, 37, 3, 5); puesto(-13, -14, 1, NARANJA); banca(-12, 15, 0); banca(12, -15, 2); barrera(0, -17, 1); caja(-14, 33); caja(18, -36); caja(20.4, -36, 3); caja(41, 14); caja(-41, -14); barrera(-38, 19, 0); barrera(40, -14, 1);
  arboles(MORADO, [[-12, 24], [12, 24], [-12, -24], [12, -28], [-13, 41], [31, 32], [-32, -18], [18, 41]]); arboles(8, [[-32, 20], [-40, -26], [31, -9], [42, 24], [-18, -42]]);
  cofres.push([24, 34, 0], [-22, 28, 4], [38, 34, 8], [-24, -28, 8], [8, -40, 0], [-32, -40, 0], [42, 8, 0]);

  // ---------- León: el Arco de la Calzada ----------
  { const { b, esc, cofre } = sitio(0, 74); pon("arco", 0, 74); for (const s of [-1, 1]) { b("piedra", s * 5 - 1.8, s * 5 + 1.8, -2, 2, 0, 9, CANTERA); b("piedra", s * 5 - 2.2, s * 5 + 2.2, -2.4, 2.4, 0, 1, CANTERA); } b("piedra", -7.2, 7.2, -2.2, 2.2, 9, 2.4, CANTERA); b("oculta", -1.8, 1.8, -0.8, 0.8, 11.4, 2.4, AMARILLO); esc(7.2, 0, 1, 0, 11.4); cofre(5, 0, 11.4); }
  tienda("coppel", -26, 63, 0); casa(24, 62, 2, AMARILLO); casa(-20, 90, 0, TURQUESA); casa(-36, 88, 0, ROSA); edificio(22, 90, 0, NARANJA); casa(37, 80, 1, BLANCO); letras("LEÓN", 0, 62, 2); fuente(0, 90);
  for (const [i, x] of [-13, -18, -23, -28].entries()) puesto(x, 78, i % 2 ? 0 : 2, [3, 5, NARANJA, MORADO][i]!); auto(12, 73, 1, 3); auto(-36, 75, 1, 11); pesero(26, 74, 0, 5); barrera(12, 82, 0); barrera(-10, 68, 1); caja(33, 65); caja(-9, 94); caja(-11.4, 94, 3); banca(6, 84, 0); arboles(8, [[-10, 84], [10, 66], [-38, 66], [32, 93], [12, 96], [-42, 80]]); arboles(MORADO, [[-6, 97], [38, 68]]);
  cofres.push([-28, 81, 0], [22, 90, 8], [12, 87, 0], [-20, 90, 4]);

  // ---------- Guanajuato: el Pípila y las casas de colores ----------
  cerro(80, 80, 13, 8, 1.35, CANTERA, "piedra"); { const { b, cofre } = sitio(80, 80); pon("pipila", 80, 80, 3, { y: 4 }); b("piedra", -1.5, 1.5, -1.5, 1.5, 4, 2.6, CALIZA); b("oculta", -0.9, 0.9, -0.9, 0.9, 6.6, 5, CANTERA); cofre(-2.6, 0, 4); }
  casa(60, 60, 0, ROSA); casa(76, 60, 0, AMARILLO); casa(92, 60, 0, TURQUESA); edificio(60, 76, 1, NARANJA); casa(60, 92, 2, MORADO); casa(76, 96 - 1, 2, 3); letras("GUANAJUATO", 72, 55.4, 2); auto(66, 66, 1, 4); puesto(68.5, 60, 1, 5); puesto(84, 60, 1, 3); caja(96.4, 92); caja(96.4, 67); caja(96, 76, 3); banca(64.5, 84, 1); arboles(8, [[95, 84], [90, 95], [68, 92], [55, 84]]); arboles(MORADO, [[55, 68], [84.4, 66]]);
  cofres.push([60, 76, 8], [70, 66, 0], [96, 96, 0], [60, 60, 4]);

  // ---------- Guadalajara: la Catedral y la Minerva ----------
  { const { b, esc, cofre } = sitio(82, 0, 3); pon("catedral", 82, 0, 3); // el frente ve al centro
    for (const s of [-1, 1]) { b("piedra", s * 6 - 2, s * 6 + 2, 9, 13, 0, 12, CALIZA); b("oculta", s * 6 - 1.2, s * 6 + 1.2, 9.8, 12.2, 12, 6, AMARILLO); b("muro", s > 0 ? 7 : -7.5, s > 0 ? 7.5 : -7, -12, 1, 0, 7, CREMA); b("muro", s > 0 ? 7 : -7.5, s > 0 ? 7.5 : -7, 3.4, 9, 0, 7, CREMA); b("muro", s > 0 ? 7 : -7.5, s > 0 ? 7.5 : -7, 1, 3.4, 3.2, 3.8, CREMA); for (const z of [-8, -3, 5]) b("piedra", s * 3.8 - 0.5, s * 3.8 + 0.5, z - 0.5, z + 0.5, 0, 7, CALIZA); }
    b("piedra", -4, -1.6, 11, 12, 0, 8.5, CALIZA); b("piedra", 1.6, 4, 11, 12, 0, 8.5, CALIZA); b("piedra", -1.6, 1.6, 11, 12, 4, 4.5, CALIZA); b("muro", -7.5, 7.5, -12.5, -12, 0, 7, CREMA); b("muro", -7.5, 7.5, -12.5, 11, 7, 0.4, 7); b("oculta", -2.6, 2.6, -8.6, -3.4, 7.4, 3, AMARILLO); b("piedra", -2, 2, -10.6, -9.2, 0, 1.1, CALIZA); esc(7.5, -7, 1, 0, 7.4); cofre(0, -11.3); cofre(0, 4, 7.4); cofre(-5.4, 0); }
  { const { b, cofre } = sitio(62, -30); pon("minerva", 62, -30); b("piedra", -6, 6, -6, 6, 0, 0.5, CALIZA); b("bloque", -5, 5, -5, 5, 0.5, 0.3, 4); b("piedra", -1.6, 1.6, -1.6, 1.6, 0.5, 3.2, CALIZA); b("oculta", -0.8, 0.8, -0.8, 0.8, 3.7, 4.6, 5); cofre(0, 3.4, 0.8); }
  tienda("elektra", 64, 30, 3); tienda("oxxo", 86, -32, 0); casa(82, 34, 1, NARANJA); casa(92, 36, 1, TURQUESA); letras("GUADALAJARA", 60, 0, 3); fuente(62, 14); auto(56.5, -14, 0, 3); taxi(74, -20, 1); puesto(66, -15, 0, 5); puesto(76, 21, 2, NARANJA); banca(62, -9, 1); caja(96, 20); caja(97, -18); caja(72, 42); barrera(74, -40, 0); barrera(55, 22, 1); arboles(MORADO, [[57, 8], [57, -8], [68, 19], [72, -28], [96, 44]]); arboles(8, [[96, -42], [58, 42], [97, 0], [74, 30]]);
  cofres.push([72, -36, 0], [82, 34, 4], [96, 28, 0]);

  // ---------- Monterrey: el Faro del Comercio y el Horno ----------
  { const { b, cofre } = sitio(62, -72); pon("faroComercio", 62, -72); b("piedra", -2.6, 2.6, -4.4, 4.4, 0, 0.5, CALIZA); b("oculta", -0.8, 0.8, -3, 3, 0.5, 34, NARANJA); cofre(-1.7, 0, 0.5); }
  obra(84, -66); pon("horno", 84, -66); edificio(64, -92, 1, 9); tienda("oxxo", 84, -89, 0); casa(60, -59, 0, NARANJA); letras("MONTERREY", 61, -82, 0); auto(72, -80, 1, 9); auto(73, -72, 0, 4); auto(94, -78, 1, 3); pesero(74, -92, 1, 4); barrera(70, -62, 1); barrera(95, -55, 0); caja(72, -56); caja(96, -68); caja(96, -70.4, 3); arboles(8, [[55, -64], [55, -96], [96, -96], [72, -98], [96, -84]]);
  cofres.push([64, -92, 8], [87.4, -69, 8], [56, -78, 0], [92, -58, 0], [84, -80, 0]);

  // ---------- Puebla: la iglesia sobre la pirámide de Cholula ----------
  cerro(0, -76, 18, 9, 1.15); { const { b, esc, cofre } = sitio(0, -76); pon("iglesia", 0, -76, 0, { y: 4.5 }); const c = AMARILLO;
    for (const s of [-1, 1]) { b("muro", s > 0 ? 3.5 : -4, s > 0 ? 4 : -3.5, -5, 3, 4.5, 5, c); b("muro", s * 3.4 - 1.2, s * 3.4 + 1.2, 3, 5.4, 4.5, 7.5, c); b("oculta", s * 3.4 - 0.8, s * 3.4 + 0.8, 3.4, 5, 12, 2.4, c); } b("muro", -3.5, 3.5, -5, -4.5, 4.5, 5, c); b("muro", -2.2, -1.1, 3, 3.6, 4.5, 5.8, c); b("muro", 1.1, 2.2, 3, 3.6, 4.5, 5.8, c); b("muro", -1.1, 1.1, 3, 3.6, 7.6, 2.7, c); b("muro", -4, 4, -5, 3, 9.5, 0.4, 7); b("oculta", -1.8, 1.8, -3.8, -0.2, 9.9, 2.2, c); esc(4, -2, 1, 0, 9.9); cofre(0, -3.4, 4.5); cofre(2.8, 1.8, 9.9); }
  casa(-32, -64, 1, 4); casa(-32, -78, 1, BLANCO); casa(-32, -92, 1, AMARILLO); casa(32, -92, 3, TURQUESA); edificio(33, -76, 2, 3); tienda("coppel", 32, -62, 0); letras("PUEBLA", 0, -56, 0); auto(-22, -66, 0, 4); auto(24, -84, 0, 18); taxi(20, -57, 1); puesto(-20, -86, 1, 4); puesto(-20, -80, 1, AMARILLO); puesto(22, -73, 3, ROSA); banca(-10, -57, 0); banca(10, -57, 0); barrera(-22, -95, 0); caja(-39, -71); caja(20, -96); arboles(8, [[-24, -58], [-18, -97], [16, -97], [40, -84], [-41, -85]]); arboles(MORADO, [[-41, -57], [24, -96]]);
  cofres.push([33, -76, 4], [-26, -71, 0], [-32, -92, 4], [40, -69, 0]);

  // ---------- Chichén Itzá: la pirámide y las columnas ----------
  { const X = -78, Z = -78, { cofre } = sitio(X, Z); pon("piramide", X, Z); for (let i = 0; i < 9; i++) { const r = 14 - i * 1.25; sitio(X, Z).b("piedra", -r, r, -r, r, i, 1, CALIZA); }
    for (let g = 0; g < 4; g++) { const { b } = sitio(X, Z, g); for (let i = 0; i < 18; i++) { const z = 15.6 - i * 0.69; b("piedra", -2, 2, z - 1.4, z, 0, 0.5 * (i + 1), CALIZA); } b("piedra", -2.6, -0.9, 2, 2.6, 9, 3, CALIZA); b("piedra", 0.9, 2.6, 2, 2.6, 9, 3, CALIZA); } sitio(X, Z).b("piedra", -2.9, 2.9, -2.9, 2.9, 12, 0.6, CALIZA); cofre(0, 0, 9); cofre(3.3, -3.3, 9); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) sitio(-62 + i * 2.4, -60 - k * 4.6).b("piedra", -0.6, 0.6, -0.6, 0.6, 0, i === 3 && k === 1 ? 1.6 : 3.8, CALIZA);
  { const { b, cofre } = sitio(-90, -59.3, 1); for (const s of [-1, 1]) { b("piedra", s * 4 - 0.7, s * 4 + 0.7, -7, 7, 0, 5, CALIZA); } b("piedra", -1.2, 1.2, -3.6, -2.4, 0, 1.2, CALIZA); cofre(0, 0); } // juego de pelota
  { const { b } = sitio(-59, -90); b("piedra", -4, 4, -4, 4, 0, 0.5, 9); b("bloque", -3.2, 3.2, -3.2, 3.2, 0.5, 0.25, 4); } letras("CHICHÉN ITZÁ", -74, -55.4, 2); puesto(-60, -78, 1, NARANJA); puesto(-60, -83, 1, MORADO); caja(-96, -92); caja(-94, -66); barrera(-68, -58, 0);
  arboles(8, [[-97, -97], [-97, -76], [-95, -71], [-60, -97], [-68, -97], [-52, -82], [-62, -74], [-84, -97], [-49, -98], [-97, -46], [-82, -58]]); cofres.push([-57.3, -62.3, 0], [-59, -90, 0.75], [-94, -84, 0]);

  // ---------- Querétaro: el Acueducto ----------
  { const { b, esc, cofre } = sitio(-80, 0); pon("acueducto", -80, 0); for (let i = 0; i < 11; i++) b("piedra", -1.1, 1.1, -41 + i * 8, -39 + i * 8, 0, 9, CANTERA); b("piedra", -1.1, 1.1, -41, 41, 9, 1.2, CANTERA); esc(1.1, 0, 1, 0, 10.2); esc(-1.1, -24, -1, 0, 10.2); esc(-1.1, 24, -1, 0, 10.2); cofre(0, 12, 10.2); cofre(0, -30, 10.2); }
  tienda("oxxo", -64, 30, 1); casa(-63, -34, 1, CANTERA); casa(-63, -18, 1, NARANJA); edificio(-92, -20, 0, AMARILLO); casa(-92, 20, 1, CANTERA); casa(-92, 36, 1, TURQUESA); fuente(-65, 4); letras("QUERÉTARO", -56, -4, 1); auto(-72, -26, 0, 3); auto(-72, 18, 0, 4); taxi(-87, 2, 0); puesto(-66, 14, 0, 3); puesto(-60, 14, 0, MORADO); banca(-65, -4, 0); banca(-71, 4, 1); caja(-94, 4); caja(-94, 6.6, 3); caja(-70, 40); barrera(-94, -8, 1); barrera(-72, -8, 0);
  arboles(MORADO, [[-58, 9], [-58, -10], [-72, 11], [-86, -38], [-96, -34]]); arboles(8, [[-56, 40], [-55, -42], [-97, 12], [-86, 28], [-70, -42]]); cofres.push([-92, -20, 8], [-60, -26, 0], [-96, 28, 0], [-63, -18, 4]);

  // ---------- Cancún: playa, palapas y faro ----------
  { const { b, esc, cofre } = sitio(-92, 90); pon("faro", -92, 90); b("piedra", -3, 3, -3, 3, 0, 0.5, BLANCO); b("oculta", -1.9, 1.9, -1.9, 1.9, 0.5, 11, BLANCO); b("piedra", -2.7, 2.7, -2.7, 2.7, 11.5, 0.4, BLANCO); b("oculta", -1, 1, -1, 1, 11.9, 2.2, 3); esc(1.9, 0, 1, 0, 11.9); cofre(-1.9, -1.9, 11.9); }
  for (const [x, z] of [[-74, 74], [-86, 74], [-74, 90], [-62, 84]] as const) { const { b, cofre } = sitio(x, z); pon("palapa", x, z); for (const a of [-2.4, 2.4]) for (const c of [-2.4, 2.4]) b("oculta", a - 0.18, a + 0.18, c - 0.18, c + 0.18, 0, 3, 1); b("oculta", -1.4, 1.4, -0.5, 0.5, 0, 1.1, 1); if (x < -70) cofre(0, 1.4); }
  edificio(-60, 62, 1, TURQUESA); edificio(-60, 96 - 2, 1, BLANCO); casa(-92, 62, 0, NARANJA); casa(-76, 61, 0, ROSA); letras("CANCÚN", -80, 82.5, 0); auto(-66, 72, 1, 18); auto(-68, 67.4, 1, NARANJA); puesto(-84, 66, 1, TURQUESA); caja(-96, 78); caja(-66, 78); caja(-82, 96); caja(-79.4, 96, 3); banca(-68, 96, 0); barrera(-56, 74, 1); arboles(AMARILLO, [[-80, 78], [-80, 87], [-68, 84], [-96, 72], [-96, 84], [-87, 82], [-86, 97], [-72, 97], [-68, 90], [-97, 97], [-55, 80], [-55, 88]]);
  cofres.push([-60, 62, 8], [-97, 68, 0]);
  return adornos;
}
