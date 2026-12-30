// Gente común de la Arena: minifiguras con las medidas de LDraw (1 LDU = 0.4 mm) y diseño genérico, sin estampados reales.
import { MM, PLASTICO } from "./arena-ladrillo.js";
import { dondeAnda, libre, rutasDe } from "/src/personajes/minijuegos/arena-gente.ts";
const T = window.THREE, PI = Math.PI, U = 0.4 * MM, lin = h => new T.Color(h).convertSRGBToLinear();

const PIELES = ["#f2c531", "#f2c531", "#e0a878", "#b9794c", "#f0c6a0"], ROPA = ["#e0457b", "#2b9db0", "#f0b52e", "#3f8f4b", "#d3402f", "#2c6fb5", "#f2efe6", "#7a4bb0", "#e8702a", "#23262b"], PANTALON = ["#31415f", "#5b4636", "#23262b", "#6b7480", "#2f5d50", "#a08a63"], PELO = ["#2a1b12", "#17130f", "#5a3216", "#8a5a2a", "#6e6e72"];
/** Cómo se ve la persona número `n`: siempre la misma. */
export const quien = n => {
  const e = k => { const s = Math.sin(n * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }, de = (l, k) => l[Math.floor(e(k) * l.length)];
  const q = { piel: de(PIELES, 1), torso: de(ROPA, 2), pierna: de(PANTALON, 3), pelo: de(PELO, 4), peinado: Math.floor(e(5) * 6), falda: e(6) > 0.72, corte: Math.floor(e(7) * 4), detalle: de(ROPA, 8) };
  const oficio = Math.floor(e(9) * 10); // de cada diez, uno de obra y uno de cocina
  if (oficio === 0) Object.assign(q, { peinado: 6, torso: "#e8702a", corte: 1, detalle: "#e9f04a", falda: false }); else if (oficio === 1) Object.assign(q, { peinado: 7, torso: "#f2efe6", corte: 2, detalle: "#d3402f" });
  return q;
};

// ---------- Piezas, en LDU: pies en y = 0, mirando a +z, 96 de cabeza y unas 100 con pelo (2.7 de alto) ----------
/** Contorno (x, y) con grueso `d`, centrado en z. */
const ext = (s, d, r = 1) => new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, r - d / 2);
const poli = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y)); return s; };
const caja = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const cil = (ra, rb, h, x, y, z, n = 14) => new T.CylinderGeometry(ra, rb, h, n).translate(x, y, z);
const bola = (r, x, y, z, a = 1, b = 1, c = 1) => new T.SphereGeometry(r, 12, 8).scale(a, b, c).translate(x, y, z);
const tubo = (a, b, r) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r, r, d.length(), 10).translate(0, d.length() / 2, 0); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))); return g.translate(...a); };
/** Pierna de perfil (z, y): pie un poco salido y arriba redondo sobre el eje de la cadera. */
const pierna_ = () => { const s = poli([[-10, 0], [12, 0], [12, 8], [10, 9], [10, 28]]); s.absarc(0, 28, 10, 0, PI, false); s.lineTo(-10, 0); return ext(s, 19).rotateY(-PI / 2); };
/** Pinza: anillo abierto al frente. */
const pinza = () => { const s = new T.Shape(), a = 0.75; s.absarc(0, 0, 6, a, 2 * PI - a, false); s.absarc(0, 0, 3.6, 2 * PI - a, a, true); return ext(s, 8, 0.8).rotateX(-PI / 2).rotateY(-PI / 2); };
const casquete = (r = 14.4) => new T.SphereGeometry(r, 18, 10, 0, PI * 2, 0, PI * 0.56).scale(1, 0.92, 1.02);

/** Ejes de giro de cada parte. */
export const EJES = { cuerpo: [0, 28, 0], cabeza: [0, 72, 0], brazoI: [-17, 64, 0], brazoD: [17, 64, 0], manoI: [-24, 42, 6], manoD: [24, 42, 6], piernaI: [-10, 28, 0], piernaD: [10, 28, 0] };

/** Las piezas de una persona de pie, en LDU: [parte, geometría, color]. `color` pinta todo igual (estatuas). */
function piezas({ piel, torso, pierna, pelo, peinado = 0, falda = false, corte = 0, detalle = "#f2efe6", color = null }) {
  const l = [], p = (parte, g, c) => l.push([parte, g, color || c]);
  for (const [n, s] of [["piernaI", -1], ["piernaD", 1]]) p(n, pierna_().translate(s * 10, 0, 0), pierna);
  p("cuerpo", caja(40, 8, 20, 0, 36, 0), pierna); p("cuerpo", caja(2, 8, 8, 0, 28, 0), pierna);
  if (falda) p("cuerpo", ext(poli([[-24, 4], [24, 4], [20, 40], [-20, 40]]), 24), pierna);
  p("cuerpo", ext(poli([[-20, 40], [20, 40], [15, 72], [-15, 72]]), 19, 1.5), torso);
  // Cortes de color por piezas: franja, chamarra abierta o peto.
  if (corte === 1) p("cuerpo", ext(poli([[-18.4, 50], [18.4, 50], [17.6, 55], [-17.6, 55]]), 20, 0.4), detalle);
  else if (corte === 2) { p("cuerpo", caja(9, 30, 1, 0, 56, 9.6), detalle); for (const y of [48, 57, 66]) p("cuerpo", bola(1.2, 0, y, 10.2, 1, 1, 0.5), "#c9ced3"); }
  else if (corte === 3) { p("cuerpo", ext(poli([[-19.6, 40], [19.6, 40], [18.6, 47], [-18.6, 47]]), 20, 0.4), pierna); p("cuerpo", caja(20, 14, 1, 0, 54, 9.6), pierna); for (const s of [-1, 1]) p("cuerpo", caja(4, 12, 1, s * 8, 66, 9.6), pierna); }
  for (const [n, m, s] of [["brazoI", "manoI", -1], ["brazoD", "manoD", 1]]) {
    const h = [s * 17, 64, 0], codo = [s * 23, 54, 0], w = [s * 24, 43, 5];
    p(n, bola(6, ...h), torso); p(n, tubo(h, codo, 5.6), torso); p(n, bola(5.6, ...codo), torso); p(n, tubo(codo, w, 5), torso);
    p(m, tubo(w, [s * 24.4, 39, 7.5], 3.2), piel); p(m, pinza().translate(s * 24.6, 35, 10), piel);
  }
  // Cabeza de cilindro con orillas redondas; todos traen pelo o sombrero, que tapa el botón.
  p("cuerpo", cil(6, 6, 3, 0, 72, 0), piel);
  p("cabeza", new T.LatheGeometry([[0, 0], [9, 0], [11.4, 1.6], [12.4, 5], [12.4, 19], [11.4, 22.4], [9, 24], [0, 24]].map(q => new T.Vector2(...q)), 22).translate(0, 72, 0), piel);
  if (!color) { for (const s of [-1, 1]) { p("cabeza", bola(1.6, s * 4.4, 85.5, 12, 1, 1.15, 0.5), "#17130f"); p("cabeza", caja(4, 0.9, 0.8, 0, 0, 0).rotateZ(-s * 0.16).translate(s * 4.5, 89, 12.2), pelo); } p("cabeza", new T.TorusGeometry(4, 0.6, 5, 10, PI * 0.8).rotateZ(PI * 1.1).translate(0, 82.5, 12.3), "#7a2f22"); }
  const h = (g, c) => p("cabeza", g, c);
  if (peinado === 0) { h(casquete().rotateX(-0.3).translate(0, 86, -1), pelo); h(bola(6, 3, 95, 7, 1.3, 0.6, 0.9), pelo); }
  else if (peinado === 1) { h(casquete(14.8).rotateX(-0.36).translate(0, 86, -1), pelo); h(caja(25, 26, 8, 0, 74, -11), pelo); }
  else if (peinado === 2) { h(casquete().rotateX(-0.32).translate(0, 86, -1), pelo); h(bola(7, 0, 99, -6), pelo); }
  else if (peinado === 3) { h(casquete(14.6).translate(0, 87, 0), torso); h(new T.CylinderGeometry(13.4, 13.4, 1.8, 16, 1, false, -PI / 2, PI).scale(1, 1, 1.4).translate(0, 89, 4), torso); }
  else if (peinado === 4) { h(cil(27, 27, 1.8, 0, 91, 0, 24), "#e2c98f"); h(cil(9, 13, 10, 0, 96.5, 0, 20), "#e2c98f"); h(cil(12.6, 13.2, 3, 0, 93, 0, 20), torso); }
  else if (peinado === 5) { h(casquete().rotateX(-0.44).translate(0, 85, -1.5), pelo); for (const s of [-1, 1]) if (!color) h(bola(2.8, s * 2.7, 83.6, 12.4, 1.3, 0.5, 0.5), pelo); }
  else if (peinado === 6) { h(casquete(15).translate(0, 89, 0), "#f2c531"); h(cil(16, 16, 1.6, 0, 89, 0, 20), "#f2c531"); h(caja(3, 2, 26, 0, 102, 0), "#f2c531"); }
  else { h(cil(12.8, 12.8, 9, 0, 97, 0, 20), "#f7f5ef"); h(bola(14, 0, 105, 0, 1, 0.65, 1), "#f7f5ef"); }
  return l;
}
/** Gira una geometría alrededor del eje de su parte. */
const enEje = (g, [x, y, z], rx = 0, rz = 0) => g.translate(-x, -y, -z).rotateX(rx).rotateZ(rz).translate(x, y, z);

/** Persona quieta para hornear en el escenario, de 2.7 de alto. `brazos`: 0 abajo, 1 saluda, 2 atiende. */
export function persona({ brazos = 0, sentada = false, ...aspecto }) {
  return piezas({ ...aspecto, falda: aspecto.falda && !sentada }).map(([parte, g, c]) => {
    const lado = parte.at(-1), pivote = EJES["brazo" + lado];
    if (/^(brazo|mano)/.test(parte)) { if (brazos === 2) enEje(g, pivote, -0.75); else if (brazos === 1 && lado === "D") enEje(g, pivote, 0, 2.4); }
    if (sentada && parte.startsWith("pierna")) enEje(g, EJES[parte], -PI / 2);
    return [parte, g.scale(U, U, U), c];
  });
}

// ---------- Persona articulada ----------
const HUESOS = ["cuerpo", "cabeza", "brazoI", "brazoD", "manoI", "manoD", "piernaI", "piernaD"], PADRE = { cabeza: "cuerpo", brazoI: "cuerpo", brazoD: "cuerpo", manoI: "brazoI", manoD: "brazoD", piernaI: "cuerpo", piernaD: "cuerpo" };
let MAT = null;
/** Todo el cuerpo en una sola malla con huesos: una persona cuesta un dibujo (y otro su sombra). */
function malla(lista) {
  const l = lista.map(([parte, g, c]) => [HUESOS.indexOf(parte), g.index ? g.toNonIndexed() : g, lin(c)]), n = l.reduce((s, x) => s + x[1].attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4); let k = 0;
  for (const [h, g, c] of l) { const m = g.attributes.position.count; P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); for (let i = k; i < k + m; i++) { C.set([c.r, c.g, c.b], i * 3); I[i * 4] = h; W[i * 4] = 1; } k += m; }
  const b = new T.BufferGeometry(); for (const [nombre, a, t] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["skinWeight", W, 4]]) b.setAttribute(nombre, new T.BufferAttribute(a, t)); b.setAttribute("skinIndex", new T.Uint16BufferAttribute(I, 4));
  b.boundingSphere = new T.Sphere(new T.Vector3(0, 1.35, 0), 2.6); // cubre caída y brazos arriba
  MAT ||= new T.MeshStandardMaterial({ ...PLASTICO, vertexColors: true, skinning: true });
  const m = new T.SkinnedMesh(b, MAT), huesos = {};
  for (const h of HUESOS) { const x = new T.Bone(), [a, y, z] = EJES[h], [pa, py, pz] = PADRE[h] ? EJES[PADRE[h]] : [0, 0, 0]; x.position.set((a - pa) * U, (y - py) * U, (z - pz) * U); huesos[h] = x; if (PADRE[h]) huesos[PADRE[h]].add(x); }
  // La raíz va en el suelo para que al caer gire sobre los talones.
  const raiz = new T.Bone(); huesos.cuerpo.position.y = 28 * U; raiz.add(huesos.cuerpo); m.add(raiz); m.updateMatrixWorld(true);
  m.bind(new T.Skeleton([...HUESOS.map(h => huesos[h]), raiz])); m.castShadow = true; return { m, huesos, raiz };
}

/** Poses: mueven los huesos según el tiempo `t` en segundos (en `cae`, desde que empezó a caer). */
const POSES = {
  quieto(h, _, t) { h.cabeza.rotation.y = Math.sin(t * 0.6) * 0.5; },
  camina(h, _, t) { const a = Math.sin(t * 7) * 0.55; h.piernaI.rotation.x = a; h.piernaD.rotation.x = -a; h.brazoI.rotation.x = -a * 0.8; h.brazoD.rotation.x = a * 0.8; h.cuerpo.position.y += Math.abs(a) * 0.05; },
  corre(h, _, t) { const a = Math.sin(t * 12) * 0.95; h.piernaI.rotation.x = a; h.piernaD.rotation.x = -a; h.brazoI.rotation.x = -a - 0.4; h.brazoD.rotation.x = a - 0.4; h.cuerpo.rotation.x = 0.14; h.cuerpo.position.y += Math.abs(a) * 0.09; },
  sentada(h) { h.piernaI.rotation.x = h.piernaD.rotation.x = -PI / 2; h.brazoI.rotation.x = h.brazoD.rotation.x = -0.6; },
  asusta(h, _, t) { h.brazoI.rotation.z = -2.6 + Math.sin(t * 16) * 0.2; h.brazoD.rotation.z = 2.6 + Math.sin(t * 16) * 0.2; h.cabeza.rotation.y = Math.sin(t * 11) * 0.4; h.cuerpo.position.y += Math.abs(Math.sin(t * 9)) * 0.12; },
  platica(h, _, t) { h.brazoD.rotation.x = -0.8 + Math.sin(t * 4) * 0.45; h.manoD.rotation.z = Math.sin(t * 5) * 0.5; h.cabeza.rotation.x = Math.sin(t * 3) * 0.08; h.cabeza.rotation.y = Math.sin(t * 1.3) * 0.25; },
  saluda(h, _, t) { h.brazoD.rotation.z = 2.4 + Math.sin(t * 9) * 0.3; },
  cae(h, raiz, t) { const k = Math.min(1, t * 2.5), q = k * k; raiz.rotation.x = -PI / 2 * q; raiz.position.y = 10 * U * q; h.brazoI.rotation.z = -1.4 * q; h.brazoD.rotation.z = 1.4 * q; h.piernaD.rotation.x = -0.35 * q; },
};

/** La persona de la semilla dada: grupo de 2.7 de alto, pies en y = 0, mirando a +z, con `pose(nombre, t)`. */
export function crearPersona(semilla) {
  const g = new T.Group(), { m, huesos, raiz } = malla(piezas({ ...quien(semilla), falda: false }).map(([parte, geo, c]) => [parte, geo.scale(U, U, U), c]));
  g.add(m);
  g.pose = (nombre, t = 0) => {
    for (const k in huesos) huesos[k].rotation.set(0, 0, 0); huesos.cuerpo.position.y = 28 * U; raiz.rotation.set(0, 0, 0); raiz.position.y = 0;
    POSES[nombre]?.(huesos, raiz, t);
  };
  return g;
}

// ---------- Los que andan por el mapa ----------
/** Transeúntes: caminan, platican, se asustan y corren; si les pegan se caen, se levantan y huyen. Nada de esto cambia la partida. */
export function crearPaseantes(scene) {
  let gente = [], rutas = [], clave = null, ahora = 0;
  const quita = () => { for (const p of gente) { scene.remove(p.g); p.g.children[0].geometry.dispose(); } gente = []; };
  function arma(semilla) {
    quita(); rutas = rutasDe(semilla); clave = semilla;
    gente = rutas.map((_, n) => { const g = crearPersona(n * 5.3 + 2); g.visible = false; scene.add(g); return { g, x: 0, z: 0, ox: 0, oz: 0, susto: 0, de: null, caida: -9 }; });
  }
  /** Algo pasó en (x, z): quien esté a menos de `radio` corre; a menos de `golpe`, además se cae. */
  function espanta(x, z, radio = 16, golpe = 0) {
    for (const p of gente) { const l = Math.hypot(p.x - x, p.z - z); if (l > radio) continue; if (l < golpe && ahora - p.caida > 4) p.caida = ahora; p.susto = ahora + 4 + (p.x * 7 % 1 + 1); p.de = [x, z]; }
  }
  /** Un balazo de `a` a `b`: tumba a quien cruce. */
  function balazo(a, b) {
    const dx = b[0] - a.x, dz = b[1] - a.z, l2 = dx * dx + dz * dz || 1;
    for (const p of gente) { const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)); if (k > 0.05 && Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k) < 0.6 && ahora - p.caida > 4) { p.caida = ahora; p.susto = ahora + 6; p.de = [a.x, a.z]; } }
  }
  /** `t`: hora de la partida en ms. `cuantos` y `lejos` salen de los gráficos. */
  function paso(dt, t, ojo, { semilla, cuantos, lejos, jugadores, autos = [] }) {
    if (cuantos && clave !== semilla) arma(semilla);
    ahora = t / 1000;
    gente.forEach((p, n) => {
      const a = dondeAnda(rutas, n, ahora), asustado = ahora < p.susto, suelo = ahora - p.caida;
      let pose = a.pose, yaw = a.yaw, seg = ahora + n;
      if (suelo < 1.6) { pose = "cae"; seg = suelo < 1.1 ? suelo : (1.6 - suelo) * 0.8; yaw = p.g.rotation.y; }
      else if (asustado && p.de) { // huye de lo que lo asustó, sin atravesar paredes
        const dx = p.x - p.de[0], dz = p.z - p.de[1], l = Math.hypot(dx, dz) || 1, vx = dx / l * 4.6 * dt, vz = dz / l * 4.6 * dt;
        if (Math.hypot(p.ox, p.oz) < 18 && libre(a.x + p.ox + vx, a.z + p.oz + vz)) { p.ox += vx; p.oz += vz; yaw = Math.atan2(dx, dz); pose = "corre"; } else { pose = "asusta"; yaw = Math.atan2(-dx, -dz); }
      } else if (p.ox || p.oz) { // regresa a lo suyo
        const l = Math.hypot(p.ox, p.oz), k = Math.max(0, l - 1.8 * dt) / l; yaw = Math.atan2(-p.ox, -p.oz); pose = "camina"; p.ox *= k; p.oz *= k;
      }
      p.x = a.x + p.ox; p.z = a.z + p.oz;
      // Si alguien lo atropella corriendo, al suelo.
      if (suelo > 4) for (const j of jugadores) if (j.vivo && Math.abs(j.x - p.x) < 1 && Math.abs(j.z - p.z) < 1 && j.y < 1 && Math.hypot(j.vx, j.vz) > 5) { p.caida = ahora; p.susto = ahora + 6; p.de = [j.x, j.z]; }
      for (const [, , , ax, , az, , vx, vz] of autos) { // de un auto que viene se quitan; si los alcanza, al suelo
        const dx = p.x - ax, dz = p.z - az, l = Math.hypot(dx, dz), v = Math.hypot(vx, vz); if (l > 8 || v < 3 || dx * vx + dz * vz <= 0) continue;
        if (l < 2.2 && suelo > 4) { p.caida = ahora; p.susto = ahora + 6; p.de = [ax, az]; } else if (!asustado && Math.abs(dx * vz - dz * vx) / v < 2.2) { p.susto = ahora + 2; p.de = [ax, az]; }
      }
      const d = Math.hypot(p.x - ojo.x, p.z - ojo.z); p.g.visible = n < cuantos && ojo.y < 45 && d < lejos; p.g.children[0].castShadow = d < 25; // la sombra es otro dibujo: solo de cerca
      if (!p.g.visible) return;
      p.g.position.set(p.x, 0, p.z); p.g.rotation.y = yaw; p.g.pose(pose, seg);
    });
  }
  return { paso, espanta, balazo, limpia: () => { clave = null; quita(); }, get gente() { return gente; } };
}
