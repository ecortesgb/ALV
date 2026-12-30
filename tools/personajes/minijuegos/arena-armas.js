// ALV Arena (prototipo): las armas. Piezas con orillas biseladas hechas con código; el cañón apunta a +z y el origen es la empuñadura.
// `boca`: de dónde sale el tiro · `ojo`: altura de la línea de mira (el centro de la pantalla al apuntar en primera persona) · `apoyo`: mano izquierda.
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

const HECHAS = {
  pistola: () => [
    perfil(M.pavon, 0.16, [[-0.14, 0.13], [0.7, 0.13], [0.72, 0.16], [0.72, 0.22], [0.69, 0.245], [-0.13, 0.245], [-0.15, 0.22]]),
    perfil(M.poli, 0.145, [[-0.12, 0.05], [0.24, 0.03], [0.62, 0.05], [0.64, 0.135], [-0.13, 0.135]]),
    perfil(M.poli, 0.14, [[-0.12, 0.09], [0.11, 0.07], [0.05, -0.12], [0.03, -0.33], [-0.17, -0.31], [-0.13, -0.1]]),
    perfil(M.naranja, 0.158, [[-0.09, 0], [0.05, 0], [0, -0.26], [-0.13, -0.25]]), perfil(M.goma, 0.15, [[-0.18, -0.3], [0.05, -0.32], [0.05, -0.36], [-0.19, -0.34]]),
    guarda(M.poli, 0.09, 0.32, -0.09, 0.05), gatillo(0.17, 0.05), tubo(M.acero, 0.036, 0.66, 0.735, 0.19), tubo(M.goma, 0.022, 0.72, 0.738, 0.19), caja(M.naranja, 0.1, 0.05, 0.16, 0, 0.03, 0.5),
    ...[0, 1, 2, 3, 4].map(i => caja(M.goma, 0.166, 0.085, 0.012, 0, 0.19, -0.1 + i * 0.032)), caja(M.acero, 0.03, 0.05, 0.16, -0.07, 0.215, 0.24),
    caja(M.goma, 0.02, 0.05, 0.04, -0.045, 0.255, -0.05), caja(M.goma, 0.02, 0.05, 0.04, 0.045, 0.255, -0.05), caja(M.punto, 0.018, 0.045, 0.03, 0, 0.255, 0.62), perno(M.acero, 0.014, 0.152, 0.09, 0.02), perno(M.acero, 0.014, 0.152, 0.09, 0.3),
  ],
  escopeta: () => [
    tubo(M.pavon, 0.062, 0.2, 1.48, 0.2), tubo(M.goma, 0.04, 1.47, 1.485, 0.2), tubo(M.pavon, 0.052, 0.2, 1.28, 0.075), tubo(M.acero, 0.058, 1.27, 1.31, 0.075), caja(M.acero, 0.15, 0.2, 0.05, 0, 0.14, 1.18),
    perfil(M.acero, 0.17, [[-0.24, 0.05], [-0.1, -0.02], [0.32, -0.02], [0.36, 0.05], [0.36, 0.25], [0.28, 0.275], [-0.18, 0.275], [-0.25, 0.2]]), caja(M.goma, 0.175, 0.07, 0.2, -0.004, 0.17, 0.12),
    perfil(M.madera, 0.19, [[0.56, -0.02], [0.62, -0.05], [1.02, -0.05], [1.08, -0.02], [1.08, 0.12], [1.02, 0.14], [0.62, 0.14], [0.56, 0.12]], { bisel: 0.03 }), ...[0, 1, 2, 3, 4, 5].map(i => caja(M.goma, 0.198, 0.1, 0.016, 0, 0.045, 0.65 + i * 0.068)),
    perfil(M.madera, 0.13, [[-0.22, 0.24], [-0.2, 0.03], [-0.3, -0.12], [-0.38, -0.12], [-0.42, 0], [-0.82, -0.14], [-0.84, 0.14], [-0.4, 0.2]], { bisel: 0.03 }), caja(M.goma, 0.135, 0.29, 0.04, 0, 0, -0.85),
    guarda(M.pavon, -0.14, 0.1, -0.14, 0), gatillo(-0.04, 0.01),
    ...[0, 1, 2, 3].flatMap(i => [[M.rojo, new T.CylinderGeometry(0.032, 0.032, 0.13, 12).translate(0.115, 0.12, -0.1 + i * 0.085)], [M.laton, new T.CylinderGeometry(0.034, 0.034, 0.035, 12).translate(0.115, 0.045, -0.1 + i * 0.085)]]),
    caja(M.pavon, 0.02, 0.05, 1.15, 0, 0.275, 0.85), aro(M.goma, 0.1, 0.013, 0.36, 0.05), caja(M.goma, 0.05, 0.05, 0.05, 0, 0.265, 0.05), tubo(M.goma, 0.01, 1.39, 1.41, 0.31), caja(M.goma, 0.014, 0.06, 0.02, 0, 0.32, 1.4), [M.punto, new T.SphereGeometry(0.02, 10, 8).translate(0, 0.36, 1.4)],
  ],
  fusil: () => [
    perfil(M.poli, 0.17, [[-0.18, 0.13], [0.42, 0.13], [0.46, 0.17], [0.46, 0.27], [0.42, 0.29], [-0.16, 0.29], [-0.2, 0.25]]), perfil(M.pavon, 0.15, [[-0.18, 0.02], [0.05, 0], [0.4, 0], [0.42, 0.14], [-0.18, 0.14]]),
    perfil(M.poli, 0.18, [[0.46, 0.08], [1.02, 0.1], [1.05, 0.13], [1.05, 0.24], [1, 0.28], [0.46, 0.28]], { bisel: 0.035 }), ...[0, 1, 2, 3].flatMap(i => [-1, 1].map(s => caja(M.goma, 0.012, 0.045, 0.075, s * 0.088, 0.185, 0.57 + i * 0.125))), caja(M.azul, 0.186, 0.03, 0.5, 0, 0.115, 0.74),
    tubo(M.acero, 0.03, 1.02, 1.42, 0.185), tubo(M.pavon, 0.046, 1.38, 1.54, 0.185), ...[0, 1, 2].map(i => caja(M.goma, 0.1, 0.025, 0.018, 0, 0.185, 1.42 + i * 0.04)), caja(M.pavon, 0.06, 0.09, 0.07, 0, 0.2, 1.12),
    perfil(M.azul, 0.115, [[0.24, 0.02], [0.4, 0.02], [0.43, -0.14], [0.5, -0.33], [0.36, -0.38], [0.28, -0.18]]), perfil(M.goma, 0.125, [[0.345, -0.345], [0.505, -0.3], [0.52, -0.34], [0.355, -0.395]]),
    perfil(M.goma, 0.13, [[-0.14, 0.04], [0.04, 0.03], [-0.02, -0.12], [-0.06, -0.3], [-0.2, -0.27], [-0.14, -0.1]]), guarda(M.pavon, 0.02, 0.24, -0.11, 0.02), gatillo(0.09, 0.03),
    tubo(M.pavon, 0.045, -0.46, -0.16, 0.2), perfil(M.poli, 0.14, [[-0.36, 0.27], [-0.72, 0.27], [-0.74, -0.06], [-0.64, -0.06], [-0.5, 0.1], [-0.36, 0.12]], { hueco: [[-0.46, 0.17], [-0.63, 0.17], [-0.65, 0.04]] }), caja(M.goma, 0.145, 0.34, 0.035, 0, 0.105, -0.755),
    ...riel(M.pavon, -0.12, 1, 0.3), caja(M.acero, 0.02, 0.05, 0.17, -0.083, 0.215, 0.16), caja(M.pavon, 0.09, 0.07, 0.17, 0, 0.36, 0.25), aro(M.pavon, 0.13, 0.016, 0.52, 0.25), aro(M.goma, 0.13, 0.013, 0.52, 0.29), caja(M.azul, 0.03, 0.035, 0.05, -0.14, 0.52, 0.27), [M.punto, new T.SphereGeometry(0.014, 10, 8).translate(0, 0.52, 0.26)],
    perno(M.acero, 0.016, 0.158, 0.06, -0.1), perno(M.acero, 0.016, 0.158, 0.06, 0.2),
  ],
  precision: () => [
    perfil(M.verde, 0.17, [[-0.28, 0.17], [1, 0.17], [1.06, 0.13], [1.02, 0.06], [0.42, 0], [0.1, -0.02], [-0.1, -0.02], [-0.24, 0.04]], { bisel: 0.025 }),
    perfil(M.verde, 0.15, [[-0.18, 0.17], [-0.06, 0], [-0.16, -0.24], [-0.3, -0.24], [-0.36, -0.12], [-0.8, -0.16], [-0.84, 0.17], [-0.78, 0.2], [-0.42, 0.2]], { hueco: [[-0.26, 0.09], [-0.22, -0.04], [-0.34, -0.03], [-0.46, 0.06]], bisel: 0.028 }), caja(M.goma, 0.155, 0.35, 0.045, 0, 0.01, -0.865), caja(M.goma, 0.12, 0.06, 0.28, 0, 0.225, -0.58),
    perfil(M.pavon, 0.13, [[-0.2, 0.16], [0.52, 0.16], [0.52, 0.25], [0.46, 0.27], [-0.18, 0.27]]), tubo(M.pavon, 0.05, 0.5, 1.1, 0.205, 0, 0.042), tubo(M.pavon, 0.04, 1.08, 1.92, 0.205, 0, 0.034), tubo(M.acero, 0.055, 1.88, 2.09, 0.205), ...[0, 1, 2].map(i => caja(M.goma, 0.118, 0.03, 0.024, 0, 0.205, 1.93 + i * 0.05)),
    [M.acero, new T.CylinderGeometry(0.018, 0.018, 0.2, 10).rotateZ(1.1).translate(-0.14, 0.18, -0.02)], [M.goma, new T.SphereGeometry(0.036, 12, 10).translate(-0.23, 0.135, -0.02)],
    perfil(M.goma, 0.11, [[0.16, 0.02], [0.4, 0.02], [0.4, -0.13], [0.17, -0.11]]), guarda(M.pavon, -0.08, 0.14, -0.12, 0), gatillo(0, 0.01),
    ...riel(M.pavon, -0.16, 0.6, 0.275), tubo(M.pavon, 0.056, -0.1, 0.56, 0.42), tubo(M.pavon, 0.056, 0.52, 0.64, 0.42, 0, 0.092), tubo(M.pavon, 0.092, 0.64, 0.8, 0.42), tubo(M.vidrio, 0.08, 0.795, 0.803, 0.42), tubo(M.pavon, 0.075, -0.22, -0.08, 0.42, 0, 0.056), tubo(M.vidrio, 0.06, -0.224, -0.218, 0.42),
    ...[0.04, 0.42].flatMap(z => [aro(M.acero, 0.06, 0.012, 0.42, z), caja(M.acero, 0.07, 0.09, 0.05, 0, 0.33, z)]), [M.pavon, new T.CylinderGeometry(0.034, 0.034, 0.07, 14).translate(0, 0.505, 0.23)], [M.pavon, new T.CylinderGeometry(0.034, 0.034, 0.07, 14).rotateZ(Math.PI / 2).translate(-0.085, 0.42, 0.23)],
    ...[-1, 1].flatMap(s => [tubo(M.pavon, 0.016, 0.62, 1.04, 0.045, s * 0.07), tubo(M.goma, 0.024, 0.58, 0.63, 0.045, s * 0.07)]), caja(M.pavon, 0.17, 0.05, 0.06, 0, 0.06, 1.02),
  ],
  // De héroe: se toman del mango, que sube en +y; pegan hacia +z. El escudo ve hacia +z.
  martillo: () => [
    perfil(M.uru, 0.44, [[-0.4, 0.62], [-0.32, 0.54], [0.32, 0.54], [0.4, 0.62], [0.4, 0.92], [0.32, 1], [-0.32, 1], [-0.4, 0.92]], { bisel: 0.055 }),
    ...[-0.25, 0.25].map(z => perfil(M.acero, 0.47, [[z - 0.03, 0.55], [z + 0.03, 0.55], [z + 0.03, 0.99], [z - 0.03, 0.99]], { bisel: 0.045 })), ...[-1, 1].map(s => [M.acero, new T.TorusGeometry(0.1, 0.014, 8, 24).rotateY(Math.PI / 2).translate(s * 0.222, 0.77, 0)]),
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
    return l;
  },
  // A la medida de la minifigura: un poco más ancho que el torso.
  broquel: () => {
    const R = 0.6, z = r => 0.12 * (1 - (r / R) ** 2) + 0.02, anillo = (m, a, b) => [m, new T.LatheGeometry([...Array(5)].map((_, i) => { const r = a + (b - a) * i / 4; return new T.Vector2(r, z(r)); }).reverse(), 72).rotateX(Math.PI / 2)], e = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.075 : 0.19; e[i ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l); } e.closePath();
    return [anillo(M.capR, 0.49, R), anillo(M.capB, 0.36, 0.49), anillo(M.capR, 0.21, 0.36), anillo(M.capA, 0.001, 0.21), [M.capB, new T.ExtrudeGeometry(e, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 2 }).translate(0, 0, 0.128)], aro(M.acero, R, 0.016, 0, 0.02),
      [M.acero, new T.LatheGeometry([...Array(6)].map((_, i) => new T.Vector2(R * i / 5 + 0.001, z(R * i / 5) - 0.03)), 48).rotateX(Math.PI / 2)], ...[-0.14, 0.14].map(x => caja(M.cuero, 0.05, 0.36, 0.04, x, 0, 0.02))];
  },
  // Guante repulsor y lanzatelarañas: se ponen en la mano y tiran hacia +z.
  telarana: () => [tubo(M.acero, 0.075, -0.12, 0.3, 0.04), tubo(M.capR, 0.09, -0.08, 0.06, 0.04), tubo(M.pavon, 0.04, 0.3, 0.48, 0.04), aro(M.acero, 0.05, 0.014, 0.04, 0.48), caja(M.capB, 0.07, 0.07, 0.2, 0, 0.13, 0.08), tubo(M.hueso, 0.05, -0.04, 0.2, -0.09)],
  repulsor: () => [caja(M.capR, 0.22, 0.22, 0.3, 0, 0.02, 0.02), caja(M.laton, 0.24, 0.07, 0.22, 0, 0.14, 0.02), tubo(M.capR, 0.13, -0.34, -0.12, 0.02), tubo(M.laton, 0.14, -0.16, -0.1, 0.02), aro(M.laton, 0.08, 0.02, 0.02, 0.19), tubo(M.capA, 0.062, 0.17, 0.2, 0.02), ...[-0.075, 0, 0.075].map(x => caja(M.laton, 0.055, 0.07, 0.11, x, 0.11, 0.2))],
  // Vuela de plano, con la punta a +z.
  batarang: () => { const s = new T.Shape(), pts = [[0, 0.1], [0.05, 0.17], [0.07, 0.1], [0.2, 0.14], [0.42, 0.02], [0.5, -0.2], [0.36, -0.1], [0.27, -0.17], [0.17, -0.07], [0.08, -0.14], [0, -0.07]]; [...pts, ...pts.slice(1, -1).reverse().map(([a, b]) => [-a, b])].forEach(([a, b], i) => s[i ? "lineTo" : "moveTo"](a, b)); s.closePath(); const g = (d, k, y) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 1 }).scale(k, k, 1).rotateX(Math.PI / 2).translate(0, y, 0); return [[M.noche, g(0.02, 1, 0.01)], [M.acero, g(0.03, 0.45, 0.016)]]; },
  pym: () => [[M.pymR, -0.085], [M.pymA, 0.085]].flatMap(([m, x]) => [[m, new T.CylinderGeometry(0.055, 0.055, 0.24, 14).translate(x, 0.12, 0.02)], [M.acero, new T.CylinderGeometry(0.066, 0.066, 0.05, 14).translate(x, 0.265, 0.02)], [M.acero, new T.CylinderGeometry(0.066, 0.066, 0.05, 14).translate(x, -0.02, 0.02)], [M.goma, new T.CylinderGeometry(0.03, 0.03, 0.04, 10).translate(x, 0.305, 0.02)]]).concat([caja(M.noche, 0.3, 0.06, 0.07, 0, 0.05, 0.02)]),
  // Lo que usa quien dispara sin arma: en primera persona solo se ve su mano.
  mano: () => [[M.goma, new T.SphereGeometry(0.001, 3, 2)]],
  // Va en la espalda: el frente (con las bolsas) ve a -z y el origen es donde toca la espalda.
  mochila: () => [
    perfil(M.lona, 0.82, [[0, -0.42], [-0.3, -0.42], [-0.36, -0.36], [-0.36, 0.3], [-0.28, 0.42], [0, 0.42]], { bisel: 0.05 }), perfil(M.correa, 0.86, [[0.01, 0.2], [-0.4, 0.2], [-0.4, 0.27], [-0.3, 0.46], [0.01, 0.46]], { bisel: 0.03 }), perfil(M.lona, 0.52, [[-0.33, -0.34], [-0.5, -0.34], [-0.5, 0.04], [-0.33, 0.1]], { bisel: 0.03 }),
    ...[-1, 1].flatMap(d => [caja(M.correa, 0.07, 0.86, 0.03, d * 0.2, 0, -0.375), caja(M.laton, 0.1, 0.06, 0.04, d * 0.2, 0.13, -0.405), perfil(M.lona, 0.14, [[-0.05, -0.32], [-0.28, -0.32], [-0.28, 0.02], [-0.05, 0.02]], { x: d * 0.46, bisel: 0.03 })]), [M.correa, new T.CylinderGeometry(0.1, 0.1, 0.8, 14).rotateZ(Math.PI / 2).translate(0, 0.53, -0.16)],
  ],
};
export const PIEZAS = { telarana: { boca: 0.55, ojo: 0.28, lejos: 0.35, tira: true }, repulsor: { boca: 0.3, ojo: 0.28, lejos: 0.35, tira: true }, pistola: { boca: 0.75, ojo: 0.28, lejos: 0.35, casquillo: 0.2 }, escopeta: { boca: 1.5, ojo: 0.36, apoyo: 0.8, casquillo: 0.12 }, fusil: { boca: 1.56, ojo: 0.52, apoyo: 0.75, casquillo: 0.16 }, precision: { boca: 2.1, ojo: 0.42, apoyo: 0.8, casquillo: 0.05 }, martillo: { boca: 0.4, ojo: 0.3 }, hacha: { boca: 0.4, ojo: 0.3 }, broquel: { boca: 0.4, ojo: 0.3 }, batarang: { boca: 0.35, ojo: 0.12 }, pym: { boca: 0.2, ojo: 0.2 }, mano: { boca: 0.25, ojo: 0.1, lejos: 0.2 }, mochila: {} };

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
  moldes[id] ||= juntar(HECHAS[id]()); const g = new T.Group(); for (const m of moldes[id]) { const c = m.clone(); c.castShadow = c.receiveShadow = true; g.add(c); }
  if (!telas.has(color)) telas.set(color, std(color, 0.4)); const tela = telas.get(color), manos = new T.Group(), z = PIEZAS[id].apoyo;
  juntar([...brazo(tela, [0, -0.1, -0.06], [-0.3, -0.62, -0.95]), ...(z ? brazo(tela, [0, 0.03, z], [0.62, -0.62, -0.1]) : [])]).forEach(m => manos.add(m)); manos.visible = false; g.add(manos); g.userData.manos = manos; return g;
}
