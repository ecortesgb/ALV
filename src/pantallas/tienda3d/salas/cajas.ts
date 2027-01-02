// El mueble de Sobres: una repisa por tipo y una caja por diseño. La elegida sale al frente y, al abrirse, enseña sus sobres en fila.
import { SOBRES_ALV } from "../../../content/tienda";
import { LETRA } from "../local";
import type { Mundo, T3 } from "./sala";

export interface Caja { g: T3; tapa: T3; frente: T3; abre: number; }
/** Entre una caja y otra, y entre una repisa y otra. */
export const PASO = { x: 1.5, y: 1.95, piso: .62 } as const;
export const puestoCaja = (k: number, d: number): [number, number, number] => [(d - 1.5) * PASO.x, PASO.piso + (2 - k) * PASO.y, 0];

/** Un tramo del dibujo del sobre, sin deformarlo: `alto` del dibujo va de 0 (abajo) a 1. */
function dibujo(m: Mundo, w: number, h: number, centro: number): T3 {
  const { T } = m, g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, du = .74, dv = du * 512 / 768 * h / w, v0 = Math.max(.02, Math.min(.98 - dv, centro - dv / 2));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + (uv.getX(i) - .5) * du, v0 + uv.getY(i) * dv);
  const q = new T.Mesh(g, new T.MeshBasicMaterial({ toneMapped: false, visible: false })); return q;
}
export async function viste(m: Mundo, c: { frente: T3 }, src: string) { const M = c.frente.material; if (M.userData.src === src) return; M.userData.src = src; const t = await m.P.foto(src).catch(() => null); if (t && M.userData.src === src) { M.map = t; M.visible = true; M.needsUpdate = true; } }

/** Caja cerrada, con tapa de studs que se levanta por el frente. El origen está abajo, al centro. */
export function hazCaja(m: Mundo, color: string): Caja {
  const { T, t, L } = m, w = 1.16, h = 1.3, d = .8, g = new T.Group(), tapa = new T.Group(), mate = t.plastico(color, { roughness: .42 }), negro = t.plastico("#11131f", { roughness: .3 }), a = h - .3;
  L.pon(g, w, a, d, negro, 0, a / 2, 0); L.pon(g, w + .04, .1, d + .04, mate, 0, .05, 0);
  const frente = dibujo(m, w - .1, a - .14, .56); frente.position.set(0, a / 2 + .05, d / 2 + .006); g.add(frente);
  tapa.position.set(0, a, -d / 2); g.add(tapa); L.pon(tapa, w + .06, .3, d + .06, mate, 0, .15, d / 2); const p: [number, number, number][] = []; for (let x = -1.5; x < 2; x++) for (const z of [-.2, .2]) p.push([x * .28, .3, d / 2 + z]); tapa.add(t.studs(p, mate));
  const sello = new T.Mesh(new T.PlaneGeometry(.62, .22), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: t.placa(.62, .22, (x, W, H) => { x.fillStyle = "#14110a"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = LETRA(H * .95); x.fillText("ALV", W / 2, H * .56); }, 300) })); sello.position.set(0, .15, d + .036); tapa.add(sello);
  return { g, tapa, frente, abre: 0 };
}

/** La misma caja, grande y destapada: el frente bajo deja ver la fila de sobres. */
export function hazCajon(m: Mundo): { g: T3; tapa: T3; frente: T3; color: T3 } {
  const { T, t, L } = m, w = 1.9, h = 1.1, d = 2.9, g = new T.Group(), tapa = new T.Group(), color = new T.MeshStandardMaterial({ roughness: .42, envMapIntensity: .75 }), negro = t.plastico("#11131f", { roughness: .3 });
  L.pon(g, w, .1, d, negro, 0, .05, 0); for (const s of [-1, 1]) { L.pon(g, .1, h, d, color, s * (w / 2 - .05), h / 2, 0); } L.pon(g, w, h + .5, .1, color, 0, (h + .5) / 2, -d / 2); L.pon(g, w, h, .1, color, 0, h / 2, d / 2);
  const p: [number, number, number][] = []; for (const s of [-1, 1]) for (let z = -1.2; z <= 1.25; z += .3) p.push([s * (w / 2 - .05), h, z]); g.add(t.studs(p, color));
  const frente = dibujo(m, w - .16, h - .16, .56); frente.position.set(0, h / 2, d / 2 + .056); g.add(frente);
  tapa.position.set(0, h + .1, 0); g.add(tapa); L.pon(tapa, w + .1, .34, d + .1, color, 0, .17, 0); const q: [number, number, number][] = []; for (let x = -3; x <= 3; x++) for (let z = -4; z <= 4; z++) q.push([x * .28, .34, z * .32]); tapa.add(t.studs(q, color));
  return { g, tapa, frente, color };
}

/** Repisas con su luz y su letrero. */
export function hazMueble(m: Mundo, S: T3) {
  const { T, t, L } = m, negro = t.plastico("#141b38", { roughness: .4 }), ancho = PASO.x * 4 + .5;
  for (const s of [-1, 1]) L.pon(S, .34, PASO.y * 3 + .55, 1.5, L.oro, s * (ancho / 2 + .17), (PASO.y * 3 + .55) / 2, -.1); L.pon(S, ancho, PASO.y * 3 + .4, .16, t.plastico("#0d1430", { roughness: .7, envMapIntensity: .3 }), 0, (PASO.y * 3 + .4) / 2, -.75); L.pon(S, ancho + .9, .3, 1.7, L.oro, 0, PASO.y * 3 + .62, -.1);
  const st: [number, number, number][] = []; for (let x = -ancho / 2 - .2; x <= ancho / 2 + .3; x += .32) st.push([x, PASO.y * 3 + .77, .55], [x, PASO.y * 3 + .77, .2]); S.add(t.studs(st, L.oro));
  SOBRES_ALV.forEach((s, k) => {
    const y = puestoCaja(k, 0)[1]; L.pon(S, ancho, .34, 1.5, negro, 0, y - .18, -.05); const luz = new T.MeshBasicMaterial({ color: t.color(s.color), toneMapped: false }), b = new T.Mesh(new T.BoxGeometry(ancho - .1, .04, .04), luz); b.position.set(0, y + 1.72, -.6); S.add(b);
    const halo = new T.Mesh(new T.PlaneGeometry(ancho, 1.7), new T.MeshBasicMaterial({ color: t.color(s.color), transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending })); halo.position.set(0, y + .85, -.66); S.add(halo);
    const le = new T.Mesh(new T.PlaneGeometry(ancho - .3, .3), new T.MeshBasicMaterial({ toneMapped: false, map: t.placa(ancho - .3, .3, (x, W, H) => { x.fillStyle = "#141b38"; x.fillRect(0, 0, W, H); x.textBaseline = "middle"; x.font = LETRA(H * .92); x.fillStyle = s.color; x.fillText(s.nombre, H * .3, H * .55); x.textAlign = "right"; x.fillStyle = "#ffe08a"; x.fillText(`${s.precio} monedas`, W - H * .3, H * .55); }, 200) })); le.position.set(0, y - .18, .71); S.add(le);
  });
}
