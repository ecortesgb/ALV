// Dónde va cada jugador en la tele de los juegos de mesa (lámina aprobada por Elías, 27 dic 2026). Medidas en una pantalla de
// 1280 x 720: `x` al centro, `y` desde abajo hasta el pie de su letrero, `h` el alto del personaje (o del círculo) y `n` la letra.
// Hasta MAX_CUERPO salen todos de cuerpo entero; con más, van en círculos y solo es personaje quien protagoniza.
export interface Lugar { x: number; y: number; h: number; n: number; /** En círculo. */ cir?: boolean; /** Detrás de los protagonistas, más oscuro. */ atras?: boolean }
export const MAX_CUERPO = 8;
export type Escena = "rueda" | "fila" | "duelo" | "reto" | "centro" | "orillas" | /** Quien habla en medio y todos con su globo. */ "asamblea" | /** Todos con su globo. */ "votos";

const reparte = (k: number, de: number, a: number) => Array.from({ length: k }, (_, i) => (k < 2 ? (de + a) / 2 : de + (a - de) * i / (k - 1)));
/** Alrededor de la botella, con la misma distancia entre todos. */
function rueda(n: number): [number, number][] {
  const p = Array.from({ length: 721 }, (_, i) => { const a = i / 360 * Math.PI - Math.PI / 2 - Math.PI / n; return [640 + Math.cos(a) * 520, 296 - Math.sin(a) * 216] as [number, number]; });
  const largo = [0]; for (let i = 1; i < p.length; i++) largo.push(largo[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  return Array.from({ length: n }, (_, k) => p[largo.findIndex(l => l >= largo[720]! * k / n)]!);
}
/** A los dos lados de quien actúa: [distancia a la orilla, y, alto]. */
const LADOS: Record<"pocos" | "varios" | "cir", [number, number, number][]> = {
  pocos: [[170, 60, 285], [305, 240, 180]], varios: [[105, 40, 235], [285, 88, 205], [95, 330, 180], [270, 345, 165]],
  cir: [[95, 430, 104], [235, 430, 104], [95, 262, 104], [235, 262, 104], [95, 94, 104], [235, 94, 104], [375, 94, 104]],
};

export function acomodo(ids: string[], escena: Escena, a?: string, de?: string): Record<string, Lugar> {
  const cir = ids.length > MAX_CUERPO, r: Record<string, Lugar> = {}, pon = (id: string | undefined, l: Lugar) => { if (id && ids.includes(id)) r[id] = l; };
  const demas = ids.filter(id => escena === "rueda" || escena === "fila" || escena === "votos" || (id !== a && (id !== de || !cir && escena === "centro" || escena === "asamblea"))), n = demas.length;
  switch (escena) {
    case "rueda": {
      if (cir) { rueda(n).forEach(([x, y], i) => pon(demas[i], { x, y, h: 98, n: 22, cir })); break; }
      // Los de las orillas adelante y grandes; los de en medio, atrás.
      const f = n > 4 ? 2 : 1, izq = f === 2 ? [110, 325] : [190], m = n - f * 2;
      if (n < 3) { reparte(n, 300, 980).forEach((x, i) => pon(demas[i], { x, y: 90, h: 360, n: 28 })); break; }
      demas.forEach((id, i) => {
        const lado = i < f ? i : i >= n - f ? n - 1 - i : -1;
        pon(id, lado >= 0 ? { x: i < f ? izq[lado]! : 1280 - izq[lado]!, y: f === 2 ? 66 + lado * 36 : 96, h: f === 2 ? 285 - lado * 25 : 330, n: 26 } : { x: reparte(m, m > 3 ? 455 : 480, m > 3 ? 825 : 800)[i - f]!, y: f === 2 ? 312 : 210, h: f === 2 ? 170 : 270, n: f === 2 ? 20 : 24 });
      });
      break;
    }
    case "fila": {
      if (cir) { const k = Math.ceil(n / 2); demas.forEach((id, i) => { const atras = i < k, m = atras ? k : n - k, j = atras ? i : i - k; pon(id, { x: 640 + (j - (m - 1) / 2) * 166, y: atras ? 154 : 18, h: 96, n: 22, cir }); }); break; }
      const paso = Math.min(230, 1190 / n); demas.forEach((id, i) => pon(id, { x: 640 + (i - (n - 1) / 2) * paso, y: 20, h: n > 6 ? 215 : 238, n: 26 }));
      break;
    }
    case "duelo": {
      pon(a, { x: 230, y: 24, h: 505, n: 34 }); pon(de, { x: 1050, y: 24, h: 470, n: 34 });
      if (cir) demas.forEach((id, i) => { const m = Math.min(4, n - Math.floor(i / 4) * 4); pon(id, { x: 640 + (i % 4 - (m - 1) / 2) * 112, y: [478, 362, 246][Math.floor(i / 4)] ?? 130, h: 72, n: 18, cir }); });
      else { const k = n > 3 ? Math.ceil(n / 2) : n; demas.forEach((id, i) => { const f = i < k, m = f ? k : n - k, j = f ? i : i - k; pon(id, { x: 640 + (j - (m - 1) / 2) * (n > 3 ? 128 : 165), y: f ? 258 : 436, h: n > 3 ? 150 : 190, n: 20, atras: true }); }); }
      break;
    }
    case "reto": {
      if (de && de !== a && ids.includes(de)) { pon(a, { x: 140, y: 24, h: 500, n: 28 }); pon(de, { x: 345, y: 84, h: 400, n: 24 }); }
      else pon(a, { x: 225, y: 24, h: 560, n: 36 });
      if (cir) demas.forEach((id, i) => pon(id, i < 7 ? { x: 484 + i * 122, y: 146, h: 82, n: 18, cir } : { x: 545 + (i - 7) * 122, y: 18, h: 82, n: 18, cir }));
      break;
    }
    case "asamblea": {
      pon(a, { x: 640, y: 24, h: 400, n: 34 });
      const t: [number, number, number][] = cir ? LADOS.cir : n > 6 ? [[62, 24, 190], [174, 24, 190], [286, 24, 190], [398, 24, 190]] : n > 4 ? [[80, 24, 225], [227, 24, 225], [374, 24, 225]] : [[115, 24, 270], [335, 24, 270]];
      demas.forEach((id, i) => { const [x, y, h] = t[Math.floor(i / 2)]!; pon(id, { x: i % 2 ? 1280 - x : x, y, h, n: cir ? 20 : 24, cir: cir || undefined }); });
      break;
    }
    case "votos": {
      if (cir) { const k = Math.ceil(n / 2); demas.forEach((id, i) => { const f = i < k, m = f ? k : n - k, j = f ? i : i - k; pon(id, { x: 640 + (j - (m - 1) / 2) * 172, y: f ? 278 : 44, h: 112, n: 22, cir }); }); break; }
      const paso = Math.min(240, 1210 / n); demas.forEach((id, i) => pon(id, { x: 640 + (i - (n - 1) / 2) * paso, y: 28, h: n > 6 ? 285 : 330, n: n > 6 ? 24 : 28 }));
      break;
    }
    case "orillas": pon(a, { x: 110, y: 20, h: 330, n: 26 }); pon(de, { x: 1170, y: 20, h: 330, n: 26 }); break;
    case "centro": {
      if (cir && de && de !== a && ids.includes(de)) { pon(a, { x: 540, y: 116, h: 465, n: 30 }); pon(de, { x: 780, y: 116, h: 400, n: 30 }); }
      else pon(a, { x: 640, y: 116, h: 465, n: 36 });
      const t = LADOS[cir ? "cir" : n > 4 ? "varios" : "pocos"];
      demas.forEach((id, i) => { const [x, y, h] = t[Math.floor(i / 2)]!, fondo = !cir && Math.floor(i / 2) >= (n > 4 ? 2 : 1); pon(id, { x: i % 2 ? 1280 - x : x, y, h, n: cir ? 22 : fondo ? 20 : 26, cir: cir || undefined, atras: fondo || undefined }); });
    }
  }
  return r;
}
/** Dónde quedan los pies: el letrero va debajo y los tapa apenas. */
export const piesDe = (l: Lugar) => l.y + l.n * 1.3;
