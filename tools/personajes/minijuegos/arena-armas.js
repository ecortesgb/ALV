// ALV Arena (prototipo): las armas. Piezas con orillas biseladas hechas con código; el cañón apunta a +z y el origen es la empuñadura.
// `boca`: de dónde sale el tiro · `ojo`: altura de la línea de mira (el centro de la pantalla al apuntar en primera persona) · `apoyo`: mano izquierda.
import { BOTON, boton, LADRILLO, MM, PASO, PLACA } from "./arena-ladrillo.js";
import { hoja } from "./arena-sable.js";
const T = window.THREE, lin = h => new T.Color(h).convertSRGBToLinear();
const std = (c, roughness, metalness = 0, mas = {}) => new T.MeshStandardMaterial({ color: lin(c), roughness, metalness, ...mas });
const M = {
  pavon: std(0x2b3037, 0.36, 0.75), acero: std(0xaab2ba, 0.27, 0.9), poli: std(0x30353c, 0.6), goma: std(0x17191d, 0.85), madera: std(0x9a5426, 0.42), laton: std(0xe0a53a, 0.28, 0.9),
  naranja: std(0xff7a1a, 0.4), azul: std(0x2f7de0, 0.38), rojo: std(0xd8302c, 0.4), verde: std(0x4e6b3a, 0.55),
  uru: std(0xb4bcc4, 0.4, 0.5), cuero: std(0x4a2c1a, 0.75), filo: std(0xdfe5ea, 0.16, 0.95), rama: std(0x6b4a2c, 0.8), capR: std(0xb81a22, 0.24, 0.7), capB: std(0xe6eaef, 0.22, 0.7), capA: std(0x1c46b0, 0.24, 0.7),
  caoba: std(0x7a2b17, 0.5), piedra: std(0x8d959d, 0.42, 0.35), sombra: std(0x59626b, 0.45, 0.35), hueso: std(0xd9dee2, 0.32, 0.3), noche: std(0x15171d, 0.38, 0.6), lona: std(0x55603a, 0.85), correa: std(0x2c3022, 0.9),
  pymR: std(0xff2f2f, 0.12, 0, { emissive: lin(0xff2020), emissiveIntensity: 0.7 }), pymA: std(0x2f86ff, 0.12, 0, { emissive: lin(0x1f70ff), emissiveIntensity: 0.7 }),
  vidrio: std(0x4a7fc4, 0.06, 0.4, { envMapIntensity: 1.6 }), punto: new T.MeshBasicMaterial({ color: new T.Color(3, 0.35, 0.2) }),
};

// ---------- Piezas ----------
const ZY = pts => { const s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); return s; };
/** Silueta vista de lado (z, y) con grosor `w` y orillas biseladas. */
function perfil(m, w, pts, { x = 0, bisel = 0.012, hueco = null } = {}) {
  const s = ZY(pts); if (hueco) s.holes.push(ZY(hueco));
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.002, w - 2 * bisel), bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 2, curveSegments: 6 });
  return [m, g.rotateY(-Math.PI / 2).translate(x + w / 2 - bisel, 0, 0)];
}
const caja = (m, w, h, d, x, y, z) => perfil(m, w, [[z - d / 2, y - h / 2], [z + d / 2, y - h / 2], [z + d / 2, y + h / 2], [z - d / 2, y + h / 2]], { x, bisel: Math.min(0.012, w / 4, h / 4, d / 4) });
const tubo = (m, r, z0, z1, y, x = 0, r2 = r, n = 18) => [m, new T.CylinderGeometry(r2, r, z1 - z0, n).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2)];
const aro = (m, r, g, y, z) => [m, new T.TorusGeometry(r, g, 8, 28).translate(0, y, z)];
const palo = (m, r, y0, y1) => [m, new T.CylinderGeometry(r, r, y1 - y0, 16).translate(0, (y0 + y1) / 2, 0)];
const perno = (m, r, w, y, z) => [m, new T.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(0, y, z)];
const riel = (m, z0, z1, y, w = 0.1) => { const l = [caja(m, w * 0.7, 0.03, z1 - z0, 0, y, (z0 + z1) / 2)]; for (let z = z0 + 0.03; z < z1; z += 0.06) l.push(caja(m, w, 0.026, 0.032, 0, y + 0.024, z)); return l; };
const guarda = (m, z0, z1, y0, y1) => perfil(m, 0.05, [[z0, y1], [z0 + 0.02, y0], [z1 - 0.04, y0], [z1, y1]], { hueco: [[z0 + 0.03, y1 - 0.02], [z1 - 0.035, y1 - 0.02], [z1 - 0.06, y0 + 0.028], [z0 + 0.045, y0 + 0.028]], bisel: 0.006 });
const gatillo = (z, y) => perfil(M.acero, 0.03, [[z, y], [z + 0.035, y], [z + 0.05, y - 0.1], [z + 0.03, y - 0.1]], { bisel: 0.004 });
/** Tronco a lo largo de z: mide `ax`×`ay` en z0 y `bx`×`by` en z1, con centro en (x, y). */
function tronco(m, z0, z1, ax, ay, bx, by, y, x = 0) {
  const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getZ(i) < 0; p.setXYZ(i, x + p.getX(i) * (a ? ax : bx), y + p.getY(i) * (a ? ay : by), a ? z0 : z1); }
  g.computeVertexNormals(); return [m, g];
}

// ---------- Piezas de verdad (medidas de arena-ladrillo.js) ----------
/** Radio de la barra que aprieta la mano de pinza (3.18 mm) y ancho de un arma: una pieza de accesorio. */
const BARRA = 1.59 * MM, ANCHO = 5 * MM;
/** Ladrillo o placa de z0 a z1 apoyado en y0; deja una rendija para que se vea la unión. */
const pza = (m, z0, z1, y0, h = PLACA, w = ANCHO, x = 0) => caja(m, w, h - 0.008, z1 - z0 - 0.008, x, y0 + h / 2, (z0 + z1) / 2);
/** Botón en (x, y, z): parado, o de lado con `lado` = ±1. */
// Los accesorios llevan botón chico (el de 4.8 mm no cabe en una pieza de 5 mm de ancho).
const bot = (m, x, y, z, lado = 0) => { const k = lado ? 0.45 : 0.62, g = boton(12).scale(k, k, k); if (lado) g.rotateZ(-lado * Math.PI / 2); return [m, g.translate(x, y, z)]; };
/** `n` botones a paso de ladrillo desde z, sobre la cara y. */
const fila = (m, y, z, n, x = 0) => [...Array(n)].map((_, i) => bot(m, x, y, z + i * PASO));
/** Los dos botones de los costados: se ven en primera y tercera persona sin tapar la mira. */
const costados = (m, y, z, w = ANCHO) => [-1, 1].map(s => bot(m, s * w / 2, y, z, s));
/** Mango de barra inclinado, de (z0, y0) a (z1, y1). */
const barra = (m, z0, y0, z1, y1, r = BARRA) => [m, new T.CylinderGeometry(r, r, Math.hypot(z1 - z0, y1 - y0), 12).rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(0, (y0 + y1) / 2, (z0 + z1) / 2)];
/** Discos apilados a lo largo de z (ladrillos redondos acostados). */
const redondos = (m, r, z0, n, largo, y) => [...Array(n)].map((_, i) => tubo(m, r, z0 + i * largo + 0.006, z0 + (i + 1) * largo - 0.006, y));
/** Lo que se mueve al disparar o recargar va en su propio grupo. */
const mueve = (parte, lista) => lista.map(([m, g]) => [m, g, parte]);

const HECHAS = {
  pistola: () => [
    pza(M.poli, -0.14, 0.52, -0.05, 0.11), barra(M.poli, -0.13, -0.34, 0.01, 0.0), guarda(M.poli, 0.06, 0.32, -0.15, -0.04), gatillo(0.13, -0.04),
    ...mueve("corredera", [pza(M.pavon, -0.2, 0.34, 0.06, 0.105), pza(M.acero, 0.34, 0.62, 0.06, 0.105), ...fila(M.pavon, 0.163, -0.11, 1), bot(M.acero, 0, 0.163, 0.47), caja(M.punto, 0.02, 0.03, 0.03, 0, 0.268, 0.47)]),
    tubo(M.acero, 0.07, 0.6, 0.75, 0.085), tubo(M.goma, 0.035, 0.74, 0.753, 0.085), ...costados(M.acero, 0.005, 0.2), pza(M.naranja, 0.22, 0.5, -0.11, 0.06, 0.24),
    ...mueve("cargador", [pza(M.naranja, -0.27, -0.02, -0.42, PLACA / 2, 0.28), barra(M.acero, -0.14, -0.36, -0.08, -0.2, 0.07)]),
  ],
  escopeta: () => [
    tubo(M.pavon, 0.085, 0.3, 1.46, 0.15), tubo(M.goma, 0.045, 1.455, 1.5, 0.15), ...redondos(M.acero, 0.105, 1.36, 1, 0.14, 0.15), tubo(M.pavon, 0.06, 0.3, 1.3, -0.02), ...redondos(M.acero, 0.09, 1.2, 1, 0.1, -0.02), caja(M.acero, 0.14, 0.2, 0.07, 0, 0.065, 1.24),
    pza(M.acero, -0.24, 0.32, 0.02, 0.214), pza(M.pavon, -0.2, 0.28, -0.07, 0.09), ...fila(M.acero, 0.232, -0.16, 1), bot(M.acero, 0, 0.232, 0.19), ...costados(M.pavon, 0.12, -0.12), caja(M.punto, 0.025, 0.04, 0.03, 0, 0.335, 1.4), caja(M.goma, 0.02, 0.09, 0.03, 0, 0.27, 1.4),
    ...[0, 1, 2].map(i => [M.rojo, new T.CylinderGeometry(0.05, 0.05, 0.16, 10).translate(ANCHO / 2 + 0.05, 0.08, -0.02 + i * 0.11)]), ...[0, 1, 2].map(i => [M.laton, new T.CylinderGeometry(0.053, 0.053, 0.04, 10).translate(ANCHO / 2 + 0.05, -0.02, -0.02 + i * 0.11)]),
    ...mueve("corredera", [...redondos(M.madera, 0.14, 0.56, 4, 0.13, -0.02)]),
    barra(M.madera, -0.26, -0.3, -0.12, 0.0), guarda(M.pavon, -0.1, 0.14, -0.2, -0.07), gatillo(-0.02, -0.07),
    pza(M.madera, -0.52, -0.24, 0.02, PLACA), pza(M.madera, -0.84, -0.52, -0.09, PLACA * 1.0), pza(M.madera, -0.84, -0.24, -0.09 - PLACA / 2, PLACA / 2), ...fila(M.madera, 0.126, -0.68, 1), pza(M.goma, -0.9, -0.84, -0.22, 0.36),
  ],
  fusil: () => [
    pza(M.poli, -0.18, 0.46, 0.08, PLACA), pza(M.pavon, -0.18, 0.42, -0.02, 0.1), pza(M.poli, 0.46, 1.04, 0.08, PLACA), pza(M.azul, 0.46, 1.04, 0.02, 0.06, 0.3), ...fila(M.poli, 0.296, -0.06, 3), ...costados(M.acero, 0.19, 0.62), ...costados(M.acero, 0.19, 0.9), ...costados(M.azul, 0.04, -0.06),
    tubo(M.acero, 0.055, 1.02, 1.42, 0.185), ...redondos(M.pavon, 0.09, 1.38, 3, 0.055, 0.185), tubo(M.goma, 0.035, 1.54, 1.556, 0.185), caja(M.pavon, 0.06, 0.2, 0.07, 0, 0.26, 1.12), bot(M.acero, 0, 0.36, 1.12),
    ...mueve("cargador", [pza(M.azul, 0.2, 0.44, -0.14, 0.12, 0.26), pza(M.azul, 0.25, 0.49, -0.26, 0.12, 0.26), pza(M.azul, 0.31, 0.55, -0.38, 0.12, 0.26), pza(M.goma, 0.29, 0.57, -0.43, 0.05, 0.3)]),
    barra(M.goma, -0.14, -0.3, -0.02, 0.0), guarda(M.pavon, 0.02, 0.24, -0.13, -0.02), gatillo(0.09, -0.02),
    pza(M.poli, -0.74, -0.18, 0.16, 0.11, 0.26), pza(M.poli, -0.74, -0.5, 0.05, 0.11, 0.26), pza(M.poli, -0.74, -0.62, -0.06, 0.11, 0.26), pza(M.goma, -0.8, -0.74, -0.1, 0.4, 0.28), ...fila(M.poli, 0.27, -0.6, 1),
    ...mueve("corredera", [caja(M.acero, 0.05, 0.07, 0.16, -ANCHO / 2 - 0.025, 0.19, 0.12), bot(M.acero, -ANCHO / 2 - 0.05, 0.19, 0.12, -1)]),
    caja(M.pavon, 0.09, 0.14, 0.12, 0, 0.36, 0.25), aro(M.pavon, 0.11, 0.022, 0.52, 0.25), [M.punto, new T.SphereGeometry(0.014, 10, 8).translate(0, 0.52, 0.26)], caja(M.azul, 0.03, 0.05, 0.06, -0.12, 0.52, 0.25),
  ],
  precision: () => [
    pza(M.verde, -0.3, 0.42, -0.04, LADRILLO / 3), pza(M.verde, 0.42, 1.04, 0.0, 0.17), ...fila(M.verde, 0.176, 0.7, 1), ...costados(M.acero, 0.07, 0.5), ...costados(M.acero, 0.07, 0.86),
    pza(M.pavon, -0.2, 0.52, 0.172, 0.1, 0.28), tubo(M.pavon, 0.07, 0.5, 1.1, 0.205), tubo(M.pavon, 0.05, 1.08, 1.92, 0.205), ...redondos(M.acero, 0.085, 1.9, 3, 0.066, 0.205), tubo(M.goma, 0.035, 2.09, 2.103, 0.205),
    barra(M.verde, -0.28, -0.3, -0.1, -0.02), guarda(M.pavon, -0.08, 0.14, -0.15, -0.03), gatillo(0, -0.03),
    pza(M.verde, -0.62, -0.3, 0.09, 0.11), pza(M.verde, -0.84, -0.62, -0.1, 0.3), pza(M.verde, -0.84, -0.4, -0.18, 0.09), pza(M.goma, -0.9, -0.84, -0.2, 0.42), ...fila(M.verde, 0.2, -0.76, 1),
    ...mueve("cargador", [pza(M.goma, 0.14, 0.42, -0.2, LADRILLO / 4, 0.28)]),
    ...mueve("corredera", [barra(M.acero, -0.02, 0.19, -0.02, 0.19), [M.acero, new T.CylinderGeometry(0.025, 0.025, 0.2, 10).rotateZ(1.1).translate(-ANCHO / 2 - 0.05, 0.18, -0.02)], [M.goma, new T.SphereGeometry(0.05, 12, 10).translate(-0.3, 0.13, -0.02)]]),
    pza(M.pavon, -0.1, 0.5, 0.272, 0.05, 0.14), ...[0.02, 0.38].map(z => caja(M.acero, 0.09, 0.1, 0.09, 0, 0.34, z)),
    ...redondos(M.pavon, 0.1, -0.08, 4, 0.16, 0.42), ...redondos(M.acero, 0.115, 0.05, 1, 0.05, 0.42), tubo(M.pavon, 0.135, 0.56, 0.8, 0.42), tubo(M.vidrio, 0.11, 0.8, 0.806, 0.42), tubo(M.pavon, 0.12, -0.22, -0.08, 0.42), tubo(M.vidrio, 0.09, -0.226, -0.22, 0.42), bot(M.pavon, 0, 0.51, 0.23), bot(M.pavon, -0.095, 0.42, 0.23, -1),
    ...[-1, 1].flatMap(s => [tubo(M.pavon, 0.025, 0.62, 1.04, -0.04, s * 0.11), tubo(M.goma, 0.045, 0.58, 0.64, -0.04, s * 0.11)]), caja(M.pavon, 0.26, 0.05, 0.08, 0, -0.02, 1.02),
  ],
  // De héroe: se toman del mango, que sube en +y; pegan hacia +z. El escudo ve hacia +z.
  martillo: () => [
    perfil(M.uru, 0.44, [[-0.4, 0.62], [-0.32, 0.54], [0.32, 0.54], [0.4, 0.62], [0.4, 0.92], [0.32, 1], [-0.32, 1], [-0.4, 0.92]], { bisel: 0.055 }),
    ...[-0.25, 0.25].map(z => perfil(M.acero, 0.47, [[z - 0.03, 0.55], [z + 0.03, 0.55], [z + 0.03, 0.99], [z - 0.03, 0.99]], { bisel: 0.045 })), ...[-1, 1].map(s => [M.acero, new T.TorusGeometry(0.1, 0.014, 8, 24).rotateY(Math.PI / 2).translate(s * 0.222, 0.77, 0)]),
    ...[-0.25, 0, 0.25].flatMap(z => [-0.11, 0.11].map(x => bot(M.uru, x, 1, z))),
    palo(M.cuero, 0.052, -0.2, 0.55), ...[-0.12, 0, 0.12, 0.24, 0.36].map(y => [M.goma, new T.TorusGeometry(0.054, 0.009, 6, 20).rotateX(Math.PI / 2 + 0.35).translate(0, y, 0)]), palo(M.acero, 0.075, 0.46, 0.56), palo(M.acero, 0.07, -0.26, -0.18), [M.cuero, new T.TorusGeometry(0.085, 0.015, 8, 22).rotateY(0.5).translate(0, -0.34, 0)],
  ],
  // Rompetormentas: la hoja de facetas ve a +z, el martillo a -z y la rama le sale de lado; la punta del mango se quiebra.
  hacha: () => {
    const Y = 0.86, fuera = [[0.33, 0.41], [0.5, 0.26], [0.57, 0], [0.5, -0.23], [0.33, -0.41]], dentro = [[0.24, 0.29], [0.37, 0.16], [0.43, 0], [0.37, -0.16], [0.24, -0.29]], y = l => l.map(([a, b]) => [a, Y + b]), l = [];
    for (let i = 0; i < 4; i++) { // orilla clara en cuatro facetas y cuerpo gris con sus perillas
      const f = y([fuera[i], fuera[i + 1]]), d = y([dentro[i], dentro[i + 1]]), sale = k => (f[0][k] + f[1][k] + d[0][k] + d[1][k]) / 4;
      l.push(perfil(M.hueso, 0.13, [f[0], f[1], d[1], d[0]], { bisel: 0.012 }), perfil(i % 3 ? M.piedra : M.sombra, 0.2, [d[0], d[1], [0.1, Y + (i < 2 ? 0.2 - i * 0.2 : -(i - 1) * 0.1)], [0.1, Y + (i < 2 ? 0.2 - i * 0.1 : -(i - 2) * 0.2)]], { bisel: 0.012 }));
      for (const k of [-0.05, 0, 0.05]) { const t = 0.5 + k * 4; l.push(perno(M.hueso, 0.017, 0.155, f[0][1] + (f[1][1] - f[0][1]) * t + (sale(1) - (f[0][1] + f[1][1]) / 2), f[0][0] + (f[1][0] - f[0][0]) * t + (sale(0) - (f[0][0] + f[1][0]) / 2)), perno(M.piedra, 0.016, 0.225, Y + (d[0][1] - Y) * 0.8 + ((d[1][1] - d[0][1]) * 0.8) * t, 0.24 + k)); }
    }
    l.push(tronco(M.piedra, -0.14, 0.14, 0.34, 0.4, 0.3, 0.42, Y), tronco(M.hueso, -0.1, 0.08, 0.4, 0.3, 0.38, 0.3, Y), ...[-0.045, 0.045].map(d => tronco(M.hueso, 0.06, 0.41, 0.3, 0.045, 0.235, 0.03, Y + d)));
    l.push(tronco(M.piedra, -0.56, -0.13, 0.5, 0.52, 0.33, 0.37, Y), tronco(M.sombra, -0.555, -0.13, 0.512, 0.07, 0.342, 0.05, Y), ...[-1, 1].flatMap(d => [tronco(M.hueso, -0.555, -0.13, 0.522, 0.045, 0.352, 0.035, Y + d * 0.03 + d * 0.035), tronco(M.sombra, -0.555, -0.13, 0.508, 0.05, 0.338, 0.035, Y + d * 0.215)]));
    for (let i = 0; i < 6; i++) for (const d of [-1, 1]) l.push(perno(M.piedra, 0.018, 0.375 + 0.028 * i, Y + d * (0.115 + i * 0.006), -0.19 - i * 0.066));
    l.push(tronco(M.hueso, -0.61, -0.55, 0.5, 0.52, 0.56, 0.58, Y), tronco(M.hueso, -0.66, -0.61, 0.36, 0.38, 0.44, 0.46, Y));
    // La rama: dos vueltas de tramos cortos que amarran la cabeza, y el mango con cantos.
    for (const [z, inc] of [[-0.12, 0.05], [0.07, -0.1]]) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, e = 0.4, c = Math.cos(a), s2 = Math.sin(a), r = 1 / Math.max(Math.abs(c) ** 1, Math.abs(s2)) ** 0.55; l.push([M.caoba, new T.CylinderGeometry(0.034, 0.034, 0.078, 8).rotateZ(a).translate(c * 0.225 * r, Y + s2 * 0.25 * r, z + inc * s2 * (1 + e))]); }
    const tramo = (r, y0, y1, z0 = 0, z1 = 0, x = 0) => { const d = new T.Vector3(0, y1 - y0, z1 - z0), h = d.length(); return [M.caoba, new T.CylinderGeometry(r, r, h, 6).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))).translate(x, (y0 + y1) / 2, (z0 + z1) / 2)]; };
    l.push(tramo(0.115, 0.52, 0.68), tramo(0.095, 0.36, 0.56, 0.01, 0), tramo(0.078, 0.02, 0.42, 0, 0.012), tramo(0.066, -0.5, 0.08), tramo(0.078, -0.6, -0.44), tramo(0.072, -0.74, -0.55, -0.13, 0.005), tramo(0.06, -0.84, -0.7, -0.22, -0.11), tramo(0.03, 0.2, 0.62, 0.075, 0.1, 0.05), tramo(0.026, -0.1, 0.3, 0.06, 0.07, -0.03));
    for (const z of [-0.46, -0.24, 0]) l.push(bot(M.piedra, 0, Y + 0.2 + (z < -0.1 ? 0.01 - (z + 0.13) * 0.14 : 0), z));
    return l;
  },
  // A la medida de la minifigura: un poco más ancho que el torso.
  broquel: () => {
    const R = 0.6, z = r => 0.12 * (1 - (r / R) ** 2) + 0.02, anillo = (m, a, b) => [m, new T.LatheGeometry([...Array(5)].map((_, i) => { const r = a + (b - a) * i / 4; return new T.Vector2(r, z(r)); }).reverse(), 72).rotateX(Math.PI / 2)], e = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.075 : 0.19; e[i ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l); } e.closePath();
    return [anillo(M.capR, 0.49, R), anillo(M.capB, 0.36, 0.49), anillo(M.capR, 0.21, 0.36), anillo(M.capA, 0.001, 0.21), [M.capB, new T.ExtrudeGeometry(e, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 2 }).translate(0, 0, 0.128)], aro(M.acero, R, 0.016, 0, 0.02),
      [M.acero, new T.LatheGeometry([...Array(6)].map((_, i) => new T.Vector2(R * i / 5 + 0.001, z(R * i / 5) - 0.03)), 48).rotateX(Math.PI / 2)], ...[-0.14, 0.14].map(x => caja(M.cuero, 0.05, 0.36, 0.04, x, 0, 0.02)), ...[...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2; return [M.capR, boton(10).scale(0.5, 0.5, 0.5).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.55, Math.sin(a) * 0.55, z(0.55))]; })];
  },
  // Guante repulsor y lanzatelarañas: se ponen en la mano y tiran hacia +z.
  telarana: () => [tubo(M.acero, 0.075, -0.12, 0.3, 0.04), tubo(M.capR, 0.09, -0.08, 0.06, 0.04), tubo(M.pavon, 0.04, 0.3, 0.48, 0.04), aro(M.acero, 0.05, 0.014, 0.04, 0.48), pza(M.capB, -0.02, 0.18, 0.09, 0.1, 0.16), bot(M.capB, 0, 0.19, 0.08), tubo(M.hueso, 0.05, -0.04, 0.2, -0.09)],
  repulsor: () => [caja(M.capR, 0.22, 0.22, 0.3, 0, 0.02, 0.02), caja(M.laton, 0.24, 0.07, 0.22, 0, 0.14, 0.02), tubo(M.capR, 0.13, -0.34, -0.12, 0.02), tubo(M.laton, 0.14, -0.16, -0.1, 0.02), aro(M.laton, 0.08, 0.02, 0.02, 0.19), tubo(M.capA, 0.062, 0.17, 0.2, 0.02), ...[-0.075, 0, 0.075].map(x => caja(M.laton, 0.055, 0.07, 0.11, x, 0.11, 0.2)), bot(M.laton, 0, 0.175, 0.02), ...costados(M.laton, 0.02, 0.02, 0.22)],
  // Vuela de plano, con la punta a +z.
  batarang: () => { const s = new T.Shape(), pts = [[0, 0.1], [0.05, 0.17], [0.07, 0.1], [0.2, 0.14], [0.42, 0.02], [0.5, -0.2], [0.36, -0.1], [0.27, -0.17], [0.17, -0.07], [0.08, -0.14], [0, -0.07]]; [...pts, ...pts.slice(1, -1).reverse().map(([a, b]) => [-a, b])].forEach(([a, b], i) => s[i ? "lineTo" : "moveTo"](a, b)); s.closePath(); const g = (d, k, y) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 1 }).scale(k, k, 1).rotateX(Math.PI / 2).translate(0, y, 0); return [[M.noche, g(0.02, 1, 0.01)], [M.acero, g(0.03, 0.45, 0.016)], [M.noche, boton(10).scale(0.6, 0.6, 0.6).translate(0, 0.02, 0.02)]]; },
  pym: () => [[M.pymR, -0.085], [M.pymA, 0.085]].flatMap(([m, x]) => [[m, new T.CylinderGeometry(0.055, 0.055, 0.24, 14).translate(x, 0.12, 0.02)], [M.acero, new T.CylinderGeometry(0.066, 0.066, 0.05, 14).translate(x, 0.265, 0.02)], [M.acero, new T.CylinderGeometry(0.066, 0.066, 0.05, 14).translate(x, -0.02, 0.02)], bot(M.acero, x, 0.29, 0.02)]).concat([caja(M.noche, 0.3, 0.06, 0.07, 0, 0.05, 0.02)]),
  // Empuñadura del sable: sube en +y como el mango del martillo; la hoja la pone arena-sable.js.
  sable: () => [palo(M.acero, BARRA, -0.3, 0.26), ...[-0.14, -0.07, 0, 0.07].map(y => palo(M.goma, BARRA + 0.012, y - 0.022, y + 0.022)), palo(M.pavon, BARRA + 0.025, -0.36, -0.28), bot(M.pavon, 0, -0.36 - BOTON.h, 0), palo(M.pavon, BARRA + 0.03, 0.17, 0.3), palo(M.acero, BARRA + 0.01, 0.3, 0.33), bot(M.laton, BARRA, 0.22, 0, 1), caja(M.goma, 0.05, 0.11, 0.05, 0, 0.08, BARRA)],
  // Lo que usa quien dispara sin arma: en primera persona solo se ve su mano.
  mano: () => [[M.goma, new T.SphereGeometry(0.001, 3, 2)]],
  // Va en la espalda: el frente (con las bolsas) ve a -z y el origen es donde toca la espalda.
  mochila: () => [
    // Tres ladrillos encimados con la tapa de placa y sus botones, bolsas de 1×1 a los lados y el rollo arriba.
    ...[0, 1, 2].map(i => pza(i === 1 ? M.correa : M.lona, -0.34, 0, -0.42 + i * 0.25, 0.25, 0.8)), pza(M.lona, -0.38, 0.01, 0.33, PLACA / 2, 0.84),
    ...[-0.2, 0.2].flatMap(x => [bot(M.lona, x, 0.44, -0.2), caja(M.correa, 0.07, 0.78, 0.035, x, -0.03, -0.36), pza(M.laton, -0.4, -0.35, 0.1, 0.07, 0.11, x)]),
    pza(M.lona, -0.5, -0.34, -0.36, PLACA, 0.5), pza(M.lona, -0.5, -0.34, -0.144, PLACA, 0.5), ...[-0.12, 0.12].map(x => [M.lona, boton(10).rotateX(-Math.PI / 2).translate(x, -0.14, -0.5)]),
    ...[-1, 1].flatMap(d => [pza(M.lona, -0.28, -0.05, -0.36, 0.3, 0.14, d * 0.47), bot(M.lona, d * 0.47, -0.06, -0.165)]),
    [M.correa, new T.CylinderGeometry(0.11, 0.11, 0.86, 16).rotateZ(Math.PI / 2).translate(0, 0.54, -0.18)], ...[-1, 1].map(d => bot(M.lona, d * 0.43, 0.54, -0.18, d)), ...[-0.24, 0.24].map(x => [M.cuero, new T.TorusGeometry(0.115, 0.018, 6, 18).rotateY(Math.PI / 2).translate(x, 0.54, -0.18)]),
  ],
};
export const PIEZAS = { telarana: { boca: 0.55, ojo: 0.28, lejos: 0.35, tira: true }, repulsor: { boca: 0.3, ojo: 0.28, lejos: 0.35, tira: true }, pistola: { boca: 0.75, ojo: 0.28, lejos: 0.35, casquillo: 0.2 }, escopeta: { boca: 1.5, ojo: 0.36, apoyo: 0.8, casquillo: 0.12 }, fusil: { boca: 1.56, ojo: 0.52, apoyo: 0.75, casquillo: 0.16 }, precision: { boca: 2.1, ojo: 0.42, apoyo: 0.8, casquillo: 0.05 }, martillo: { boca: 0.4, ojo: 0.3 }, hacha: { boca: 0.4, ojo: 0.3 }, broquel: { boca: 0.4, ojo: 0.3 }, batarang: { boca: 0.35, ojo: 0.12 }, pym: { boca: 0.2, ojo: 0.2 }, sable: { boca: 0.4, ojo: 0.3 }, mano: { boca: 0.25, ojo: 0.1, lejos: 0.2 }, mochila: {} };

/** Junta geometrías por material: un arma cuesta unas 6 mallas, no 40. */
export function juntar(lista) {
  const por = new Map(); for (const [m, g0] of lista) { const g = g0.index ? g0.toNonIndexed() : g0; if (!por.has(m)) por.set(m, { position: [], normal: [], uv: [] }); const o = por.get(m); for (const k in o) for (const v of g.attributes[k].array) o[k].push(v); }
  return [...por].map(([m, o]) => { const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k], k === "uv" ? 2 : 3)); return new T.Mesh(g, m); });
}
const moldes = {}, telas = new Map();
/** Brazos de primera persona: manga oscura con una franja del color del jugador y mano de minifigura. A la derecha es -x. */
function brazo(tela, mano, codo) {
  const a = new T.Vector3(...mano), b = new T.Vector3(...codo), l = a.distanceTo(b), eje = b.clone().sub(a).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), eje);
  const coloca = (g, d) => g.applyMatrix4(new T.Matrix4().compose(a.clone().addScaledVector(eje, d), q, new T.Vector3(1, 1, 1)));
  return [[M.goma, new T.TorusGeometry(0.1, 0.045, 10, 22, 4.9).rotateZ(-0.9).rotateX(Math.PI / 2).translate(...mano)], [M.goma, coloca(new T.CylinderGeometry(0.055, 0.055, 0.14, 14), 0.16)], [M.poli, coloca(new T.CylinderGeometry(0.105, 0.14, l - 0.2, 18), 0.2 + (l - 0.2) / 2)], [tela, coloca(new T.CylinderGeometry(0.115, 0.122, 0.09, 18), 0.3)]];
}
export function hacerArma(id, color) {
  if (!moldes[id]) { const l = HECHAS[id](), partes = [...new Set(l.map(p => p[2]))]; moldes[id] = partes.map(p => [p, juntar(l.filter(x => x[2] === p))]); }
  const g = new T.Group(); g.userData.mueve = {};
  for (const [parte, mallas] of moldes[id]) { const en = parte ? (g.userData.mueve[parte] = new T.Group()) : g; for (const m of mallas) { const c = m.clone(); c.castShadow = c.receiveShadow = true; en.add(c); } if (en !== g) g.add(en); }
  if (id === "sable") g.add((g.userData.hoja = hoja()));
  if (!telas.has(color)) telas.set(color, std(color, 0.4)); const tela = telas.get(color), manos = new T.Group(), z = PIEZAS[id].apoyo;
  juntar([...brazo(tela, [0, -0.1, -0.06], [-0.3, -0.62, -0.95]), ...(z ? brazo(tela, [0, 0.03, z], [0.62, -0.62, -0.1]) : [])]).forEach(m => manos.add(m)); manos.visible = false; g.add(manos); g.userData.manos = manos; return g;
}
/** Corredera o bomba atrás al disparar y al recargar; el cargador sale y vuelve a entrar mientras se recarga. */
export function anima(g, patea, baja) {
  const { corredera, cargador } = g.userData.mueve || {};
  if (corredera) corredera.position.z = -(patea * 0.16 + baja * 0.14);
  if (cargador) cargador.position.y = -baja * 0.45;
}
/** La rareza se ve en un botón de color en cada costado. */
const gemas = new Map();
export function rareza(g, color) {
  if (g.userData.color === color) return; g.userData.color = color; g.userData.gema?.forEach(m => g.remove(m)); g.userData.gema = null; if (!color) return;
  if (!gemas.has(color)) gemas.set(color, std(color, 0.25, 0.1, { emissive: lin(color), emissiveIntensity: 0.5 }));
  const geo = juntar(costados(gemas.get(color), 0.06, 0.12, ANCHO + 0.03)); g.userData.gema = geo; geo.forEach(m => g.add(m));
}
