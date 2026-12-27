// Paredes de piezas de la partida (celular y TV). Mismas reglas que dibujos.ts: solo cuentas; el 3D va en motor.ts.
// La tarjeta del juego tapa el centro: lo que cuenta la escena va hacia las orillas y arriba.
import { ALTO, ANCHO, K, azar, lineal, mezclar, type Pieza, type Tono } from "./dibujos";
import type { ParedPartida } from "./partida";

const C = { cielo: lineal("#0b1440"), rojo: lineal("#d3202c"), hoja: lineal("#36b24a"), alba: lineal("#ff9f5a") };
const CX = ANCHO / 2 - .5;
const tope = (n: number) => Math.max(0, Math.min(1, n));

const casa = (x: number) => { const n = Math.floor(x / 9), d = Math.abs(x % 9 - 4); return { alto: 5 + Math.floor(azar(n, 21) * 4), techo: d <= 4 ? 4 - d : 0, n, d }; };
function pueblo(x: number, y: number, t: number, noche: boolean): Pieza {
  const c = casa(x), pared = y < c.alto, techo = y < c.alto + c.techo + 1 && c.d <= 4;
  if (pared || techo) {
    if (pared && c.d === 1 + (c.n & 1) && y >= 2 && y <= 3) return [noche ? (azar(c.n, Math.floor(t * .2 + c.n)) > .3 ? K.dura : K.negro) : K.cian, .26, false];
    const base = pared ? mezclar(K.marino, K.noche, azar(c.n, 4)) : noche ? K.viole : K.coral;
    return [noche ? mezclar(base, K.negro, .35) : mezclar(base, K.dura, .28), pared ? .2 : .34, false];
  }
  // La luna (o el sol) va a la derecha; en celular parado asoma sobre la tarjeta.
  const cx = CX + 5 + Math.sin(t * .05), d = Math.hypot(x - cx, y - 20.5);
  if (d < 3.6) return [noche ? mezclar(K.blanco, K.dura, azar(x, y) > .75 ? .5 : .08) : K.amar, .5, noche ? azar(x, y) > .7 : true];
  const aro = Math.floor(d / 2.6 - t * .25) & 1, g = y / ALTO;
  if (noche) return [mezclar(aro ? mezclar(K.viole, K.noche, .5) : K.noche, K.negro, tope(d / 34)), aro ? .1 : .02, azar(x, y) > .965 && Math.sin(t * 2 + x) > 0];
  return [mezclar(mezclar(C.alba, K.rosa, tope(g * 1.1)), K.cian, tope(g * 1.5 - .55)), aro ? .1 : .02, false];
}

export const DIBUJO_PARTIDA: Record<ParedPartida, (x: number, y: number, t: number) => Pieza> = {
  // Espacio con estrellas y una alarma roja que barre la pared.
  nave(x, y, t) {
    const barrido = ((t * 7) % (ANCHO + 40)) - 20, d = Math.abs(x - barrido + (y - 13) * .4), alarma = tope(1 - d / 7);
    const vx = ((x % 20) + 20) % 20 - 9.5, r = Math.hypot(vx, y - 16);
    if (r > 4.6 && r < 6) return [mezclar(K.gris, C.rojo, alarma * .9), .5, azar(x, y) > .4];
    if (r <= 4.6) { const brilla = azar(x, y) > .82 && Math.sin(t * 1.8 + x * 3 + y) > -.2; return [brilla ? K.blanco : mezclar(C.cielo, K.cian, .1 + .16 * Math.sin(x * .5 + t * .4) ** 2), brilla ? .12 : -.12, brilla]; }
    const panel = x % 5 === 0 || y % 6 === 0;
    return [mezclar(mezclar(panel ? K.negro : K.marino, K.azul, panel ? 0 : .16), C.rojo, alarma * .75), panel ? .02 : .14, !panel && azar(x, y) > .94];
  },
  noche: (x, y, t) => pueblo(x, y, t, true),
  dia: (x, y, t) => pueblo(x, y, t, false),
};

export const PISO_PARTIDA: Record<ParedPartida, readonly [Tono, Tono]> = { nave: [K.negro, K.gris], noche: [K.negro, K.noche], dia: [C.hoja, K.dura] };
export const LUZ_PARTIDA: Record<ParedPartida, readonly [string, string]> = { nave: ["#ff2a3a", "#2aa8ff"], noche: ["#8a5cff", "#2aa8ff"], dia: ["#ffcf12", "#ff9f5a"] };
