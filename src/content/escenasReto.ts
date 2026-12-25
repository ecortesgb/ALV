// Los 20 retos de globos, vasos y pelotas, actuados en una mesa (Elías, 24 dic 2026: «en esos solo deben salir los
// personajes realizándolo en una mesa para poner el ejemplo»). Solo números: dónde va cada cosa en el instante `t` (0 a 1)
// de la vuelta. Lo pinta src/juegos/navidad/MesaReto.tsx. El lienzo mide 100 × 56 y la mesa empieza en y = MESA.
export const MESA = 44;
export type Pieza =
  | { k: "vaso"; x: number; y: number; c?: number; g?: number; boca?: boolean }
  | { k: "globo"; x: number; y: number; r: number; g?: number }
  | { k: "pelota" | "lata" | "rollo" | "regalo" | "mono" | "tazon" | "mano"; x: number; y: number; c?: number }
  | { k: "caja"; x: number; y: number; w: number; h: number }
  | { k: "naipe" | "espatula"; x: number; y: number; g?: number }
  | { k: "papel" | "cuerda"; x: number; y: number; x2: number; y2: number }
  | { k: "aire"; x: number; y: number }
  | { k: "zona"; x: number; w: number; t: string }
  | { k: "texto"; x: number; y: number; t: string };

const lim = (n: number) => Math.max(0, Math.min(1, n));
/** Avance 0→1 entre dos instantes, suave en las puntas. */
const de = (t: number, a: number, b: number) => { const x = lim((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a: number, b: number, k: number) => a + (b - a) * k;
/** Brinco de un punto a otro con altura `h`. */
const salto = (x1: number, y1: number, x2: number, y2: number, h: number, k: number) => ({ x: mez(x1, x2, k), y: mez(y1, y2, k) - Math.sin(Math.PI * k) * h });
const H = 7; // alto de un vaso
const vaso = (x: number, y: number, c = 0, g = 0, boca = false): Pieza => ({ k: "vaso", x, y, c, g, boca });
/** Lugares de una pirámide de base `n`, de abajo hacia arriba. */
const piramide = (cx: number, n: number) => { const l: { x: number; y: number }[] = []; for (let f = 0; f < n; f++) for (let i = 0; i < n - f; i++) l.push({ x: cx + (i - (n - f - 1) / 2) * 7, y: MESA - f * H }); return l; };
/** Pila de vasos metidos uno en otro. */
const pila = (x: number, i: number) => ({ x, y: MESA - i * 1.9 });

type Escena = (t: number) => Pieza[];
export const ESCENAS_RETO: Record<string, Escena> = {
  derriba: t => {
    const l: Pieza[] = [], infla = de(t, 0, 0.22);
    for (let i = 0; i < 7; i++) { const k = lim((t - 0.32 - i * 0.075) / 0.22); l.push(vaso(40 + i * 7.4 + k * 9, MESA + k * k * 26, i, k * 2.6)); }
    const suelta = de(t, 0.28, 0.85);
    l.push({ k: "globo", x: mez(17, 62, suelta), y: MESA - 9, r: mez(2.5, 8, infla) * mez(1, 0.4, suelta), g: 1.57 });
    if (t > 0.28 && t < 0.85) for (let i = 0; i < 3; i++) l.push({ k: "aire", x: mez(17, 62, suelta) + 9 + ((t * 40 + i * 4) % 10), y: MESA - 11 + i * 3 });
    return l;
  },
  recoge: t => {
    const l: Pieza[] = [], n = 4, u = Math.min(n - 0.001, t * (n + 0.6)), v = Math.floor(u), k = u - v;
    for (let i = 0; i < n; i++) if (i > v || (i === v && t * (n + 0.6) < n)) if (i !== v) l.push(vaso(20 + i * 8, MESA, i, 0, true));
    for (let i = 0; i < Math.min(n, t * (n + 0.6) >= n ? n : v); i++) l.push(vaso(74, MESA - i * H, i, 0, true));
    if (t * (n + 0.6) < n) {
      const agarra = de(k, 0, 0.25), p = salto(20 + v * 8, MESA, 74, MESA - v * H, 16, de(k, 0.3, 0.85));
      l.push(vaso(p.x, p.y, v, 0, true), { k: "globo", x: p.x, y: p.y - H - 2 - (1 - agarra) * 5, r: mez(2, 4.6, agarra) * (k > 0.9 ? 0.6 : 1) });
    } else l.push({ k: "globo", x: 60, y: MESA - 5, r: 3 });
    return l;
  },
  piramide: t => {
    const lug = piramide(50, 4), l: Pieza[] = [];
    lug.forEach((p, i) => {
      const sube = de(t, 0.04 + i * 0.045, 0.1 + i * 0.045), baja = de(t, 0.64 + (9 - i) * 0.02, 0.72 + (9 - i) * 0.02), a = pila(16, 9 - i), b = pila(84, 9 - i);
      const q = baja > 0 ? salto(p.x, p.y, b.x, b.y, 10, baja) : salto(a.x, a.y, p.x, p.y, 12, sube);
      l.push(vaso(q.x, q.y, i));
    });
    return l;
  },
  infiltrado: t => {
    const l: Pieza[] = [], n = 7, u = Math.min(n - 1, t * n * 1.1), v = Math.floor(u), k = v >= n - 1 ? 0 : de(u - v, 0.1, 0.9);
    // El distinto (dorado) empieza hasta abajo; cada vaso de arriba se pasa abajo hasta que él queda arriba.
    for (let i = 0; i < n; i++) { const pos = (i + v) % n, p = pila(50, pos); if (pos === n - 1 && k > 0) { const ang = Math.PI * k; l.push(vaso(50 + Math.sin(ang) * 22, mez(p.y, MESA, k), i === 0 ? 9 : 0)); } else l.push(vaso(p.x, p.y - k * 1.9, i === 0 ? 9 : 0)); }
    return l;
  },
  gravedad: t => {
    const l: Pieza[] = [], n = 6;
    for (let i = 0; i < n; i++) { const k = de(t, 0.08 + i * 0.13, 0.17 + i * 0.13), p = salto(18 + i * 6.5, MESA, 74, MESA - i * H * 0.75, 6, k); l.push(vaso(p.x, p.y, i)); }
    const r = (t * 5) % 1; l.push({ k: "globo", x: 46 + Math.sin(t * 9) * 12, y: 6 + (2 * r - 1) ** 2 * 13, r: 5.5 });
    if (r > 0.88 || r < 0.12) l.push({ k: "mano", x: 46 + Math.sin(t * 9) * 12, y: 28 });
    return l;
  },
  acuatica: t => {
    const l: Pieza[] = [], n = 6, u = Math.min(n - 1.001, t * n * 1.05), v = Math.floor(u), k = de(u - v, 0.35, 0.95), X = (i: number) => 18 + i * 12.8;
    const p = salto(X(v), MESA - H - 0.5, X(v + 1), MESA - H - 0.5, 7, k); l.push({ k: "pelota", ...p });
    for (let i = 0; i < n; i++) l.push(vaso(X(i), MESA, 5, 0, true));
    if (k > 0 && k < 0.7) for (let i = 0; i < 3; i++) l.push({ k: "aire", x: p.x - 9 + i, y: p.y - 2 + i * 2 });
    return l;
  },
  pong: t => {
    const l: Pieza[] = [], lug = piramide(74, 4), blancos = [9, 5, 1], n = 3, u = Math.min(n - 0.001, t * n), v = Math.floor(u), k = lim((u - v) / 0.7), b = lug[blancos[v]!]!;
    lug.forEach((p, i) => l.push(vaso(p.x, p.y, i === 9 ? 9 : 1, 0, true)));
    if (k < 1) l.push({ k: "pelota", ...salto(12, MESA - 12, b.x, b.y - H, 16, k) }); else l.push({ k: "texto", x: b.x, y: b.y - H - 4, t: "+1" });
    return l;
  },
  boliche: t => {
    const l: Pieza[] = [], n = 3, u = Math.min(n - 0.001, t * n), v = Math.floor(u), k = lim((u - v) / 0.75), meta = [3, 5, 1][v]!;
    for (let i = 0; i < 6; i++) l.push(vaso(52 + i * 7.6, MESA + H + 1, i, 0, true), { k: "texto", x: 52 + i * 7.6, y: MESA + H - 1, t: String(i + 1) });
    const x = mez(8, 52 + meta * 7.6, 1 - (1 - k) ** 1.6); l.push({ k: "pelota", x, y: MESA - 1.6 + (k > 0.9 ? (k - 0.9) * 60 : 0) });
    return l;
  },
  plinko: t => {
    const l: Pieza[] = []; for (let f = 0; f < 3; f++) for (let i = 0; i < 4 - (f % 2); i++) l.push({ k: "lata", x: 32 + i * 12 + (f % 2) * 6, y: 14 + f * 9.5 });
    for (let i = 0; i < 4; i++) l.push(vaso(32 + i * 12, MESA, i, 0, true));
    const n = 3, u = Math.min(n - 0.001, t * n), v = Math.floor(u), k = u - v, c = [[44, 41, 47, 52, 56], [50, 53, 47, 41, 44], [56, 59, 65, 68, 68]][v]!, w = Math.min(3.999, k * 4.6), i = Math.floor(w), p = w - i;
    l.push({ k: "pelota", x: mez(c[i]!, c[i + 1]!, p), y: 4 + (i + p) * 8.6 - Math.sin(Math.PI * p) * 3 });
    return l;
  },
  sacude: t => {
    const m = Math.sin(t * 60) * 2.4, l: Pieza[] = [{ k: "caja", x: 50 + m, y: MESA - 5, w: 20, h: 11 }];
    for (let i = 0; i < 7; i++) { const k = lim((t - 0.08 - i * 0.12) / 0.2); if (k > 0) l.push({ k: "pelota", x: 50 + (i % 2 ? 1 : -1) * k * (16 + i * 3), y: MESA - 15 - Math.sin(Math.PI * Math.min(1, k * 1.05)) * 12 + k * k * 24, c: i }); }
    return l;
  },
  rollo: t => {
    const k = 1 - (1 - lim(t / 0.6)) ** 2, x = mez(12, 72, k), l: Pieza[] = [];
    ["1", "2", "3", "0"].forEach((z, i) => l.push({ k: "zona", x: 34 + i * 15, w: 14, t: z }));
    l.push({ k: "papel", x: 8, y: MESA - 0.6, x2: x, y2: MESA - 0.6 }, { k: "rollo", x, y: MESA - 4.4 }); if (t > 0.68) l.push({ k: "texto", x: 72, y: MESA - 14, t: "¡3!" });
    return l;
  },
  rescata: t => { const x = mez(82, 27, de(t, 0.08, 0.85)); return [{ k: "papel", x: 15, y: MESA - 0.6, x2: x + 5, y2: MESA - 0.6 }, { k: "rollo", x: 14, y: MESA - 4.4 }, vaso(x, MESA - 1, 5, 0, true)]; },
  arbol: t => {
    const l: Pieza[] = [{ k: "caja", x: 50, y: MESA - 17, w: 42, h: 34 }], lug = piramide(50, 4), u = de(t, 0.25, 0.55);
    lug.forEach((p, i) => l.push(vaso(p.x, p.y - 2, i === 9 ? 9 : 1, 0, true)));
    const p = lug[5]!; if (t < 0.6) l.push({ k: "mano", x: mez(80, p.x + 3, de(t, 0, 0.25)), y: p.y - 8 }); if (u > 0) l.push({ k: "regalo", ...salto(p.x, p.y - 5, 82, MESA, 14, u) });
    return l;
  },
  monos: t => {
    const l: Pieza[] = [{ k: "tazon", x: 78, y: MESA }], n = 4, u = Math.min(n - 0.001, t * n), v = Math.floor(u), k = de(u - v, 0.2, 0.8), X = (i: number) => 18 + i * 9;
    for (let i = 0; i < n; i++) if (i > v) l.push({ k: "mono", x: X(i), y: MESA - 2, c: i });
    const p = salto(X(v), MESA - 2, 78, MESA - 7, 13, k); l.push({ k: "mono", ...p, c: v }, { k: "espatula", x: p.x, y: p.y + 1.6, g: -0.35 }); return l;
  },
  misterio: t => {
    const l: Pieza[] = [], n = 3, u = Math.min(n - 0.001, t * n), v = Math.floor(u), k = Math.sin(Math.PI * lim((u - v) * 1.1)), cual = [2, 5, 0][v]!, X = (i: number) => 17 + i * 13;
    l.push({ k: "regalo", x: X(cual), y: MESA }); for (let i = 0; i < 6; i++) l.push(vaso(X(i), MESA - (i === cual ? k * 13 : 0), i)); l.push({ k: "mano", x: X(cual) + 3, y: MESA - 9 - k * 13 }); return l;
  },
  reflejos: t => {
    const toca = t > 0.62, k = de(t, 0.62, 0.7), sube = de(t, 0.72, 0.85), l: Pieza[] = [vaso(50 - sube * 14, MESA - sube * 14, 0)];
    l.push({ k: "mano", x: mez(22, 46, k) - sube * 14, y: MESA - 5 - sube * 14 }, { k: "mano", x: mez(78, 57, de(t, 0.65, 0.75)), y: MESA - 4 });
    l.push({ k: "texto", x: 50, y: 12, t: toca ? "¡VASO!" : t < 0.2 ? "cabeza" : t < 0.42 ? "hombros" : "rodillas" }); return l;
  },
  gato: t => {
    const l: Pieza[] = [], jug: [number, number][] = [[4, 0], [0, 1], [2, 0], [8, 1], [6, 0]], X = (c: number) => 38 + (c % 3) * 12, Y = (c: number) => 22 + Math.floor(c / 3) * 11;
    for (const i of [0, 1]) l.push({ k: "cuerda", x: 44 + i * 12, y: 12, x2: 44 + i * 12, y2: 45 }, { k: "cuerda", x: 32, y: 23.4 + i * 11, x2: 68, y2: 23.4 + i * 11 });
    jug.forEach(([c, q], i) => { const k = de(t, 0.04 + i * 0.15, 0.15 + i * 0.15); if (k > 0) { const p = salto(q ? 86 : 14, MESA, X(c), Y(c), 8, k); l.push(vaso(p.x, p.y, q ? 1 : 0, (1 - k) * 6.28)); } }); if (t > 0.82) l.push({ k: "cuerda", x: X(6), y: Y(6) - 3, x2: X(2), y2: Y(2) - 3 }); return l;
  },
  colores: t => {
    const l: Pieza[] = [], sec = [0, 3, 1, 5, 2], abre = de(t, 0.75, 0.9), v = t < 0.38 ? [3, 0, 1, 2, 5] : t < 0.68 ? [0, 1, 3, 5, 2] : sec, ok = v.filter((c, i) => c === sec[i]).length;
    sec.forEach((c, i) => l.push(vaso(34 + i * 8, 24, c))); if (abre < 1) l.push({ k: "caja", x: 50 + abre * 60, y: 19, w: 44, h: 12 }); v.forEach((c, i) => l.push(vaso(34 + i * 8, MESA, c))); l.push({ k: "texto", x: 84, y: MESA - 3, t: `${ok} de 5` }); return l;
  },
  equipo: t => {
    const l: Pieza[] = [], lug = piramide(66, 3), n = 6, u = Math.min(n - 0.001, t * n * 1.08), v = Math.floor(u), k = de(u - v, 0.2, 0.8), fin = t * 1.08 >= 1;
    for (let i = 0; i < n; i++) if (fin || i < v) l.push(vaso(lug[i]!.x, lug[i]!.y, i)); else if (i > v) l.push(vaso(14 + i * 6.4, MESA, i));
    if (!fin) { const p = salto(14 + v * 6.4, MESA, lug[v]!.x, lug[v]!.y, 9, k); l.push(vaso(p.x, p.y, v)); for (const [dx, dy] of [[-22, -16], [22, -16], [-13, -20], [13, -20]] as const) l.push({ k: "cuerda", x: p.x, y: p.y - 4, x2: p.x + dx, y2: p.y - 4 + dy }); } return l;
  },
  carta: t => {
    const l: Pieza[] = [], n = 5; let quitadas = 0;
    for (let i = 0; i < n - 1; i++) { const k = de(t, 0.15 + i * 0.18, 0.24 + i * 0.18), y = MESA - H * (n - 1 - i) - (n - 2 - i) * 0; if (k < 1) l.push({ k: "naipe", x: 50 + k * 45, y: y + quitadas * 0, g: k * 1.5 }); quitadas += k; }
    // Al sacar una carta (de arriba hacia abajo), los vasos de encima caen dentro del de abajo.
    for (let i = 0; i < n; i++) { let baja = 0; for (let c = 0; c < n - 1; c++) if (n - 2 - c < i) baja += de(t, 0.2 + c * 0.18, 0.27 + c * 0.18) * (H - 1.9); l.push(vaso(50, MESA - i * H + baja, i)); } return l;
  },
};
