// Paredes de piezas de la partida (celular y TV). Mismas reglas que dibujos.ts: solo cuentas; el 3D va en motor.ts.
// La tarjeta del juego tapa el centro: lo que cuenta la escena va hacia las orillas y arriba.
import { ALTO, ANCHO, K, azar, bordeEstrella, lineal, mezclar, type Pieza, type Tono } from "./dibujos";
import type { SeccionPartida } from "./partida";

const C = { cielo: lineal("#0b1440"), rojo: lineal("#d3202c"), pino: lineal("#0c7a3a"), hoja: lineal("#36b24a"), nieve: lineal("#f1f5ff"), brasa: lineal("#7a1408"), alba: lineal("#ff9f5a"), tronco: lineal("#5a3316") };
const CX = ANCHO / 2 - .5;
const tope = (n: number) => Math.max(0, Math.min(1, n));

const SIGNO = [".#####.", "#######", "##...##", "....###", "...###.", "..###..", "..###..", ".......", "..###..", "..###.."];
const enSigno = (x: number, y: number, cx: number, arriba: number) => SIGNO[arriba - y]?.[x - cx + 3] === "#";
/** Pinos de tres pisos: a qué altura está el borde en esa columna (0 = no hay). */
const pino = (dx: number, y: number, base: number, alto: number) => { const h = y - base; if (h < 0 || h >= alto) return false; const piso = alto / 3, k = h % piso; return Math.abs(dx) <= (1 - h / alto) * alto * .3 + (piso - k) * .42; };
const casa = (x: number) => { const n = Math.floor(x / 9), d = Math.abs(x % 9 - 4); return { alto: 5 + Math.floor(azar(n, 21) * 4), techo: d <= 4 ? 4 - d : 0, n, d }; };
/** Copos que bajan (o chispas que suben): una por columna, cada una a su paso. */
const cae = (x: number, y: number, t: number, sentido: 1 | -1) => { if (azar(x, 77) < .45) return false; const v = 1.4 + azar(x, 5) * 2.2; return Math.floor(((y * sentido + t * v + azar(x, 9) * 40) % 17 + 17) % 17) === 0; };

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

export const DIBUJO_PARTIDA: Record<SeccionPartida, (x: number, y: number, t: number) => Pieza> = {
  // Dos bandos, azul y rosa, con un rayo amarillo entre los dos.
  duelo(x, y, t) {
    const corte = CX + (y - 13) * .55 + [0, 1.4, 2.6, 1.2, -.6, -1.8][Math.floor(y + t * 1.2) % 6]!, d = x - corte;
    if (Math.abs(d) < 1.3) return [mezclar(K.oro, K.amar, .5 + .5 * Math.sin(t * 5 + y)), .62, true];
    const lado = d < 0, onda = !!(Math.floor((Math.abs(d) - t * 2.2 + Math.abs(y - 13) * .5) / 4) & 1), lejos = tope(Math.abs(d) / 30);
    return [mezclar(lado ? mezclar(K.cian, K.azul, .25 + lejos * .75) : mezclar(K.rosa, K.viole, lejos), K.negro, onda ? .08 : .34), onda ? .26 : .04, onda && azar(x, y) > .88];
  },
  // Signos de pregunta y rombos que se abren.
  pregunta(x, y, t) {
    if (enSigno(x, y, Math.round(CX) - 15, 20) || enSigno(x, y, Math.round(CX) + 15, 20)) return [mezclar(K.oro, K.amar, tope((y - 10) / 9)), .56 + .06 * Math.sin(t * 2.4 + x), true];
    const d = Math.abs(x - CX) + Math.abs(y - 13), onda = !!(Math.floor(d / 4 - t * .55) & 1);
    return [mezclar(onda ? K.viole : K.azul, K.negro, .12 + tope(d / 44) * .5), onda ? .22 : .03, onda && azar(x, y) > .86];
  },
  // Pista de baile: cuadros que prenden al ritmo.
  fiesta(x, y, t) {
    const cx = Math.floor(x / 3), cy = Math.floor(y / 3), pulso = Math.floor(t * 1.6 + azar(cx, cy) * 3), n = azar(cx + pulso * 7, cy + 3), borde = x % 3 === 2 || y % 3 === 2;
    const color: Tono = [K.rosa, K.viole, K.cian, K.amar, K.coral][Math.floor(azar(cx + 5, cy + pulso) * 5)]!;
    if (borde) return [K.negro, 0, false];
    return n > .58 ? [color, .3 + .08 * Math.sin(t * 6), azar(x, y) > .6] : [mezclar(color, K.negro, .72), .08, false];
  },
  // Flechas que suben, como la pista de una carrera.
  accion(x, y, t) {
    const f = (y + Math.abs(x - CX) * .7 - t * 3.4) / 4.2, k = ((Math.floor(f) % 3) + 3) % 3, frente = f - Math.floor(f) > .76;
    if (frente && k !== 2) return [K.blanco, .42, true];
    return [mezclar(k === 0 ? K.coral : k === 1 ? K.oro : K.rosa, K.negro, .06 + tope(Math.abs(x - CX) / 40) * .4), k === 2 ? .04 : .22, k === 1 && azar(x, y) > .85];
  },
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
  // Pinos con luces y nieve que cae.
  navidad(x, y, t) {
    for (const [cx, alto] of [[CX - 5, 13], [CX + 6, 10], [CX - 17, 17], [CX + 18, 18], [CX - 28, 12], [CX + 29, 13]] as const) {
      const dx = x - Math.round(cx);
      if (Math.abs(dx) <= 1 && y === 1 + alto || dx === 0 && y === 2 + alto) return [K.amar, .6, true];
      if (pino(dx, y, 1, alto)) { const foco = azar(x, y) > .8; return foco ? [[C.rojo, K.amar, K.cian, K.rosa][Math.floor(azar(x, y + Math.floor(t * 1.5)) * 4)]!, .5, true] : [mezclar(C.pino, C.hoja, azar(x, y) * .6), .34, false]; }
    }
    if (y < 1 + Math.sin(x * .4) * .8 + .8) return [C.nieve, .3, false];
    if (cae(x, y, t, 1)) return [C.nieve, .3, true];
    return [mezclar(mezclar(C.rojo, K.noche, tope(y / ALTO * 1.35)), K.negro, .18), .03, false];
  },
  // Alberca: olas en capas con espuma.
  agua(x, y, t) {
    for (let k = 0; k < 6; k++) {
      const alto = 3 + k * 4.2 + Math.sin(x * (.24 - k * .015) + t * (1.5 - k * .12) + k * 1.9) * 1.5;
      if (y < alto) return y > alto - 1 ? [mezclar(K.blanco, K.cian, .15 + k * .1), .56 - k * .06, true] : [mezclar(mezclar(K.turq, K.cian, k / 4 > 1 ? 1 : k / 4), K.azul, .18 + k * .12), .4 - k * .06, azar(x, y) > .95];
    }
    return [mezclar(K.cian, K.blanco, .35), 0, false];
  },
  // Fogata: lenguas de fuego y chispas que suben.
  fuego(x, y, t) {
    const n = Math.sin(x * .42 + t * 2.3) * 2.4 + Math.sin(x * .93 - t * 3.6) * 1.7 + Math.sin(x * .17 + t * .9) * 2.6, alto = 13 + n, f = y / alto;
    if (f < 1) return [f < .32 ? mezclar(K.dura, K.amar, .5) : f < .62 ? mezclar(K.amar, K.oro, (f - .32) / .3) : mezclar(K.coral, C.rojo, (f - .62) / .38), .5 * (1 - f) + .14, f < .3 && azar(x, y) > .7];
    if (cae(x, y, t * 1.6, -1)) return [K.oro, .3, true];
    return [mezclar(C.brasa, K.negro, .25 + tope((y - alto) / 13) * .65), .03, false];
  },
  // Bosque: tres hileras de pinos y un cielo claro.
  bosque(x, y, t) {
    for (let k = 0; k < 3; k++) {
      const ancho = 9 + k * 2, n = Math.floor((x + k * 4) / ancho), dx = (x + k * 4) - n * ancho - (ancho - 1) / 2, alto = 11 + k * 5 + Math.floor(azar(n, k + 30) * 4), vaiven = Math.sin(t * .8 + n + k) * (y / 26);
      if (Math.abs(dx) < 1 && y < 2) return [C.tronco, .3 - k * .1, false];
      if (pino(dx + vaiven, y, 2, alto)) return [mezclar(mezclar(C.hoja, C.pino, .2 + k * .3), k === 2 ? K.turq : K.negro, k * .16 + azar(x, y) * .16), .46 - k * .17, k === 0 && azar(x, y) > .9];
    }
    if (y < 2) return [mezclar(C.hoja, C.pino, azar(x, y)), .2, false];
    return [mezclar(K.dura, K.cian, tope((y - 6) / 14)), .03 + .03 * Math.sin(x * .3 + t), false];
  },
  // Resultados: rayos dorados y estrella.
  podio(x, y, t) {
    const dx = x - CX, dy = y - 15, d = Math.hypot(dx, dy), a = Math.atan2(dx, dy), raya = !!(Math.floor((a + t * .14) / (Math.PI / 9)) & 1);
    if (d < bordeEstrella(a, 7.5, 3.6)) return [K.amar, .6 + .06 * Math.sin(t * 2.4 - d), true];
    if (azar(x, y + Math.floor(t * 1.2)) > .985) return [K.blanco, .3, true];
    return [raya ? mezclar(K.oro, K.coral, tope(d / 30)) : mezclar(K.viole, K.noche, tope(d / 26)), raya ? .28 : .02, raya && azar(x, y) > .88];
  },
};

export const PISO_PARTIDA: Record<SeccionPartida, readonly [Tono, Tono]> = {
  duelo: [K.marino, K.viole], pregunta: [K.noche, K.azul], fiesta: [K.negro, K.rosa], accion: [K.negro, K.coral], nave: [K.negro, K.gris], noche: [K.negro, K.noche], dia: [C.hoja, K.dura],
  navidad: [C.nieve, K.cian], agua: [K.cian, K.blanco], fuego: [C.tronco, C.brasa], bosque: [C.pino, C.hoja], podio: [K.noche, K.oro],
};
export const LUZ_PARTIDA: Record<SeccionPartida, readonly [string, string]> = {
  duelo: ["#2aa8ff", "#ff3f8e"], pregunta: ["#ffcf12", "#8a5cff"], fiesta: ["#ff3f8e", "#2aa8ff"], accion: ["#ffb23e", "#ff3f3f"], nave: ["#ff2a3a", "#2aa8ff"], noche: ["#8a5cff", "#2aa8ff"], dia: ["#ffcf12", "#ff9f5a"],
  navidad: ["#ff3f3f", "#6dffa0"], agua: ["#8af0ff", "#ffffff"], fuego: ["#ff7a2e", "#ffcf12"], bosque: ["#ffe08a", "#6dffa0"], podio: ["#ffcf12", "#ff3f8e"],
};
