// Las zonas nuevas de El puerto y México (la franja de 100 a 200 que ganaron al crecer). Puro, igual que arena-mapa.ts.
// El valle tiene las suyas en arena-zonas-valle.ts. Los pisos (arena, patios, vías) los pintan arena-mundo.js y el radar.
import type { Kit, Lugar } from "./arena-mapa";
import type { Adorno } from "./arena-mapa-mexico";

/** [x, z, ancho, fondo, color, con botones]: manchas del piso de El puerto. */
export const PISOS_PUERTO: readonly (readonly [number, number, number, number, string, boolean])[] = [
  [-46, 104, 92, 50, "#e3c985", true], [-90, 170, 180, 30, "#3f9fd0", false], [104, -46, 50, 92, "#cfd2cc", true], [-46, -154, 92, 50, "#8b8272", false],
  [-154, -46, 50, 92, "#6f767d", true], [104, 104, 50, 50, "#8f9a6a", true], [-154, 104, 50, 50, "#c4b48f", true], [104, -154, 50, 50, "#7d848b", true], [-154, -154, 50, 50, "#57a04f", true],
];
export const LUGARES_NUEVOS_PUERTO: readonly Lugar[] = [{ n: "La playa", x: 0, z: 128 }, { n: "El faro", x: 128, z: 128 }, { n: "Los hoteles", x: 128, z: 0 }, { n: "Las vías", x: 0, z: -128 }, { n: "Las bodegas", x: -128, z: 0 }, { n: "El mercado", x: -128, z: 128 }, { n: "La refinería", x: 128, z: -128 }, { n: "La colina", x: -128, z: -128 }];
/** Salidas sin nave para los mapas de 400, bien separadas. */
export const SALIDAS_GRANDES: readonly [number, number][] = [[182, 182], [-182, -182], [182, -182], [-182, 182], [182, 70], [-182, -70], [182, -70], [-182, 70], [78, 182], [-78, -182], [78, -182], [-78, 182]];

/** Árboles y cajas regados por la orilla, fuera de la carretera: cobertura para quien cae lejos. */
function orilla({ arbol, caja }: Kit) {
  for (let v = -186; v <= 186; v += 24) for (const [x, z] of [[v, -190], [190, v], [-190, v]] as const) if ((v / 24) % 3) arbol(x, z); else caja(x, z);
}

export function zonasPuerto(k: Kit) {
  const { sitio, casa, edificio, obra, arbol, caja, barrera, roca, cont, loma, cofres } = k;
  // La playa: palapas, torre del salvavidas y lanchas.
  for (const [x, z] of [[-30, 118], [-12, 136], [14, 116], [32, 138]] as const) { const { b, cofre } = sitio(x, z); for (const a of [-2.4, 2.1]) for (const c of [-2.4, 2.1]) b("muro", a, a + 0.3, c, c + 0.3, 0, 3, 1); b("bloque", -3.2, 3.2, -3.2, 3.2, 3, 0.35, 1); cofre(0, 0); }
  { const { b, esc, cofre } = sitio(0, 142); for (const a of [-2, 1.4]) for (const c of [-2, 1.4]) b("muro", a, a + 0.6, c, c + 0.6, 0, 5, 3); b("muro", -2.6, 2.6, -2.6, 2.6, 5, 0.4, 7); b("muro", -2.6, 2.6, -2.6, -2.2, 5.4, 1, 3); esc(2.6, 0, 1, 0, 5.4); cofre(0, 0, 5.4); }
  for (const [x, z, c] of [[-38, 150, 3], [24, 152, 4], [42, 108, 5]] as const) { const { b } = sitio(x, z); b("bloque", -4, 4, -1.4, 1.4, 0, 1.1, c); b("bloque", -1.5, 1.5, -0.9, 0.9, 1.1, 1, 6); }
  for (const x of [-44, -22, 2, 26, 46]) { arbol(x, 106); }
  // El faro: tres cuerpos que se adelgazan, con escalera hasta el balcón.
  { const { b, esc, cofre } = sitio(128, 128); b("piedra", -7, 7, -7, 7, 0, 1, 2); b("muro", -3, 3, -3, 3, 1, 10, 6); b("muro", -3.05, 3.05, -3.05, 3.05, 11, 4, 3); b("muro", -3, 3, -3, 3, 15, 5, 6); b("muro", -4.4, 4.4, -4.4, 4.4, 20, 0.4, 7); b("muro", -1.6, 1.6, -1.6, 1.6, 20.4, 2.6, 1); b("muro", -2.2, 2.2, -2.2, 2.2, 23, 0.5, 3); esc(3.05, 0, 1, 0, 20.4); cofre(0, -3.2, 20.4); cofre(-5, 5, 1); }
  casa(112, 144, 2, 3); roca(146, 146, 5, 2.6); roca(146, 108, 4, 2); roca(108, 108, 3, 1.5);
  // Los hoteles: edificios alrededor de la alberca.
  edificio(116, -28, 0, 5); edificio(140, -26, 1, 0); edificio(118, 30, 2, 4); edificio(142, 28, 3, 1);
  { const { b, cofre } = sitio(130, 0); b("bloque", -9, 9, -6, 6, 0, 0.3, 4); for (const s of [-6.8, 6]) b("bloque", -9, 9, s, s + 0.8, 0, 0.45, 6); cofre(0, 8.5); }
  cofres.push([128, -14, 0], [130, 14, 0], [104, 2, 0]);
  barrera(108, 14, 1); barrera(150, -10, 1); arbol(108, -44); arbol(148, 44); arbol(110, 44); arbol(148, -44);
  // Las vías: dos trenes, andén y caseta.
  { const { b, cofre } = sitio(0, -128); b("bloque", -34, 34, -3, 3, 0, 1, 7); for (const s of [1, -1]) b("bloque", s > 0 ? 34 : -35, s > 0 ? 35 : -34, -3, 3, 0, 0.5, 7); for (const x of [-22, 0, 22]) b("muro", x - 0.4, x + 0.4, -0.4, 0.4, 1, 3.6, 3); b("muro", -28, 28, -2.4, 2.4, 4.6, 0.4, 7); cofre(-12, 0, 1); cofre(12, 0, 5); }
  for (const [i, x] of [-33, -20, -7, 9, 22, 35].entries()) { cont(x, -115, 1, 3 + (i % 3)); if (i % 2) cont(x, -141, 1, 3 + ((i + 1) % 3)); else caja(x, -141); }
  casa(-24, -150, 0, 0); casa(24, -150, 0, 1); cofres.push([0, -141, 0], [-20, -115, 4]);
  // Las bodegas: tres naves con dos puertas y la azotea a mano.
  for (const [i, z] of [-30, 0, 30].entries()) { const { b, esc, cofre } = sitio(-128, z), c = i % 2 ? 6 : 0;
    for (const s of [-10, 9.5]) { b("muro", -16, -3, s, s + 0.5, 0, 6, c); b("muro", 3, 16, s, s + 0.5, 0, 6, c); b("muro", -3, 3, s, s + 0.5, 4, 2, c); }
    for (const x of [-16, 15.5]) b("muro", x, x + 0.5, -9.5, 9.5, 0, 6, c); b("muro", -16, 16, -10, 10, 6, 0.4, 7); esc(16, 0, 1, 0, 6.4); b("caja", -13, -10.6, -7, -4.6, 0, 1.5, 1); b("caja", 9, 11.4, 4, 6.4, 0, 3, 2); cofre(-8, 4); cofre(0, 0, 6.4); }
  // El mercado: filas de puestos con toldo y casas al fondo.
  for (const z of [112, 126, 140]) for (const x of [-146, -132, -118]) { const { b } = sitio(x, z); b("bloque", -3, 3, -0.8, 0.8, 0, 1.15, 1); for (const s of [-3, 2.7]) b("muro", s, s + 0.3, -0.8, -0.5, 1.15, 2, 6); b("bloque", -3.2, 3.2, -1.2, 0.8, 3.15, 0.3, 3 + ((z / 14 + x / 14) % 3 + 3) % 3); }
  casa(-140, 146, 2, 4); casa(-122, 148, 2, 5); cofres.push([-139, 119, 0], [-118, 133, 0], [-132, 105, 0]);
  // La refinería: torres de tanques y una obra.
  obra(134, -132);
  for (const [x, z, h] of [[112, -114, 9], [112, -144, 12]] as const) { const { b, esc, cofre } = sitio(x, z); b("piedra", -4, 4, -4, 4, 0, h, 3); b("muro", -4.5, 4.5, -4.5, 4.5, h, 0.4, 7); esc(4, 0, 1, 0, h + 0.4); cofre(-1, 1, h + 0.4); }
  cont(132, -108, 1, 4); cont(148, -116, 0, 5); caja(124, -126); cofres.push([124, -108, 0]);
  // La colina: terrazas, dos cabañas y bosque.
  loma(-130, -130, 20, 7); casa(-108, -108, 1, 5); casa(-146, -114, 3, 2);
  for (const [x, z] of [[-150, -150], [-108, -150], [-148, -132], [-108, -134], [-132, -108]] as const) arbol(x, z);
  cofres.push([-130, -130, 3.5], [-104, -144, 0]);
  orilla(k);
}

/** Un barrio: plaza con fuente, tres casas, una tienda, puestos y un campanario al que se sube. */
function barrio(k: Kit, pon: (a: Adorno) => void, n: string, X: number, Z: number, color: number, i: number) {
  const { sitio, casa, arbol, caja } = k, marcas = ["oxxo", "coppel", "elektra"] as const;
  casa(X - 15, Z - 14, 0, color); casa(X + 15, Z - 14, 0, 10 + ((i + 2) % 6)); casa(X - 17, Z + 8, 1, 10 + ((i + 4) % 6));
  { const { b, esc, cofre } = sitio(X + 13, Z + 10); pon({ que: "tienda", x: X + 13, z: Z + 10, g: 3, marca: marcas[i % 3]! });
    b("muro", 4, 4.5, -6, 6, 0, 4, 18); b("muro", -4, 4, -6, -5.5, 0, 4, 18); b("muro", -4, 4, 5.5, 6, 0, 4, 18); b("muro", -4.5, 4.5, -6, 6, 4, 0.4, 7); esc(4.5, 0, 1, 0, 4.4); cofre(2, -2); cofre(0, 0, 4.4); }
  { const { b, esc, cofre } = sitio(X, Z); const h = 6 + (i % 3) * 2; for (const a of [-2.2, 1.6]) for (const c of [-2.2, 1.6]) b("piedra", a, a + 0.6, c, c + 0.6, 0, h, 16); b("piedra", -2.8, 2.8, -2.8, 2.8, h, 0.4, 17); for (const s of [-2.8, 2.4]) b("piedra", -2.8, 2.8, s, s + 0.4, h + 0.4, 0.8, color); esc(2.8, 0, 1, 0, h + 0.4); cofre(0, 0, h + 0.4); cofre(0, 0); }
  { const t = [...n].length * 0.75, z = Z - 24; sitio(X, z).b("oculta", -t, t, -0.4, 0.4, 0, 1.9, 10); pon({ que: "letras", x: X, z, g: 0, texto: n }); }
  for (const [j, x] of [-8, 0, 8].entries()) { sitio(X + x, Z + 20).b("oculta", -1.7, 1.7, -0.6, 0.6, 0, 1.15, 10 + j); pon({ que: "puesto", x: X + x, z: Z + 20, g: 2, color: 10 + j }); }
  for (const [x, z] of [[-24, -24], [24, -24], [-24, 22], [24, 22], [-9, 8]] as const) arbol(X + x, Z + z, 0, i % 3 === 0 ? 14 : i % 3 === 1 ? 11 : 8);
  caja(X - 8, Z - 6); caja(X + 23, Z - 4);
}
export const BARRIOS: readonly Lugar[] = [{ n: "OAXACA", x: 0, z: -128 }, { n: "VERACRUZ", x: 128, z: 0 }, { n: "TIJUANA", x: -128, z: 0 }, { n: "MÉRIDA", x: 0, z: 128 }, { n: "ZACATECAS", x: 128, z: 128 }, { n: "MORELIA", x: -128, z: -128 }, { n: "TOLUCA", x: 128, z: -128 }, { n: "TLAQUEPAQUE", x: -128, z: 128 }];
export const LUGARES_BARRIOS: readonly Lugar[] = BARRIOS.map(l => ({ ...l, n: l.n[0] + l.n.slice(1).toLowerCase() }));
export function zonasMexico(k: Kit, pon: (a: Adorno) => void) {
  BARRIOS.forEach((l, i) => barrio(k, pon, l.n, l.x, l.z, 10 + (i % 6), i));
  orilla(k);
}
