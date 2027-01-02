// Los trofeos de la sala, hechos de piezas propias: uno por récord, la copa de torneo y la estrella de gala.
// Cada uno se arma con el pie en y = 0 y mide alrededor de 1.5 de alto.
import type { T3 } from "../mesa/escena";
import type { Taller } from "../tienda3d/local";

type Metal = (c?: string) => T3;
type Arma = (T: T3, t: Taller, g: T3, metal: Metal) => void;
const PLATA = "#d5dcec", BRONCE = "#d9813f";

const contorno = (T: T3, puntos: [number, number][]) => { const s = new T.Shape(); puntos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
/** Figura plana con grueso y canto suave, centrada en z. */
const gruesa = (T: T3, s: T3, d: number, r = .03) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -d / 2); return g; };
const estrella = (T: T3, R: number, r = R * .46) => contorno(T, Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k] as [number, number]; }));
/** Base común: dos placas redondas con studs y un cuello. */
const base = (t: Taller, g: T3, metal: Metal, c: string) => { g.add(t.malla(t.disco(.52, .14, .03), t.plastico("#20264c"), 0, 0, 0), t.malla(t.disco(.38, .12, .03), t.plastico(c), 0, .14, 0), t.studs(t.aro(.44, .1, 10), metal())); };

export const TROFEOS: Record<string, Arma> = {
  // Tornado: anillos que se abren hacia arriba, descentrados.
  "rey-del-caos": (T, t, g, metal) => {
    base(t, g, metal, "#7a3cff");
    for (let i = 0; i < 7; i++) { const r = .1 + i * .068, m = t.malla(new T.TorusGeometry(r, .062 + i * .004, 10, 34), i % 2 ? t.plastico("#9a63ff") : metal(), Math.sin(i * 1.5) * .07, .36 + i * .165, Math.cos(i * 1.5) * .05); m.rotation.set(Math.PI / 2 + Math.sin(i) * .14, Math.cos(i * 1.3) * .14, 0); g.add(m); }
  },
  // Mancuerna parada.
  incansable: (T, t, g, metal) => {
    base(t, g, metal, "#e8242f"); const p = new T.Group(); p.position.y = .92; p.rotation.z = -.42; p.add(t.malla(new T.CylinderGeometry(.075, .075, 1.3, 18), metal(PLATA)));
    for (const l of [-1, 1]) for (const [y, r, h, c] of [[.34, .34, .16, "#e8242f"], [.5, .27, .13, "#ffb51f"]] as const) p.add(t.malla(new T.CylinderGeometry(r, r, h, 6), c === "#ffb51f" ? metal() : t.plastico(c), 0, l * y, 0)); g.add(p);
  },
  sobreviviente: (T, t, g, metal) => {
    base(t, g, metal, "#1f7be0"); const forma = (k: number) => { const s = new T.Shape(); s.moveTo(0, .62 * k); s.quadraticCurveTo(.28 * k, .5 * k, .52 * k, .5 * k); s.quadraticCurveTo(.56 * k, -.28 * k, 0, -.64 * k); s.quadraticCurveTo(-.56 * k, -.28 * k, -.52 * k, .5 * k); s.quadraticCurveTo(-.28 * k, .5 * k, 0, .62 * k); return s; };
    const e = t.malla(gruesa(T, estrella(T, .24), .08), metal(), 0, .96, .13); g.add(t.malla(gruesa(T, forma(1), .14), metal(), 0, .94, 0), t.malla(gruesa(T, forma(.8), .2), t.plastico("#1f7be0"), 0, .94, 0), e);
  },
  // Nube con su rayo y sus gotas.
  desafortunado: (T, t, g, metal) => {
    base(t, g, metal, "#4d5a80"); const nube = t.plastico("#dfe6f5"), bola = new T.SphereGeometry(1, 22, 16);
    for (const [x, y, r] of [[-.34, 1.12, .24], [0, 1.24, .33], [.34, 1.13, .25], [.02, 1.06, .26]] as const) { const m = t.malla(bola, nube, x, y, 0); m.scale.set(r, r, r * .85); g.add(m); }
    g.add(t.malla(gruesa(T, contorno(T, [[.1, .42], [-.15, .02], [0, .02], [-.09, -.36], [.18, .1], [.03, .1], [.17, .42]]), .1), metal(), 0, .62, 0));
    const gota = new T.ConeGeometry(.06, .2, 12); for (const [x, y] of [[-.34, .74], [.36, .7], [-.24, .48], [.28, .44]] as const) g.add(t.malla(gota, t.plastico("#37a8ff"), x, y, 0));
  },
  traicionero: (T, t, g, metal) => {
    base(t, g, metal, "#12813b"); const p = new T.Group(); p.position.y = .26; p.rotation.z = .2;
    p.add(t.malla(gruesa(T, contorno(T, [[0, 0], [.14, .26], [.14, .78], [-.14, .78], [-.14, .26]]), .05, .035), metal(PLATA)), t.malla(t.bloque(.58, .12, .18, .04), metal(), 0, .84, 0), t.malla(new T.CylinderGeometry(.075, .075, .34, 16), t.plastico("#12813b"), 0, 1.06, 0), t.malla(new T.SphereGeometry(.115, 18, 14), metal(), 0, 1.29, 0)); g.add(p);
  },
  // Abanico de tres naipes.
  bromista: (T, t, g, metal) => {
    base(t, g, metal, "#ff8a1f"); const carta = t.bloque(.54, .82, .05, .03), rombo = gruesa(T, contorno(T, [[0, .2], [.14, 0], [0, -.2], [-.14, 0]]), .05, .012);
    [["#e8242f", .42], ["#1f7be0", 0], ["#ffb51f", -.42]].forEach(([c, a], i) => { const p = new T.Group(); p.position.set(0, .36, (i - 1) * .075); p.rotation.z = a as number; p.add(t.malla(carta, t.plastico("#ffffff"), 0, .56, 0), t.malla(rombo, t.plastico(c as string), 0, .6, .035)); g.add(p); });
  },
  noctambulo: (T, t, g, metal) => {
    base(t, g, metal, "#2b3aa8"); const s = new T.Shape(); s.absarc(0, 0, .54, Math.PI * .32, Math.PI * 1.68, false); s.absarc(.26, 0, .44, Math.PI * 1.55, Math.PI * .45, true); s.closePath();
    g.add(t.malla(gruesa(T, s, .16, .05), metal("#ffd76a"), -.04, .92, 0), t.malla(gruesa(T, estrella(T, .17), .07), metal(PLATA), .3, 1.02, 0), t.malla(gruesa(T, estrella(T, .1), .06), metal(PLATA), .46, .68, 0));
  },
  // Vaso con espuma y popote.
  fiestero: (T, t, g, metal) => {
    base(t, g, metal, "#e0457b"); const V = T.Vector2; g.add(t.malla(new T.LatheGeometry([new V(0, 0), new V(.28, 0), new V(.38, .8), new V(.34, .8), new V(.25, .06), new V(0, .06)], 36), t.plastico("#ffb02e", { roughness: .12 }), 0, .28, 0), t.malla(new T.TorusGeometry(.35, .05, 10, 34).rotateX(Math.PI / 2), metal(), 0, 1.08, 0));
    const bola = new T.SphereGeometry(.15, 16, 12); for (let i = 0; i < 6; i++) g.add(t.malla(bola, t.plastico("#fffaf0"), Math.cos(i * 1.05) * .19, 1.09, Math.sin(i * 1.05) * .19)); const p = t.malla(new T.CylinderGeometry(.045, .045, .72, 12), t.plastico("#e8242f"), .16, 1.34, 0); p.rotation.z = -.28; g.add(p);
  },
  copa: (T, t, g, metal) => {
    const V = T.Vector2, oro = metal(); base(t, g, metal, "#1f5fd6");
    g.add(t.malla(new T.LatheGeometry([new V(0, 0), new V(.24, 0), new V(.1, .14), new V(.085, .28), new V(.17, .33), new V(.34, .5), new V(.45, .78), new V(.49, 1.14), new V(.44, 1.14), new V(.38, .78), new V(0, .5)], 44), oro, 0, .26, 0), t.malla(new T.TorusGeometry(.47, .035, 10, 44).rotateX(Math.PI / 2), oro, 0, 1.4, 0));
    for (const l of [-1, 1]) { const a = t.malla(new T.TorusGeometry(.24, .05, 12, 26, Math.PI * 1.12), oro, l * .46, 1.06, 0); a.rotation.z = l > 0 ? -Math.PI * .56 : Math.PI * .44; g.add(a); }
    g.add(t.malla(gruesa(T, estrella(T, .2), .06), t.plastico("#e8242f"), 0, 1.06, .46));
  },
  estrella: (T, t, g, metal) => { base(t, g, metal, "#e8242f"); g.add(t.malla(new T.CylinderGeometry(.07, .12, .24, 16), metal(BRONCE), 0, .36, 0), t.malla(gruesa(T, estrella(T, .56), .16, .05), metal(), 0, .96, 0)); },
};
