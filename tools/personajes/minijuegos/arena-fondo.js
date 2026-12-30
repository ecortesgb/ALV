// El fondo de El puerto: rascacielos hechos de piezas (cuerpos que se escalonan, placa entre uno y otro y botones en cada azotea). Tres dibujos en total.
const T = window.THREE;
const COLORES = ["#c23b30", "#2c6fb5", "#f0b52e", "#e4e0d6", "#2f9358", "#2b9db0"];
export function crearFondo({ ventanas, azar, lin, medio }) {
  const N = 90, PISOS = 3, grupo = new T.Group(), m = new T.Matrix4(), q = new T.Quaternion(), arriba = new T.Vector3(0, 1, 0), v = () => new T.Vector3();
  const malla = (geo, mat, n) => { const x = new T.InstancedMesh(geo, mat, n); x.frustumCulled = false; grupo.add(x); return x; };
  const cuerpos = malla(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: ventanas[0], emissiveMap: ventanas[1], emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.35 }), N * PISOS);
  const placas = malla(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.3 }), N * PISOS), botones = malla(new T.CylinderGeometry(0.5, 0.5, 1, 10), placas.material, N * PISOS * 4);
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + azar(i, 1) * 0.05, r = medio * 1.42 + 20 + azar(i, 2) * 60, alto = 24 + azar(i, 3) ** 2 * 100 * (0.4 + 0.6 * Math.abs(Math.sin(a * 1.5))), w = 14 + azar(i, 4) * 14, X = Math.cos(a) * r, Z = Math.sin(a) * r, color = lin(COLORES[i % COLORES.length]);
    q.setFromAxisAngle(arriba, -a); let y = -3;
    for (let p = 0; p < PISOS; p++) {
      const h = alto * [0.55, 0.3, 0.15][p], k = w * [1, 0.72, 0.46][p], n = i * PISOS + p;
      cuerpos.setMatrixAt(n, m.compose(v().set(X, y + h / 2, Z), q, v().set(k, h, k))); cuerpos.setColorAt(n, color); y += h;
      placas.setMatrixAt(n, m.compose(v().set(X, y + 0.8, Z), q, v().set(k * 1.08, 1.6, k * 1.08))); placas.setColorAt(n, color);
      for (let b = 0; b < 4; b++) { const d = v().set((b % 2 ? 1 : -1) * k * 0.4, 0, (b < 2 ? 1 : -1) * k * 0.4).applyQuaternion(q); botones.setMatrixAt(n * 4 + b, m.compose(v().set(X + d.x, y + 2.4, Z + d.z), q, v().set(k * 0.16, 1.6, k * 0.16))); botones.setColorAt(n * 4 + b, color); }
    }
  }
  return grupo;
}
