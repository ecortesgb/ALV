// Efectos de los minijuegos (Elías, 24 dic 2026): ladrillos que saltan, polvo, onda en el piso, rayo y confeti.
// Solo dibujo, con THREE global (r128). Todo va en dos lotes de piezas repetidas: en un celular cuesta dos dibujos por
// cuadro. Corre con el reloj de la escena, así que en pausa se queda quieto.
const col = h => new THREE.Color(h).convertSRGBToLinear();
const MAX = 320, MAX_POLVO = 140;
const entre = (a, b) => a + Math.random() * (b - a);
export const FIESTA = ["#ffd21a", "#e8343a", "#2f7cf0", "#3fd07a", "#ff8a1f", "#ffffff"];

/** Ladrillo con su taco: una sola geometría para poder repetirlo. */
function ladrillo() {
  const partes = [new THREE.BoxGeometry(1, 0.62, 1).toNonIndexed(), new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10).toNonIndexed().translate(0, 0.41, 0)];
  const g = new THREE.BufferGeometry();
  for (const n of ["position", "normal"]) {
    const total = partes.reduce((s, p) => s + p.attributes[n].array.length, 0), a = new Float32Array(total);
    let i = 0; partes.forEach(p => { a.set(p.attributes[n].array, i); i += p.attributes[n].array.length; });
    g.setAttribute(n, new THREE.BufferAttribute(a, 3));
  }
  partes.forEach(p => p.dispose());
  return g;
}

export function crearEfectos(escena, quieto = false) {
  const { scene } = escena;
  const piezas = new THREE.InstancedMesh(ladrillo(), new THREE.MeshStandardMaterial({ roughness: 0.45 }), MAX);
  const polvo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ emissive: 0x3a3a44 }), MAX_POLVO);
  for (const m of [piezas, polvo]) { m.frustumCulled = false; m.setColorAt(0, col("#ffffff")); m.count = 0; scene.add(m); }
  let vivas = [], humo = [], sueltos = [], citas = [], reloj = 0;
  // (setColorAt antes de count = 0: reserva los colores según count.)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  /** Altura del piso donde rebotan las piezas; null = ahí no hay piso (caen). */
  let piso = () => 0;

  function lanzar(x, y, z, o) {
    if (vivas.length >= MAX) vivas.shift();
    vivas.push({ x, y, z, rx: entre(0, 6), ry: entre(0, 6), rz: entre(0, 6), wx: entre(-9, 9), wy: entre(-9, 9), wz: entre(-9, 9), t: 0, c: col(o.color), ...o });
  }
  /** Explosión de ladrillos. colores: los del jugador. fuerza: qué tan lejos vuelan. */
  function romper(x, y, z, { n = 18, colores = FIESTA, fuerza = 1, tam = 0.26 } = {}) {
    for (let i = 0; i < (quieto ? Math.min(6, n) : n); i++) {
      const a = entre(0, Math.PI * 2), v = entre(1.5, 5) * fuerza;
      lanzar(x, y, z, { color: colores[i % colores.length], vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: entre(3, 8.5) * Math.sqrt(fuerza), s: tam * entre(0.7, 1.35), dura: entre(1, 1.7), g: 19, plana: 1, aire: 0.4 });
    }
  }
  /** Bocanada de polvo a ras de piso (saltos, caídas, frenones). */
  function levantar(x, y, z, { n = 8, tam = 0.5, color = "#e9e4f2", ancho = 1 } = {}) {
    if (quieto) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + entre(-0.3, 0.3), v = entre(1.2, 2.6) * ancho;
      if (humo.length >= MAX_POLVO) humo.shift();
      humo.push({ x: x + Math.cos(a) * 0.3 * ancho, y: y + 0.12, z: z + Math.sin(a) * 0.3 * ancho, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: entre(0.3, 1.1), s: tam * entre(0.7, 1.3), t: 0, dura: entre(0.35, 0.65), c: col(color) });
    }
  }
  /** Anillo que se abre en el piso. */
  function onda(x, y, z, { color = "#ffffff", radio = 3, dura = 0.45 } = {}) {
    if (quieto) return;
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: col(color), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.05, z);
    suelto(m, dura, k => { m.scale.setScalar(0.3 + radio * (1 - (1 - k) ** 3)); m.material.opacity = 0.85 * (1 - k); });
  }
  /** Línea de luz entre dos puntos ({x,y,z}). */
  function rayo(a, b, { color = "#ff4854", grueso = 0.14, dura = 0.35 } = {}) {
    const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), l = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(grueso, grueso, l, 8), new THREE.MeshBasicMaterial({ color: col(color), transparent: true, depthWrite: false }));
    m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    suelto(m, dura, k => { m.scale.set(1 - k * 0.8, 1, 1 - k * 0.8); m.material.opacity = 1 - k * k; });
  }
  function suelto(obj, dura, paso) { paso(0); scene.add(obj); sueltos.push({ obj, dura, paso, t: 0 }); }
  function quitar(x) { scene.remove(x.obj); x.obj.geometry.dispose(); x.obj.material.dispose(); }
  /** Confeti de placas que cae sobre un punto, en tandas. */
  function confeti(x, y, z, { ancho = 5, tandas = 5, colores = FIESTA } = {}) {
    for (let k = 0; k < (quieto ? 1 : tandas); k++) despues(k * 0.28, () => {
      for (let i = 0; i < 20; i++) lanzar(x + entre(-ancho, ancho), y + entre(3.5, 6), z + entre(-1.5, 2), { color: colores[i % colores.length], vx: entre(-1, 1), vz: entre(-0.6, 0.6), vy: entre(-1, 1.5), s: entre(0.14, 0.24), dura: entre(2.2, 3.2), g: 5, plana: 0.35, aire: 1.6 });
    });
  }
  const despues = (seg, f) => citas.push({ t: reloj + seg, f });

  function avanzar(dt) {
    if (!dt) return;
    reloj += dt;
    if (citas.length) { const ya = citas.filter(c => c.t <= reloj); citas = citas.filter(c => c.t > reloj); ya.forEach(c => c.f()); }
    vivas = vivas.filter(o => (o.t += dt) < o.dura && o.y > -30);
    vivas.forEach((o, i) => {
      const f = Math.exp(-o.aire * dt);
      o.vx *= f; o.vz *= f; o.vy = (o.vy - o.g * dt) * (o.aire > 1 ? f : 1);
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const suelo = piso(o.x, o.z), r = o.s * 0.4;
      if (suelo !== null && o.y < suelo + r && o.y > suelo - 0.6 && o.vy < 0) { o.y = suelo + r; o.vy *= -0.42; o.vx *= 0.6; o.vz *= 0.6; o.wx *= 0.5; o.wy *= 0.5; o.wz *= 0.5; }
      o.rx += o.wx * dt; o.ry += o.wy * dt; o.rz += o.wz * dt;
      const k = o.s * Math.min(1, (o.dura - o.t) * 4); // al final se encogen en lugar de desaparecer de golpe
      piezas.setMatrixAt(i, m4.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx, o.ry, o.rz)), s.set(k, k * o.plana, k))); piezas.setColorAt(i, o.c);
    });
    humo = humo.filter(o => (o.t += dt) < o.dura);
    humo.forEach((o, i) => {
      const f = Math.exp(-4 * dt), u = o.t / o.dura; o.vx *= f; o.vz *= f;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const k = o.s * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI);
      polvo.setMatrixAt(i, m4.makeScale(k, k * 0.8, k).setPosition(o.x, o.y, o.z)); polvo.setColorAt(i, o.c);
    });
    for (const [m, l] of [[piezas, vivas], [polvo, humo]]) { m.count = l.length; if (l.length) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    sueltos = sueltos.filter(x => { x.t += dt; if (x.t >= x.dura) { quitar(x); return false; } x.paso(x.t / x.dura); return true; });
  }
  function limpiar() { vivas = []; humo = []; citas = []; sueltos.forEach(quitar); sueltos = []; piezas.count = polvo.count = 0; }
  escena.alCuadro(avanzar);
  return { romper, levantar, onda, rayo, confeti, despues, limpiar, set piso(f) { piso = f; }, cuantas: () => [vivas.length, humo.length, sueltos.length] };
}
