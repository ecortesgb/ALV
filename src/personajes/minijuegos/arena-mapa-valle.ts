// Mapa «El valle» de la Arena (400 × 400): campo con lomas, bosque, río con puentes, pueblo, granja, torre de vigía, pagoda,
// cabañas con fogata, fuerte en ruinas y tres edificios en el centro. Puro, igual que arena-mapa.ts.
// Aquí va lo que estorba, cubre o esconde; cómo se ve está en tools/personajes/minijuegos/arena-valle.js.
import { LAGO, zonasValle } from "./arena-zonas-valle";
import { callesDe, masCercana } from "./arena-calles";
import type { Caja, Escondite, Kit, Lugar } from "./arena-mapa";

export const MEDIO_VALLE = 350;
export const LUGARES_VALLE: readonly Lugar[] = [{ n: "La Plaza", x: 0, z: 0 }, { n: "El Pueblo", x: 8, z: 82 }, { n: "La Granja", x: 90, z: 72 }, { n: "Torre de Vigía", x: -102, z: 36 }, { n: "La Pagoda", x: 92, z: -86 }, { n: "La Fogata", x: -104, z: -80 }, { n: "El Fuerte", x: -100, z: 100 }, { n: "El Bosque", x: 100, z: 2 }, { n: "Los Puentes", x: -62, z: 0 }, { n: "El Mirador", x: 0, z: -172 }, { n: "Las Lomas", x: 0, z: 172 }];
export const SALIDAS_VALLE: readonly [number, number][] = [[262, 262], [-262, 262], [262, -262], [-262, -262], [262, 130], [-262, 130], [262, -130], [-262, -130], [130, 262], [-130, 262], [90, -262], [-130, -262], [320, 40], [-320, -40], [40, 320], [-40, -320], [45, 108], [-32, 110], [112, 108], [122, 36], [122, -30], [50, -110], [-12, -112], [-112, -112], [-122, -30], [-122, 72], [-40, 46], [46, -50], [165, 60], [-165, -60], [84, 170], [-60, -168], [168, -120], [-168, 120]];
/** Carretera de dos carriles que da la vuelta: un cuadro de orillas redondas. Se deja libre para los vehículos. */
export const VIA = { medio: 140, curva: 40, ancho: 10 };
export const distVia = (x: number, z: number) => { const k = VIA.medio - VIA.curva, a = Math.abs(x) - k, b = Math.abs(z) - k; return Math.abs(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - VIA.curva); };
export const RIO = { ancho: 9 };
export const rioX = (z: number) => -62 + 11 * Math.sin(z / 38);
export const PUENTES_Z = [-290, -140, -70, 0, 75, 140, 290] as const;
/** Caminos de tierra. Los que cruzan el río pasan por un puente. */
export const CAMINOS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0], [8, 40], [8, 82], [50, 90], [90, 72], [135, 72]], [[8, 82], [-20, 75], [-85, 75], [-100, 96], [-132, 96]],
  [[0, 0], [-40, 0], [-84, 0], [-102, 36], [-104, 78]], [[-104, 36], [-135, 36]],
  [[0, 0], [20, -40], [-10, -70], [-84, -70], [-104, -80], [-135, -90]], [[20, -40], [60, -70], [92, -70], [92, -86]], [[0, 0], [45, 4], [100, 2], [135, 0]],
  [[-10, -70], [0, -120], [0, -164]], [[8, 82], [0, 135], [0, 164]], [[92, -86], [135, -100]],
];
export interface AdornoValle { que: "farol" | "fogata" | "pozo" | "carreta" | "paca" | "trigo" | "banca" | "silo" | "letrero" | "fuente" | "cultivo" | "pasto" | "arbusto"; x: number; z: number; g: number; y?: number; w?: number; d?: number; texto?: string }
type Arma = Pick<Kit, "sitio" | "arbol" | "caja" | "cofres"> & { cajas: readonly Caja[] };

/** Colores de las cajas del valle (su lugar en COLORES de arena-mundo.js). */
export const C = { tronco: 20, troncoOscuro: 21, piedra: 22, turquesa: 23, azul: 24, tablon: 25, amarillo: 26, rojo: 27, crema: 28, celeste: 29, menta: 30, laca: 31, teja: 32, claro: 33, gris: 34, terracota: 35, pasto: 36, ruina: 37, heno: 38 } as const;
const azar = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Lo que mide cada piso de las torres, con su losa. */
export const PISO = 4;
/** Escaleras interiores de las torres: pie del primer tramo de cada piso, para saber por dónde se sube. */
export let TRAMOS: { x: number; z: number; y: number }[] = [];

/** Las piezas del valle, para armarlo y para sus zonas nuevas. */
export function piezasValle({ sitio, arbol, caja, cofres, cajas }: Arma) {
  const adornos: AdornoValle[] = [], escondites: Escondite[] = []; TRAMOS = [];
  const pon = (que: AdornoValle["que"], x: number, z: number, g = 0, o: Partial<AdornoValle> = {}) => { adornos.push({ que, x, z, g, ...o }); };
  const libre = (x: number, z: number, r: number) => !cajas.some(c => c.tipo !== "loma" && Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r);

  /** Torre con escalera por dentro (un tramo por piso, alternando de lado), ventanas y azotea. 13 × 13. */
  function torre(X: number, Z: number, pisos: number, o: { muro: number; piso?: number; alero?: number; techo?: number; baranda?: boolean; y?: number; escalera?: boolean; cofre?: number }) {
    const { b, esc, cofre } = sitio(X, Z), y0 = o.y ?? 0, piso = o.piso ?? C.tablon, alto = y0 + pisos * PISO;
    for (let n = 0; n < pisos; n++) {
      const y = y0 + n * PISO, s = n % 2 ? 1 : -1, x = (a: number, c: number): [number, number] => (s < 0 ? [a, c] : [-c, -a]);
      TRAMOS.push({ x: X + s * 4.2, z: Z, y });
      for (let i = 0; i < 8; i++) b("bloque", ...x(-5.1, -3.3), 2.75 - i * 0.9, 3.65 - i * 0.9, y, 0.5 * (i + 1), piso);
      b("bloque", ...x(-3.3, 6), -6, 6, y + 3.6, 0.4, piso); b("bloque", ...x(-6, -3.3), -6, -3.55, y + 3.6, 0.4, piso); b("bloque", ...x(-6, -3.3), 3.65, 6, y + 3.6, 0.4, piso);
      // Fachada: antepecho, postes y dintel. En la planta baja hay puertas al norte y al sur.
      for (const l of [-6.5, 6]) {
        if (n) b("muro", -6.5, 6.5, l, l + 0.5, y, 1.3, o.muro); else for (const t of [-1, 1]) b("muro", ...((t < 0 ? [-6.5, -1.5] : [1.5, 6.5]) as [number, number]), l, l + 0.5, y, 1.3, o.muro);
        b("muro", l, l + 0.5, -6, 6, y, 1.3, o.muro);
        if (!o.baranda) { b("muro", -6.5, 6.5, l, l + 0.5, y + 3.3, 0.7, o.muro); b("muro", l, l + 0.5, -6, 6, y + 3.3, 0.7, o.muro); b("muro", l, l + 0.5, -0.4, 0.4, y + 1.3, 2, o.muro); b("muro", n ? -0.4 : -3, n ? 0.4 : -2.2, l, l + 0.5, y + 1.3, 2, o.muro); }
      }
      if (o.baranda) for (const px of [-6.5, 6]) for (const pz of [-6.5, 6]) b("muro", px, px + 0.5, pz, pz + 0.5, y + 1.3, 2.3, o.muro);
      else for (const s of [-1, 1]) for (const l of [-6.5, 6]) { const t = (a: number, c: number): [number, number] => (s < 0 ? [-c, -a] : [a, c]); b("muro", ...t(4.4, 6.5), l, l + 0.5, y + 1.3, 2, o.muro); b("muro", l, l + 0.5, ...t(4.4, 6), y + 1.3, 2, o.muro); } // machones en las esquinas
      if (o.alero !== undefined) for (const l of [-7.8, 6.5]) { b("bloque", -7.8, 7.8, l, l + 1.3, y + 3.6, 0.4, o.alero); b("bloque", l, l + 1.3, -6.5, 6.5, y + 3.6, 0.4, o.alero); }
      if (n || y0) cofre(o.cofre ?? 2.6, n % 2 ? 2 : -2, y); else cofre(2.6, 0, y);
    }
    // Azotea: pretil, abierto donde llega la escalera de mano.
    for (const l of [-6.5, 6]) b("muro", -6.5, 6.5, l, l + 0.5, alto, 0.9, o.muro);
    b("muro", -6.5, -6, -6, 6, alto, 0.9, o.muro); b("muro", 6, 6.5, -6, -1.1, alto, 0.9, o.muro); b("muro", 6, 6.5, 1.1, 6, alto, 0.9, o.muro);
    if (o.escalera) esc(6.5, 0, 1, 0, alto);
    cofre(1, 4.4, alto);
    if (o.techo !== undefined) { for (const px of [-6, 5.4]) for (const pz of [-6, 5.4]) b("muro", px, px + 0.6, pz, pz + 0.6, alto + 0.9, 2.5, o.muro); [8, 6.2, 4.4, 2.6, 0.9].forEach((k, i) => b("bloque", -k, k, -k, k, alto + 3.4 + i * 0.55, 0.55, o.techo!)); }
  }
  /** Casa de 10 × 8 con puerta, ventanas y techo de dos aguas en escalones (se camina). La puerta ve a +z girada `g`. */
  function casa(X: number, Z: number, g: number, c: number, techo: number) {
    const { b, cofre } = sitio(X, Z, g);
    b("muro", -5, -1.1, 3.5, 4, 0, 3.6, c); b("muro", 1.1, 5, 3.5, 4, 0, 3.6, c); b("muro", -1.1, 1.1, 3.5, 4, 3, 0.6, c);
    b("muro", -5, -1.5, -4, -3.5, 0, 3.6, c); b("muro", 1.5, 5, -4, -3.5, 0, 3.6, c); b("muro", -1.5, 1.5, -4, -3.5, 0, 1.3, c); b("muro", -1.5, 1.5, -4, -3.5, 3, 0.6, c);
    for (const x of [-5, 4.5]) { b("muro", x, x + 0.5, -3.5, -1.2, 0, 3.6, c); b("muro", x, x + 0.5, 1.2, 3.5, 0, 3.6, c); b("muro", x, x + 0.5, -1.2, 1.2, 0, 1.3, c); b("muro", x, x + 0.5, -1.2, 1.2, 3, 0.6, c); }
    for (let i = 0; i < 5; i++) b("bloque", -5.6, 5.6, -(4.8 - i), 4.8 - i, 3.6 + i * 0.5, 0.5, techo);
    b("caja", -4.3, -2.7, -3.3, -1.7, 0, 1.2, 1); cofre(3, -2);
  }
  /** Terrazas que suben 0.5 cada una: se caminan. */
  const loma = (x: number, z: number, r: number, n: number, paso = 2.4) => { const { b } = sitio(x, z); for (let i = 0; i < n; i++) { const k = r - i * paso; b("loma", -k, k, -k * 0.82, k * 0.82, i * 0.5, 0.5, C.pasto); } };
  const roca = (x: number, z: number, w: number, h: number) => { const { b } = sitio(x, z); b("roca", -w / 2, w / 2, -w / 2, w / 2, 0, h, C.piedra); b("roca", -w * 0.3, w * 0.45, -w * 0.4, w * 0.25, h, h * 0.5, C.piedra); };
  const barda = (x0: number, x1: number, z0: number, z1: number, h = 1.3, color: number = C.piedra) => sitio(0, 0).b("bloque", x0, x1, z0, z1, 0, h, color);
  const carreta = (x: number, z: number, g: number) => { sitio(x, z, g).b("oculta", -1.6, 1.6, -0.9, 0.9, 0, 1.7, C.tablon); pon("carreta", x, z, g); };
  const paca = (x: number, z: number, g = 0) => { sitio(x, z, g).b("oculta", -1.1, 1.1, -0.8, 0.8, 0, 1.4, C.heno); pon("paca", x, z, g); };
  const farol = (x: number, z: number) => { sitio(x, z).b("oculta", -0.15, 0.15, -0.15, 0.15, 0, 3.4, C.troncoOscuro); pon("farol", x, z); };
  const banca = (x: number, z: number, g: number) => { sitio(x, z, g).b("oculta", -1.2, 1.2, -0.35, 0.35, 0, 0.55, C.tablon); pon("banca", x, z, g); };
  const esconde = (que: Escondite["que"], x: number, z: number, radio: number, alto = 2.2) => { escondites.push({ x, z, radio, alto, que }); };

  return { sitio, arbol, caja, cofres, cajas, C, adornos, escondites, pon, libre, torre, casa, loma, roca, barda, carreta, paca, farol, banca, esconde };
}

export function mapaValle(arma: Arma): { adornos: AdornoValle[]; escondites: Escondite[] } {
  const p = piezasValle(arma), { sitio, arbol, caja, cofres, cajas, adornos, escondites, pon, libre, torre, casa, loma, roca, barda, carreta, paca, farol, banca, esconde } = p;
  zonasValle(p);
  // ---------- Los puentes ----------
  for (const z of PUENTES_Z) { const x = rioX(z), m = Math.abs(z) >= 140 ? VIA.ancho / 2 : 2.8, { b } = sitio(x, z); b("bloque", -8, 8, -m, m, 0, 0.4, C.tablon); for (const l of [-m - 0.4, m]) b("bloque", -8, 8, l, l + 0.4, 0, 1.4, C.troncoOscuro); }

  // ---------- La Plaza: tres edificios y una fuente ----------
  torre(-22, 14, 10, { muro: C.celeste, piso: C.claro, escalera: true });
  torre(24, 10, 8, { muro: C.terracota, piso: C.gris });
  torre(2, -28, 7, { muro: C.gris, piso: C.tablon, escalera: true });
  { const { b, cofre } = sitio(0, 0); b("bloque", -3.6, 3.6, -3.6, -3, 0, 0.8, C.piedra); b("bloque", -3.6, 3.6, 3, 3.6, 0, 0.8, C.piedra); for (const l of [-3.6, 3]) b("bloque", l, l + 0.6, -3, 3, 0, 0.8, C.piedra); b("bloque", -0.8, 0.8, -0.8, 0.8, 0, 2.4, C.piedra); pon("fuente", 0, 0); cofre(0, -6); cofre(0, 6); }
  for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]] as const) farol(x, z);
  banca(-7, 0, 1); banca(7, 0, 1); barda(-14, -8, -14, -13); barda(10, 16, -10, -9); barda(-8, -2, 22, 23);

  // ---------- El Pueblo ----------
  const casas: [number, number, number, number, number][] = [[-14, 68, 0, C.amarillo, C.turquesa], [30, 68, 0, C.celeste, C.azul], [-26, 90, 1, C.crema, C.azul], [44, 88, 3, C.rojo, C.turquesa], [-10, 102, 2, C.menta, C.turquesa], [26, 104, 2, C.amarillo, C.azul], [-36, 66, 1, C.celeste, C.turquesa], [52, 68, 3, C.crema, C.azul], [8, 118, 2, C.rojo, C.azul]];
  for (const [x, z, g, c, t] of casas) casa(x, z, g, c, t);
  { const { b } = sitio(16, 84); b("oculta", -1.3, 1.3, -1.3, 1.3, 0, 1.1, C.piedra); pon("pozo", 16, 84); }
  for (const [x, z] of [[2, 66], [14, 66], [2, 96], [14, 96], [-18, 78], [36, 78], [-4, 110], [20, 110]] as const) farol(x, z);
  banca(0, 76, 1); carreta(22, 76, 0); carreta(-8, 88, 1); paca(34, 96); barda(-22, -16, 82, 83); barda(30, 36, 92, 93);

  // ---------- La Granja ----------
  { const { b, cofre } = sitio(100, 96), c = C.rojo; b("muro", -8, 8, 5.5, 6, 0, 4.6, c); b("muro", -8, -3, -6, -5.5, 0, 4.6, c); b("muro", 3, 8, -6, -5.5, 0, 4.6, c); b("muro", -3, 3, -6, -5.5, 3.6, 1, c); for (const x of [-8, 7.5]) { b("muro", x, x + 0.5, -5.5, -1.5, 0, 4.6, c); b("muro", x, x + 0.5, 1.5, 5.5, 0, 4.6, c); b("muro", x, x + 0.5, -1.5, 1.5, 3.2, 1.4, c); } for (let i = 0; i < 6; i++) b("bloque", -8.6, 8.6, -(6.8 - i * 1.1), 6.8 - i * 1.1, 4.6 + i * 0.5, 0.5, C.teja); b("caja", 4, 6, 2.5, 4.5, 0, 1.5, 1); b("caja", -6, -4, 2.5, 4.5, 0, 3, 2); cofre(0, 2); cofre(5, -2); }
  { sitio(118, 82).b("oculta", -2.6, 2.6, -2.6, 2.6, 0, 11, C.claro); pon("silo", 118, 82); }
  for (const [x, z] of [[70, 58], [88, 58], [106, 58]] as const) { pon("trigo", x, z, 0, { w: 14, d: 14 }); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) esconde("trigo", x + i * 4.6, z + k * 4.6, 3.1); }
  pon("cultivo", 74, 94, 0, { w: 18, d: 14 });
  barda(60, 79, 48.6, 49.2, 1.2, C.tronco); barda(85, 122, 48.6, 49.2, 1.2, C.tronco); barda(60, 60.6, 49.2, 68, 1.2, C.tronco); barda(122, 122.6, 49.2, 68, 1.2, C.tronco);
  carreta(72, 80, 0); carreta(112, 68, 1); paca(84, 86); paca(86.6, 86); paca(84, 88, 1); paca(116, 98); paca(62, 100, 1); cofres.push([72, 82, 0], [96, 78, 0], [106, 50.5, 0]);

  // ---------- Torre de vigía ----------
  torre(-104, 52, 4, { muro: C.troncoOscuro, piso: C.tablon, baranda: true, techo: C.turquesa, escalera: true });
  casa(-92, 24, 1, C.tronco, C.azul); farol(-96, 44); carreta(-100, 14, 1); barda(-118, -112, 30, 31); roca(-90, 56, 4, 1.8); cofres.push([-118, 44, 0]);

  // ---------- La Pagoda en su loma ----------
  loma(94, -100, 30, 8, 2.6);
  torre(94, -100, 4, { muro: C.laca, piso: C.tablon, alero: C.teja, techo: C.teja, y: 4, baranda: false });
  for (const [x, z] of [[84, -70], [100, -70], [74, -80], [116, -80]] as const) farol(x, z);
  banca(80, -68, 0); roca(129, -110, 4, 2.2); roca(58, -114, 3.4, 1.8); cofres.push([122, -70, 0], [56, -90, 0]);

  // ---------- La Fogata: cabañas de troncos ----------
  casa(-104, -96, 0, C.tronco, C.turquesa); casa(-88, -84, 3, C.troncoOscuro, C.azul); casa(-120, -82, 1, C.tronco, C.azul); casa(-118, -62, 2, C.troncoOscuro, C.turquesa); casa(-88, -58, 2, C.tronco, C.turquesa);
  { sitio(-104, -76).b("oculta", -1, 1, -1, 1, 0, 0.45, C.piedra); pon("fogata", -104, -76); }
  banca(-104, -72, 0); banca(-104, -80, 0); banca(-108, -76, 1); banca(-100, -76, 1); farol(-97, -70); farol(-111, -70); paca(-94, -100); carreta(-100, -54, 0); cofres.push([-104, -66, 0], [-126, -100, 0]);

  // ---------- El Fuerte en ruinas ----------
  { const X = -100, Z = 100, { b, esc, cofre } = sitio(X, Z), c = C.ruina;
    const lienzo = (i: number) => [4.8, 3.6, 1.3, 4.2, 2.2, 5, 1.3, 3][i % 8]!;
    for (let i = 0; i < 8; i++) { const a = -16 + i * 4; if (i !== 3 && i !== 4) { b("muro", a, a + 4, -17, -16, 0, lienzo(i), c); b("muro", a, a + 4, 16, 17, 0, lienzo(i + 3), c); b("muro", -17, -16, a, a + 4, 0, lienzo(i + 5), c); b("muro", 16, 17, a, a + 4, 0, lienzo(i + 1), c); } }
    for (const [i, [tx, tz]] of ([[-19, -19], [19, -19], [-19, 19], [19, 19]] as const).entries()) { b("muro", tx - 3, tx + 3, tz - 3, tz + 3, 0, 6, c); for (const l of [-3, 2.4]) b("muro", tx - 3, tx + 3, tz + l, tz + l + 0.6, 6, 0.9, c); if (i < 2) { b("muro", tx - 3, tx - 2.4, tz - 2.4, tz + 2.4, 6, 0.9, c); b("muro", tx + 2.4, tx + 3, tz - 2.4, tz + 2.4, 6, 0.9, c); } esc(tx > 0 ? tx - 3 : tx + 3, tz, tx > 0 ? -1 : 1, 0, 6); cofre(tx, tz, 6); }
    b("bloque", -5, -1, -2, -1, 0, 2.2, c); b("bloque", 2, 3, 1, 6, 0, 1.4, c); b("caja", 5, 7.4, -7, -4.6, 0, 1.5, 1); b("caja", -9, -6.6, 6, 8.4, 0, 1.5, 2); cofre(0, 2); cofre(-10, -8);
  }
  roca(-126, 114, 4, 2); roca(-92, 126, 3, 1.6); farol(-100, 76); cofres.push([-134, 92, 0]);

  // ---------- Lomas, rocas y cabañas fuera de la carretera ----------
  loma(0, -174, 24, 8); loma(-44, 172, 20, 6); loma(58, 176, 17, 4); loma(174, 40, 20, 7); loma(-174, -30, 22, 8); loma(172, -168, 22, 6); loma(-172, 168, 18, 5); loma(46, 40, 8, 2); loma(-34, -100, 16, 5); loma(56, -34, 12, 4); loma(-175, -150, 14, 5); loma(175, 150, 14, 5);
  { const { b, cofre } = sitio(0, -174); for (const x of [-3.4, 2.8]) for (const z of [-3.4, 2.8]) b("muro", x, x + 0.6, z, z + 0.6, 4, 3.2, C.troncoOscuro); [5, 3.4, 1.8].forEach((k, i) => b("bloque", -k, k, -k, k, 7.2 + i * 0.5, 0.5, C.turquesa)); cofre(0, 0, 4); }
  casa(164, -44, 1, C.tronco, C.azul); casa(-166, 62, 3, C.troncoOscuro, C.turquesa); casa(30, 164, 2, C.tronco, C.turquesa); casa(-96, -170, 0, C.tronco, C.azul); casa(98, -166, 0, C.troncoOscuro, C.turquesa);
  cofres.push([174, 40, 3.5], [-174, -30, 4], [-44, 172, 3], [172, -168, 3], [-172, 168, 2.5], [-34, -100, 2.5], [56, -34, 2], [-175, -150, 2.5], [175, 150, 2.5]);
  // Coberturas sueltas en el campo: rocas, bardas y carretas.
  const sueltas: [number, number][] = [[40, -18], [62, 22], [126, 18], [122, -48], [46, -76], [-30, -48], [-42, 30], [-30, 130], [62, 122], [-128, 0], [-124, -46], [-84, -28], [-86, 100], [-28, -124], [36, -128], [120, 112], [-48, -16], [76, -24], [30, 34], [-60, 108], [68, -56], [-120, 16], [160, 0], [-160, 20], [20, 160], [-10, -156], [150, 96], [-152, -100], [96, -150], [-80, 156]];
  // La franja nueva: una cobertura cada 46, sin tapar salidas.
  for (let x = -322; x <= 322; x += 46) for (let z = -322; z <= 322; z += 46) { const px = Math.round(x + (azar(x, z) - 0.5) * 18), pz = Math.round(z + (azar(z, x) - 0.5) * 18); if (Math.max(Math.abs(px), Math.abs(pz)) > 182 && !cajas.some(c => c.tipo === "loma" && Math.abs(px - c.x) < c.w / 2 + 5 && Math.abs(pz - c.z) < c.d / 2 + 5) && Math.hypot(px - LAGO.x, pz - LAGO.z) > LAGO.r + 6 && !SALIDAS_VALLE.some(([sx, sz]) => Math.hypot(px - sx, pz - sz) < 8)) sueltas.push([px, pz]); }
  sueltas.forEach(([x, z], i) => { if (!libre(x, z, 4) || masCercana(callesDe("valle"), x, z).d < 9) return; if (i % 3 === 0) roca(x, z, 3 + azar(i, 1) * 2, 1.6 + azar(i, 2) * 1.2); else if (i % 3 === 1) barda(x - 3, x + 3, z - 0.5, z + 0.5); else carreta(x, z, i % 2); if (i % 2 === 0) cofres.push([x, z + 3.4, 0]); });

  // ---------- Bosque, arbustos y pasto alto ----------
  const claro = (x: number, z: number, r: number) => Math.hypot(x - LAGO.x, z - LAGO.z) > LAGO.r + r && (c => c.d > c.ancho / 2 + r + 1.5)(masCercana(callesDe("valle"), x, z)) && Math.abs(x - rioX(z)) > RIO.ancho / 2 + r + 1 && Math.hypot(x - 37, z - 37) > 11 &&
    !CAMINOS.some(l => l.some(([ax, az], i) => { const s = l[i + 1]; if (!s) return false; const dx = s[0] - ax, dz = s[1] - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k) < 2.5 + r; })) &&
    !SALIDAS_VALLE.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < r + 2.5) && !cofres.some(([cx, cz, cy]) => cy < 4 && Math.hypot(x - cx, z - cz) < r + 2) && libre(x, z, r + 1.2);
  const alturaEn = (x: number, z: number) => cajas.reduce((a, c) => (c.tipo === "loma" && Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2 ? Math.max(a, c.y + c.h) : a), 0);
  /** `n` intentos alrededor de (x, z) en un círculo de radio `r`. */
  const siembra = (semilla: number, x: number, z: number, r: number, n: number, aire: number, f: (x: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) { const a = azar(semilla, i) * Math.PI * 2, l = r * Math.sqrt(azar(i, semilla + 3)), px = Math.round((x + Math.cos(a) * l) * 2) / 2, pz = Math.round((z + Math.sin(a) * l) * 2) / 2; if (Math.abs(px) < MEDIO_VALLE - 4 && Math.abs(pz) < MEDIO_VALLE - 4 && claro(px, pz, aire)) f(px, pz, i); } };
  const planta = (x: number, z: number, i: number) => { const y = alturaEn(x, z); arbol(x, z, y, i % 9 === 0 ? 11 : 8); esconde("copa", x, z, 1.9, y + 3.4); };
  const bosques: [number, number, number, number][] = [[102, 4, 34, 190], [-166, -130, 34, 90], [-168, 110, 28, 60], [166, 96, 32, 80], [164, -100, 34, 80], [-40, -164, 26, 46], [40, -160, 24, 40], [100, 166, 34, 60], [-110, 168, 30, 50], [-170, 16, 24, 40], [-30, 44, 14, 14], [48, -96, 20, 26], [-92, -126, 24, 34], [118, -14, 16, 24], [-118, 130, 16, 16]];
  bosques.forEach(([x, z, r, n], i) => siembra(11 + i, x, z, r, n, 1.4, planta));
  ([[300, 300, 46, 110], [-300, 300, 46, 110], [300, -300, 46, 110], [-300, -300, 46, 110], [180, 180, 26, 46], [-180, 110, 24, 36], [130, 215, 30, 52], [0, 240, 30, 40], [-20, -230, 34, 52], [260, 20, 24, 36], [-265, 40, 32, 56], [200, -120, 22, 30]] as const).forEach(([x, z, r, n], i) => siembra(201 + i, x, z, r, n, 1.4, planta));
  siembra(42, 0, 0, 340, 520, 1.4, planta);
  siembra(41, 0, 0, 196, 360, 1.4, planta);
  siembra(71, 0, 0, 190, 150, 1.6, (x, z) => { if (alturaEn(x, z)) return; pon("arbusto", x, z); esconde("arbusto", x, z, 1.5); });
  const pastos: [number, number][] = [[-36, -30], [40, -40], [62, 4], [-40, 56], [58, 108], [-52, 90], [-84, -44], [-100, -24], [-124, 56], [-80, 122], [44, -118], [-60, -104], [126, -28], [118, 36], [70, 130], [-24, -84], [22, -56], [-130, -116], [150, -20], [-156, 52], [-20, 156], [70, -160], [-150, -46], [154, 130], [88, 28], [34, 22], [-78, 14], [-44, -84]];
  for (let i = 0; i < 40; i++) { const a = azar(i, 71) * Math.PI * 2, r = 185 + azar(i, 72) * 150; pastos.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]); }
  pastos.forEach(([x, z], i) => siembra(101 + i, x, z, 7, 9, 0.5, (px, pz) => { if (alturaEn(px, pz)) return; pon("pasto", px, pz, 0); esconde("pasto", px, pz, 2.4); }));
  caja(18, -8); caja(-12, 28, 3); caja(40, -52);
  return { adornos, escondites };
}
