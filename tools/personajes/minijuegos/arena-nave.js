// El autobús ALV de la Arena: un set de bloques colgado de un globo. Todo se arma con código. Las reglas de la nave viven en arena.ts.
// Aquí también está la caja de piezas (bloques biselados, botones y uniones) que usan los cofres.
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), ARR = V(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(); // r128: las geometrías no tienen applyQuaternion

/** Junta piezas de cualquier color en una sola geometría: un material de plástico alcanza para todo. */
export function pila() {
  const l = [];
  const p = {
    /** `color`: número en sRGB o un T.Color ya lineal. */
    pon(color, geo) { l.push([color.isColor ? color : new T.Color(color).convertSRGBToLinear(), geo]); return geo; },
    /** Bloque de orillas biseladas, centrado en (x, y, z). */
    bloque(c, x, y, z, w, h, d, r = 0.07) {
      const b = Math.min(r, w / 4, h / 4, d / 4), a = w / 2 - b, k = h / 2 - b, s = new T.Shape();
      s.moveTo(-a, -k); s.lineTo(a, -k); s.lineTo(a, k); s.lineTo(-a, k);
      return p.pon(c, new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 1 }).translate(0, 0, b - d / 2).translate(x, y, z));
    },
    cil: (c, x, y, z, r, h, eje = "y", n = 14, r2 = r) => { const g = new T.CylinderGeometry(r2, r, h, n); if (eje === "x") g.rotateZ(-Math.PI / 2); if (eje === "z") g.rotateX(Math.PI / 2); return p.pon(c, g.translate(x, y, z)); },
    /** Botón de bloque sobre una cara de arriba. */
    boton: (c, x, y, z, r = 0.24, h = 0.16) => p.cil(c, x, y + h / 2, z, r, h, "y", 9),
    /** Filas de botones cada `paso` en un rectángulo. */
    botones(c, x0, x1, z0, z1, y, paso = 0.75, r = 0.22) { const nx = Math.max(1, Math.round((x1 - x0) / paso)), nz = Math.max(1, Math.round((z1 - z0) / paso)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) p.boton(c, x0 + (i + 0.5) * (x1 - x0) / nx, y, z0 + (k + 0.5) * (z1 - z0) / nz, r, r * 0.65); },
    /** Barra redonda entre dos puntos. */
    barra(c, a, b, r = 0.08, n = 7) { const A = V(...a), d = V(...b).sub(A), len = d.length(), g = new T.CylinderGeometry(r, r, len, n).translate(0, len / 2, 0); g.applyMatrix4(M.makeRotationFromQuaternion(Q.setFromUnitVectors(ARR, d.normalize()))); return p.pon(c, g.translate(A.x, A.y, A.z)); },
    geometria() {
      const pos = [], nor = [], tin = [];
      for (const [c, g0] of l) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); tin.push(c.r, c.g, c.b); } g0.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tin, 3)); return g;
    },
  };
  return p;
}
export const plastico = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.08 });
export const luces = () => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

const AZUL = 0x1763d0, AZUL2 = 0x0f4597, NEGRO = 0x1b1e24, GRIS = 0x8b949e, GRIS2 = 0x555d68, AMA = 0xffbd00, TURQ = 0x0aa2dc, BLANCO = 0xe9eef2, ROJO = 0xd8362c, NARANJA = 0xff8a1e, PIEL = 0xf7c94b;

function rueda(p, x, s) {
  p.cil(NEGRO, x, 0, 0, 1.6, 0.95, "x", 28);
  for (const k of [-0.47, 0.47]) p.pon(NEGRO, new T.TorusGeometry(1.33, 0.27, 8, 28).rotateY(Math.PI / 2).translate(x + k, 0, 0));
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, g = new T.BoxGeometry(1.2, 0.16, 0.3).translate(0, 1.6, 0).rotateX(a); p.pon(NEGRO, g.translate(x, 0, 0)); }
  p.cil(AMA, x + s * 0.3, 0, 0, 0.92, 0.75, "x", 22); p.pon(AMA, new T.TorusGeometry(0.78, 0.11, 8, 24).rotateY(Math.PI / 2).translate(x + s * 0.68, 0, 0));
  p.cil(GRIS2, x + s * 0.72, 0, 0, 0.3, 0.3, "x", 12);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.cil(AMA, x + s * 0.74, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.14, 0.14, "x", 10); }
  p.barra(GRIS2, [x - s * 0.5, 0, 0], [x - s * 1.6, 0.55, 0], 0.22); p.barra(GRIS, [x - s * 0.9, 0.2, 0], [x - s * 1.6, 1, 0.5], 0.14);
}

export function crearNave({ scene, col, dibujo }) {
  const nave = new T.Group(); nave.visible = false; scene.add(nave);
  const p = pila(), q = pila(), quemador = pila(); // p: plástico · q: luces fijas · quemador: la luz que respira
  // ---------- Chasis y carrocería ----------
  p.bloque(NEGRO, 0, -2.55, 0.2, 5.6, 0.5, 18);
  p.bloque(AZUL, 0, -1.1, -1.3, 6.8, 2.5, 14.6, 0.14); // faldón
  for (const s of [-1, 1]) {
    for (const [y, h] of [[-1.75, 0.16], [-0.85, 0.16], [0.07, 0.24]]) p.bloque(NEGRO, s * 3.43, y, -1.3, 0.14, h, 14.7, 0.04);
    for (const y of [-1.3, -0.4]) p.bloque(AZUL2, s * 3.42, y, -1.3, 0.08, 0.12, 14.4, 0.02);
    // Banda de ventanas: postes, marcos y pasajeros asomados.
    for (let z = -8.45; z <= 5.9; z += 1.59) { p.bloque(AZUL, s * 3.22, 1.15, z, 0.36, 1.95, 0.3); p.cil(GRIS2, s * 3.42, -0.55, z, 0.09, 0.1, "x", 8); }
    for (const y of [0.3, 1.98]) p.bloque(AZUL, s * 3.22, y, -1.3, 0.38, 0.2, 14.6);
    for (let z = -8.45; z < 5; z += 1.59) p.bloque(NEGRO, s * 3.3, 1.62, z + 0.8, 0.1, 0.09, 1.3, 0.02);
  }
  p.bloque(AZUL, 0, 1.15, -8.5, 6.6, 1.95, 0.3); // tras la última fila
  p.bloque(NEGRO, 0, 0.23, -1.3, 6.3, 0.14, 14.4); // piso de dentro
  p.bloque(NEGRO, 0, 1.15, -1.3, 0.2, 1.7, 14.2); // respaldo: no se ve de lado a lado
  const ROPA = [ROJO, TURQ, 0x8a45d6, 0x3fae4a, NARANJA, 0xe64c93, BLANCO], PELO = [0x3b2418, AMA, 0xe07fb0, 0x14161c, 0xc4532a];
  let n = 0; for (const s of [-1, 1]) for (let z = -7.65; z < 5.5; z += 1.59, n++) {
    if (n % 4 === 2 || (s < 0 && z > 3.6)) continue; // un asiento libre de vez en cuando y el hueco de la puerta
    const x = s * 2.55, ropa = ROPA[(n * 3 + 1) % ROPA.length];
    p.bloque(ropa, x, 0.72, z, 0.62, 0.82, 0.92, 0.1); p.cil(PIEL, x, 1.39, z, 0.33, 0.5); p.cil(PELO[n % PELO.length], x, 1.69, z, 0.36, 0.16); p.boton(PELO[n % PELO.length], x, 1.76, z, 0.17, 0.1);
    for (const k of [-0.11, 0.11]) p.cil(NEGRO, x + s * 0.32, 1.45, z + k, 0.045, 0.04, "x", 6);
  }
  // Puerta (lado derecho, -x): hueco oscuro con sus dos hojas abiertas.
  p.bloque(NEGRO, -3.44, -0.35, 4.55, 0.14, 4.1, 1.75);
  for (const s of [-1, 1]) {
    const zb = 4.55 + s * 0.95, hoja = new T.Group(); hoja.position.set(-3.5, -0.35, zb); hoja.rotation.y = s * 0.85; hoja.updateMatrix();
    for (const [c, x, y, z, w, h, d] of [[AZUL, -0.45, 0, 0, 0.9, 4, 0.16], [NEGRO, -0.45, 0.75, 0, 0.66, 1.9, 0.2], [AMA, -0.82, -0.6, 0, 0.1, 1.1, 0.22]]) { const g = p.bloque(c, x, y, z, w, h, d, 0.04); g.applyMatrix4(hoja.matrix); }
  }
  p.bloque(GRIS, -3.8, -2.55, 4.55, 0.8, 0.22, 1.9); // estribo
  // ---------- Techo ----------
  p.bloque(AZUL, 0, 2.38, -1.25, 7, 0.6, 15, 0.16); p.bloque(AZUL2, 0, 2.82, -1.25, 5.8, 0.34, 14.2, 0.1);
  for (const s of [-1, 1]) { p.botones(AZUL, s * 2.95 - 0.3, s * 2.95 + 0.3, -8.6, 6.1, 2.68, 0.82, 0.21); p.botones(AZUL2, s * 2.3 - 0.35, s * 2.3 + 0.35, -8.1, -4.6, 2.99, 0.75, 0.21); p.bloque(NEGRO, s * 3.52, 2.38, -1.25, 0.08, 0.14, 14.8, 0.02); }
  p.botones(AZUL2, -1.4, 1.4, -8.1, -5.2, 2.99, 0.75, 0.21);
  p.bloque(GRIS2, 0, 3.12, -6.6, 2.4, 0.26, 1.8); p.botones(GRIS, -1.1, 1.1, -7.4, -5.8, 3.25, 0.7, 0.18);
  // ---------- Cabina ----------
  p.bloque(AZUL, 0, -1.1, 6.1, 6.8, 2.5, 0.5, 0.14);
  for (const x of [-3.2, -0.06, 3.2]) p.bloque(NEGRO, x, 1.15, 6.12, x === -0.06 ? 0.16 : 0.34, 1.9, 0.34);
  for (const y of [0.24, 2.05]) p.bloque(NEGRO, 0, y, 6.14, 6.7, 0.22, 0.36);
  for (const x of [-1.6, 1.5]) p.barra(GRIS, [x - 0.5, 0.35, 6.42], [x + 0.55, 1.35, 6.42], 0.05); // limpiaparabrisas
  p.bloque(ROJO, 1.7, 0.75, 4.9, 0.9, 0.8, 0.6, 0.1); p.cil(PIEL, 1.7, 1.42, 4.9, 0.36, 0.52); p.cil(0x3b2418, 1.7, 1.75, 4.9, 0.39, 0.16); p.pon(NEGRO, new T.TorusGeometry(0.42, 0.07, 6, 18).rotateX(-0.9).translate(1.7, 0.85, 5.55)); // chofer y volante
  p.bloque(AZUL2, 0, 2.75, 6.25, 4.2, 0.95, 0.5); // letrero de destino
  for (const s of [-1, 1]) {
    for (const [x, c] of [[2.45, NARANJA], [3.1, ROJO]]) { p.cil(NEGRO, s * x, 2.55, 6.4, 0.32, 0.3, "z", 14); q.cil(c, s * x, 2.55, 6.56, 0.22, 0.12, "z", 14); }
    for (const [x, c] of [[2.45, ROJO], [3.0, ROJO]]) { p.cil(NEGRO, s * x, 2.45, -8.72, 0.3, 0.2, "z"); q.cil(c, s * x, 2.45, -8.84, 0.2, 0.08, "z"); }
    p.barra(NEGRO, [s * 3.35, 0.9, 6.2], [s * 4.15, 1.0, 6.9], 0.09); p.bloque(NEGRO, s * 4.2, 1.0, 6.95, 0.24, 1.05, 0.55, 0.1); p.bloque(GRIS, s * 4.2, 1.0, 6.68, 0.18, 0.85, 0.05, 0.02); // espejos
    q.cil(NARANJA, s * 3.48, -0.4, 5.5, 0.16, 0.1, "x", 10);
  }
  // ---------- Trompa ----------
  p.bloque(AZUL, 0, -1.4, 7.95, 4.9, 1.95, 3.3, 0.2);
  p.pon(AZUL, new T.BoxGeometry(4.6, 0.3, 3.2).rotateX(0.085).translate(0, -0.27, 7.95));
  p.botones(AZUL2, -0.7, 0.7, 6.5, 8.9, -0.14, 0.7, 0.19);
  for (const s of [-1, 1]) { p.bloque(NEGRO, s * 2.48, -0.75, 7.9, 0.1, 0.12, 3.1, 0.02); for (let z = 6.7; z < 8; z += 0.34) p.bloque(NEGRO, s * 2.48, -1.3, z, 0.08, 0.55, 0.14, 0.02); }
  p.bloque(NEGRO, 0, -1.35, 9.68, 3.3, 1.85, 0.3, 0.1);
  for (let y = -2.05; y < -0.6; y += 0.3) p.bloque(GRIS, 0, y, 9.86, 2.7, 0.1, 0.12, 0.03);
  for (const x of [-0.7, 0, 0.7]) p.bloque(GRIS2, x, -1.35, 9.9, 0.1, 1.55, 0.1, 0.02);
  for (const s of [-1, 1]) { p.bloque(GRIS, s * 2.05, -0.95, 9.66, 0.75, 0.75, 0.24, 0.16); q.cil(NARANJA, s * 2.05, -0.95, 9.82, 0.27, 0.14, "z", 16); q.bloque(0xffe9b0, s * 2.05, -1.65, 9.75, 0.55, 0.3, 0.1, 0.05); }
  p.bloque(NEGRO, 0, -2.55, 10, 6.6, 0.72, 0.75, 0.18); for (let x = -2.8; x <= 2.81; x += 0.8) p.cil(GRIS2, x, -2.55, 10.42, 0.15, 0.12, "z", 10);
  p.botones(GRIS2, -3, 3, 9.75, 10.25, -2.19, 0.75, 0.18);
  p.bloque(NEGRO, 0, -2.55, -8.85, 6.6, 0.6, 0.5, 0.14); p.cil(GRIS2, -1.8, -2.55, -9.25, 0.25, 0.5, "z"); // defensa y escape
  p.bloque(GRIS2, 0, -0.45, -8.68, 2.1, 3.1, 0.14); p.bloque(AZUL, 0, -0.45, -8.76, 1.8, 2.85, 0.12); p.bloque(NEGRO, 0, 0.35, -8.84, 1.3, 0.9, 0.08); p.cil(AMA, 0.65, -0.6, -8.86, 0.11, 0.14, "z", 8); // puerta trasera
  // Salpicaderas sobre las llantas.
  const arco = new T.Shape(); arco.absarc(0, 0, 2.35, 0.12, Math.PI - 0.12, false); arco.absarc(0, 0, 1.9, Math.PI - 0.12, 0.12, true);
  const salpica = new T.ExtrudeGeometry(arco, { depth: 1.15, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 14 }).rotateY(-Math.PI / 2).translate(0.575, 0, 0);
  for (const s of [-1, 1]) for (const z of [7.7, -5.4]) p.pon(NEGRO, salpica.clone().translate(s * 3.45, -2.65, z));
  // ---------- Brazos mecánicos ----------
  for (const s of [-1, 1]) for (const [y0, z0, y1, z1] of [[2.85, 3.4, -2.1, 0.9], [2.85, -5.4, -1.9, -8.2]]) {
    const x = s * 3.82, len = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(z1 - z0, y1 - y0), tramo = (c, dx, u, w, h, d, r) => { const g = p.bloque(c, 0, (u - 0.5) * len, 0, w, h, d, r); g.rotateX(a).translate(x + s * dx, (y0 + y1) / 2, (z0 + z1) / 2); };
    tramo(GRIS, 0, 0.5, 0.42, len, 1.4, 0.16); tramo(GRIS2, 0.21, 0.5, 0.1, len * 0.62, 0.55, 0.04);
    tramo(AMA, 0.28, 0.72, 0.1, 1.05, 0.9, 0.04); for (const u of [0.67, 0.77]) tramo(NEGRO, 0.34, u, 0.04, 0.18, 0.9, 0.01);
    for (const [y, z] of [[y0, z0], [y1, z1]]) { p.cil(GRIS2, x, y, z, 0.78, 0.62, "x", 20); p.cil(GRIS, x + s * 0.33, y, z, 0.48, 0.12, "x", 18); p.cil(NEGRO, x + s * 0.42, y, z, 0.2, 0.12, "x", 10); p.cil(GRIS2, s * 3.45, y, z, 0.32, 0.5, "x", 10); }
    q.cil(TURQ, x + s * 0.48, y0, z0, 0.26, 0.1, "x", 16);
  }
  // ---------- Manguera amarilla ----------
  const curva = new T.CatmullRomCurve3([V(2.5, -0.5, 10.2), V(3.05, 1.6, 10.3), V(2.9, 3.9, 9.1), V(2.2, 4.75, 7), V(1.5, 4.3, 5.2), V(1.2, 3.5, 4.4)]);
  p.pon(AMA, new T.TubeGeometry(curva, 60, 0.3, 10));
  for (let i = 0; i <= 34; i++) { const u = i / 34, t = curva.getTangentAt(u), g = new T.TorusGeometry(0.31, 0.085, 6, 14); g.applyMatrix4(M.makeRotationFromQuaternion(Q.setFromUnitVectors(V(0, 0, 1), t))); const a = curva.getPointAt(u); p.pon(0xe8ab0c, g.translate(a.x, a.y, a.z)); }
  p.bloque(NEGRO, 2.5, -0.65, 10.15, 0.75, 0.75, 0.75, 0.16); p.cil(GRIS2, 2.5, -1.4, 10.15, 0.28, 0.7);
  p.bloque(NEGRO, 1.1, 3.4, 3.9, 1.9, 0.85, 1.5, 0.12); p.botones(NEGRO, 0.3, 1.9, 3.3, 4.5, 3.82, 0.6, 0.17); p.cil(AMA, 1.2, 3.55, 4.68, 0.42, 0.3, "z");
  // ---------- Base del globo ----------
  const Z0 = -1.3;
  p.bloque(GRIS, 0, 3.35, Z0, 4.8, 0.75, 5.2, 0.12); p.botones(GRIS, -2.35, 2.35, Z0 - 2.55, Z0 - 1.6, 3.72, 0.72); p.botones(GRIS, -2.35, 2.35, Z0 + 1.6, Z0 + 2.55, 3.72, 0.72);
  p.bloque(GRIS2, 0, 4.0, Z0, 3.6, 0.6, 3, 0.1); p.botones(GRIS2, -1.75, 1.75, Z0 - 1.45, Z0 - 1, 4.3, 0.7, 0.19);
  p.cil(GRIS2, 0, 4.65, Z0, 1.25, 0.7, "y", 18); p.cil(GRIS, 0, 5.1, Z0, 1.45, 0.24, "y", 18);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const abajo = [sx * 2, 3.7, Z0 + sz * 2.2], arriba = [sx * 1.15, 8.25, Z0 + sz * 1.15];
    p.barra(GRIS, abajo, arriba, 0.22); p.cil(GRIS2, ...abajo, 0.38, 0.4); p.cil(GRIS2, ...arriba, 0.34, 0.4);
    p.barra(GRIS2, [sx * 1.6, 5.9, Z0 + sz * 1.65], [-sx * 1.6, 5.9, Z0 + sz * 1.65], 0.09);
  }
  p.cil(GRIS2, 0, 7.75, Z0, 0.95, 0.5, "y", 16); p.cil(GRIS, 0, 8.3, Z0, 1.75, 0.45, "y", 24);
  for (const [x, y, z, r, h] of [[0, 5.75, 0, 0.72, 1.1], [0, 6.75, 0, 0.55, 0.9], [0.55, 6, 0.35, 0.3, 1.3], [-0.6, 6.2, -0.3, 0.26, 1.6], [-0.3, 5.7, 0.62, 0.24, 1], [0.4, 6.3, -0.55, 0.22, 1.4]]) quemador.cil(y > 6.5 ? 0x8ff0ff : 0x1fc4ee, x * 1.3, y, Z0 + z * 1.3, r * 1.3, h, "y", 6);
  quemador.pon(0x63dcf5, new T.ConeGeometry(0.5, 1.1, 6).translate(0, 7.45, Z0));
  for (const s of [-1, 1]) {
    p.bloque(GRIS2, s * 1.55, 4.65, Z0 + 1.15, 0.75, 0.75, 0.9, 0.1); p.boton(GRIS, s * 1.55, 5.02, Z0 + 1.15, 0.22); p.cil(NEGRO, s * 1.55, 4.65, Z0 + 1.66, 0.24, 0.14, "z"); q.cil(TURQ, s * 1.55, 4.65, Z0 + 1.75, 0.13, 0.05, "z");
    p.pon(NEGRO, new T.TubeGeometry(new T.CatmullRomCurve3([V(s * 1.6, 4.4, Z0 - 1.6), V(s * 2.3, 5.4, Z0 - 0.4), V(s * 1.5, 6.6, Z0 + 0.5), V(s * 0.7, 7.7, Z0 + 0.3)]), 20, 0.13, 7));
    p.bloque(GRIS, s * 1.5, 4.55, Z0 - 1.5, 0.9, 0.55, 0.9, 0.08); p.botones(GRIS, s * 1.5 - 0.4, s * 1.5 + 0.4, Z0 - 1.9, Z0 - 1.1, 4.82, 0.4, 0.13);
  }
  // Tanques blancos y antena de plato.
  for (const [y, z] of [[4.55, Z0 + 0.6], [5.75, Z0 - 0.7]]) { p.cil(BLANCO, 2.5, y, z, 0.52, 1.9, "z", 16); p.pon(BLANCO, new T.ConeGeometry(0.52, 0.8, 16).rotateX(-Math.PI / 2).translate(2.5, y, z - 1.35)); p.cil(GRIS2, 2.5, y, z + 0.55, 0.56, 0.2, "z", 16); p.barra(GRIS2, [2.3, y, z], [1.3, y - 0.3, z], 0.14); }
  p.barra(GRIS2, [-2, 3.7, Z0 + 2.2], [-3.1, 6.6, Z0 + 2.9], 0.1); p.pon(GRIS, new T.SphereGeometry(1.05, 18, 6, 0, Math.PI * 2, 0, 0.75).rotateX(Math.PI).translate(0, 1.05, 0).rotateZ(0.35).translate(-3.1, 6.55, Z0 + 2.9)); p.cil(NEGRO, -3.35, 7.05, Z0 + 2.9, 0.09, 0.7, "y", 6);
  // ---------- Globo ----------
  const PERFIL = [[1.6, 8.5], [2.5, 9.4], [4.5, 10.9], [6.2, 12.9], [7.05, 15], [6.85, 17], [5.75, 19], [3.85, 20.5], [1.8, 21.3]].map(([r, y]) => new T.Vector2(r * 0.9, y)), GAJOS = 6;
  const perfil = new T.SplineCurve(PERFIL).getPoints(22);
  for (let i = 0; i < GAJOS; i++) {
    const a = i / GAJOS * Math.PI * 2 + Math.PI / GAJOS;
    p.pon(i % 2 ? BLANCO : 0x35d3e8, new T.LatheGeometry(perfil, 8, a, Math.PI * 2 / GAJOS).translate(0, 0, Z0));
    p.pon(i % 2 ? 0x1f9ec4 : 0xbfc8d0, new T.TubeGeometry(new T.CatmullRomCurve3(perfil.map(v => V(Math.sin(a) * v.x, v.y, Math.cos(a) * v.x + Z0))), 30, 0.1, 5)); // unión entre gajos
  }
  p.cil(GRIS2, 0, 8.55, Z0, 1.85, 0.35, "y", 24);
  p.cil(0x1f9ec4, 0, 21.3, Z0, 2.15, 0.35, "y", 24); p.cil(TURQ, 0, 21.65, Z0, 1.75, 0.45, "y", 24); p.cil(GRIS, 0, 22, Z0, 0.55, 0.3);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.boton(TURQ, Math.sin(a) * 1.2, 21.86, Z0 + Math.cos(a) * 1.2, 0.26, 0.18); }
  // Amarres y cuerdas.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 5.45, z = Z0 + sz * 3.25, y = 15.6;
    p.bloque(GRIS2, x, y, z, 0.8, 1.1, 0.8, 0.14); p.cil(AMA, x + sx * 0.5, y + 0.15, z, 0.3, 0.25, "x"); p.cil(NEGRO, x + sx * 0.2, y - 0.75, z, 0.22, 0.5);
    const amarre = sz > 0 ? [sx * 3.35, 2.75, 5.3] : [sx * 3.35, 2.75, -8];
    p.barra(GRIS2, [x + sx * 0.2, y - 0.9, z], amarre, 0.075); p.cil(GRIS, amarre[0], 2.9, amarre[2], 0.26, 0.45);
  }
  // ---------- Placas ALV ----------
  const tinta = dibujo(512, (g, w) => {
    g.fillStyle = "#0e2b57"; g.fillRect(0, w / 4, w, w / 2); g.strokeStyle = "#57e0ff"; g.lineWidth = 16; g.strokeRect(14, w / 4 + 14, w - 28, w / 2 - 28);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "italic 800 190px 'Barlow Condensed',Impact,sans-serif"; g.fillStyle = "#fff"; g.fillText("ALV", w / 2 - 6, w / 2 + 10);
  });
  const letreros = [], placa = (w, h, x, y, z, gy) => { const g = new T.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.25 + uv.getY(i) * 0.5); letreros.push(g.rotateY(gy).translate(x, y, z)); };
  placa(2.9, 0.82, 0, 2.75, 6.52, 0); placa(2.6, 1.3, 0, 2.4, -8.94, Math.PI);
  for (const s of [1, -1]) placa(2.9, 1.45, s * 3.54, -1.3, -1.5, s * Math.PI / 2); // entre los dos brazos
  const gl = new T.BufferGeometry(); for (const k of ["position", "normal", "uv"]) gl.setAttribute(k, new T.Float32BufferAttribute(letreros.flatMap(g => [...g.attributes[k].array]), k === "uv" ? 2 : 3));
  // ---------- Vidrios ----------
  const vidrios = [], vidrio = (w, h, x, y, z, gy) => vidrios.push(new T.PlaneGeometry(w, h).toNonIndexed().rotateY(gy).translate(x, y, z));
  for (const s of [1, -1]) vidrio(s > 0 ? 14.4 : 12.1, 1.55, s * 3.3, 1.15, s > 0 ? -1.3 : -2.45, s * Math.PI / 2);
  vidrio(6.2, 1.6, 0, 1.15, 6.22, 0);
  const gv = new T.BufferGeometry(); for (const k of ["position", "normal"]) gv.setAttribute(k, new T.Float32BufferAttribute(vidrios.flatMap(g => [...g.attributes[k].array]), 3));
  // ---------- Mallas ----------
  const mat = plastico(), cuerpo = new T.Mesh(p.geometria(), mat); cuerpo.castShadow = cuerpo.receiveShadow = true;
  const fijas = new T.Mesh(q.geometria(), luces()), brasa = new T.Mesh(quemador.geometria(), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.85 }));
  const cristal = new T.Mesh(gv, new T.MeshStandardMaterial({ color: col(0xbfe8ff), roughness: 0.06, metalness: 0.4, transparent: true, opacity: 0.26, depthWrite: false }));
  const letras = new T.Mesh(gl, new T.MeshStandardMaterial({ map: tinta, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }));
  const llantas = [7.7, -5.4].map(z => { const r = pila(); for (const s of [-1, 1]) rueda(r, s * 3.55, s); const m = new T.Mesh(r.geometria(), mat); m.castShadow = true; m.position.set(0, -2.65, z); return m; });
  nave.add(cuerpo, fijas, brasa, cristal, letras, ...llantas);

  // Quien salta sale por la puerta: su figura arranca ahí y en medio segundo alcanza su lugar de verdad.
  const SALIDA = 0.75, PUERTA = V(-4.6, -1.6, 4.55), saliendo = [], d = V(0, 0, 0); let antes = 0;
  const sale = f => saliendo.push({ f, t: 0 });
  /** Mece el autobús, respira el quemador y cuelgan las llantas. */
  function anima(ms) {
    const dt = Math.min(0.05, Math.max(0, (ms - antes) / 1000)); antes = ms;
    for (let i = saliendo.length - 1; i >= 0; i--) {
      const s = saliendo[i]; s.t += dt; const k = s.t / SALIDA; if (k >= 1 || s.f.fuera) { saliendo.splice(i, 1); continue; }
      d.copy(PUERTA).multiplyScalar(1 - k * k * (3 - 2 * k)).x -= Math.sin(k * Math.PI) * 2.6; s.f.grupo.position.add(d.applyEuler(nave.rotation)); // brinca hacia afuera antes de caer s.f.grupo.position.y += Math.sin(k * Math.PI) * 1.2; s.f.grupo.visible = true;
    }
    if (!nave.visible) return;
    nave.position.y += Math.sin(ms / 700) * 0.25; nave.rotation.z = Math.sin(ms / 1100) * 0.03; nave.rotation.x = Math.sin(ms / 1500) * 0.012;
    llantas.forEach((m, i) => { m.position.y = -2.65 + Math.sin(ms / 700 - 1.1 - i * 0.5) * 0.14; m.rotation.x = Math.sin(ms / 900 + i * 2) * 0.09; });
    const r = Math.sin(ms / 260); brasa.scale.set(1, 1 + r * 0.025, 1); brasa.position.y = -r * 0.16; brasa.material.opacity = 0.75 + r * 0.2;
  }
  return { nave, anima, sale };
}
