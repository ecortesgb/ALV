// El martillo de Digno y los brazos que lo cargan. De ladrillos: bloque gris con las esquinas cortadas, mango café con
// aros grises y correa del color del jugador, sobre roca oscura con cristales (referencias de Elías, 24 dic 2026). Las manos lo agarran de verdad: cada cuadro se acomodan hombro, codo y muñeca
// (encima del clip) para que el hueco de las dos manos quede en la línea del mango. En pausa nada se mueve (corre con el dt de la escena).
const lin = c => new THREE.Color(c).convertSRGBToLinear();
const mat = (c, op) => new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.42, metalness: 0.15, ...op });
const caja = new THREE.BoxGeometry(1, 1, 1), tubo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const gris = mat("#a4a9b1", { roughness: 0.38 }), junta = mat("#6d737c", { roughness: 0.8 }), negro = mat("#1b1d22"), roca = mat("#4a4f58", { roughness: 0.75 }), roca2 = mat("#666c77", { roughness: 0.7 });
const cristal = mat("#7fdcf5", { transparent: true, opacity: 0.82, emissive: lin("#2f9fd0"), emissiveIntensity: 0.55, roughness: 0.15 });
/** De quieto en la piedra (ángulo de los brazos hacia abajo) a lo más alto durante la partida. */
const ABAJO = -0.58, ARRIBA = 0.08;
/** El martillo se recarga: la cabeza queda más al frente que las manos, para no tocar las piernas. */
const RECARGA = new THREE.Vector3(0, 1, -0.27).normalize();
const acerca = (a, b, k) => a + (b - a) * k, liso = k => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

/** Hombro de una mano: el último hueso del brazo antes del tronco. */
function hombroDe(mano) {
  let n = mano, i = 0;
  while (n && n.parent && i++ < 6 && !/shoulder|clavic|spine|torso|chest|hips|pelvis/i.test(n.parent.name)) n = n.parent;
  return n && n !== mano ? n : null;
}
function pieza(g, geo, m, [x, y, z], [w, h, d], giroZ = 0) {
  const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.scale.set(w, h, d); p.rotation.z = giroZ; p.castShadow = p.receiveShadow = true; g.add(p); return p;
}

// Las figuras comparten esqueleto: «RightWeapon/LeftWeapon» está en el hueco de la mano y el mango corre por el eje Z.
const HUECO = 0.025, ALTO_MANO = 0.043;

/**
 * Centro y radio del hueco de una mano, medidos en su malla (en coordenadas del hueso, visto a lo largo del mango). No basta con
 * el hueso «Weapon»: en varias figuras (Thor, Sonic, Batman) cae en la pared de la mano y el mango la rompía. null = puño macizo.
 */
function medirHueco(f, mano) {
  const P = [], v = new THREE.Vector3(), propios = new Set([mano, ...mano.children]);
  f.obj.traverse(o => {
    if (!o.isSkinnedMesh || !o.visible) return;
    const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, ix = o.geometry.index, es = new Map();
    const punto = i => { // el vértice i en coordenadas de la mano, o null si es de otra parte del cuerpo
      if (es.has(i)) return es.get(i);
      let k = 0, w = -1; for (let c = 0; c < 4; c++) { const x = sw.array[i * sw.itemSize + c]; if (x > w) { w = x; k = si.array[i * si.itemSize + c]; } }
      let r = null; if (propios.has(o.skeleton.bones[k])) { v.fromBufferAttribute(pos, i); o.boneTransform(i, v); mano.worldToLocal(v.applyMatrix4(o.matrixWorld)); r = [v.x, v.y]; }
      es.set(i, r); return r;
    };
    const n = ix ? ix.count : pos.count;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = [0, 1, 2].map(c => punto(ix ? ix.getX(t + c) : t + c)); if (a.some(x => !x)) continue;
      for (let c = 0; c < 3; c++) { const x = a[c], y = a[(c + 1) % 3], m = Math.max(1, Math.ceil(Math.hypot(x[0] - y[0], x[1] - y[1]) / 0.004)); for (let u = 0; u < m; u++) P.push(x[0] + ((y[0] - x[0]) * u) / m, x[1] + ((y[1] - x[1]) * u) / m); }
    }
  });
  if (P.length < 40) return null;
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); }
  // El círculo vacío más grande que la mano rodea (la C deja un lado abierto).
  let mejor = null; const N = 36, lados = new Uint8Array(24);
  for (let i = 1; i < N; i++) for (let k = 1; k < N; k++) {
    const x = x0 + ((x1 - x0) * i) / N, y = y0 + ((y1 - y0) * k) / N; let d = 9; for (let c = 0; c < P.length; c += 2) { const e = (P[c] - x) ** 2 + (P[c + 1] - y) ** 2; if (e < d) d = e; }
    d = Math.sqrt(d); if (d < 0.004 || (mejor && d <= mejor.r)) continue;
    lados.fill(0); for (let c = 0; c < P.length; c += 2) if (Math.hypot(P[c] - x, P[c + 1] - y) < d * 1.9) lados[Math.floor(((Math.atan2(P[c + 1] - y, P[c] - x) + Math.PI) / (Math.PI * 2)) * 23.99)] = 1;
    if (lados.reduce((a, b) => a + b, 0) >= 15) mejor = { x, y, r: d };
  }
  return mejor;
}

function crearBrazo(f, nombre, signo) {
  const mano = f.hueso(nombre), hombro = mano && hombroDe(mano), codo = mano && mano.parent;
  if (!hombro || !codo || codo === hombro) return null;
  let hueco = mano.children.find(c => /weapon$/i.test(c.name)); const real = medirHueco(f, mano);
  if (!hueco || real) { const z = hueco ? hueco.position.z : 0; hueco = new THREE.Object3D(); hueco.position.set(real ? real.x : 0, real ? real.y : -signo * HUECO, z); mano.add(hueco); }
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const S = V(), E = V(), G = V(), T = V(), u = V(), w = V(), n = V(), q = Q(), qw = Q(), qp = Q(), qI = Q();
  const base = [hombro, codo, mano].map(h => [h, h.quaternion.clone()]);
  const lugar = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
  function girar(h) { // aplica el giro q (en coordenadas del mundo) a un hueso
    h.getWorldQuaternion(qw); h.parent.getWorldQuaternion(qp);
    h.quaternion.copy(qp.invert().multiply(q).multiply(qw)); h.updateMatrixWorld(true);
  }
  function medir() { lugar(hombro, S); lugar(codo, E); lugar(hueco, G); return S.distanceTo(G); }
  return {
    S, G, medir, alcance: () => { medir(); return S.distanceTo(E) + E.distanceTo(G); }, puno: () => mano.getWorldScale(u).x * ALTO_MANO,
    /** Radio del mango que cabe en la mano (0: puño macizo, cabe cualquiera). */ cabe: real ? real.r * mano.getWorldScale(u).x : 0, quitar() { mano.remove(hueco); },
    deBase() { base.forEach(([h, x]) => h.quaternion.copy(x)); hombro.updateMatrixWorld(true); },
    /** Lleva el hueco de la mano a `meta` y pone el mango a lo largo de `eje`. peso 0 = manda el clip. */
    agarrar(meta, eje, peso) {
      if (peso <= 0) { medir(); return; }
      medir(); T.copy(G).lerp(meta, peso);
      for (let v = 0; v < 7; v++) {
        // La mano primero: al girarla se mueve el hueco.
        mano.getWorldQuaternion(qw); u.set(0, 0, 1).applyQuaternion(qw); w.copy(eje); if (u.dot(w) < 0) w.negate();
        q.setFromUnitVectors(u, w); if (peso < 1) q.copy(qI.identity().slerp(q, peso)); girar(mano);
        // El codo se abre o se cierra hasta que el largo alcance.
        medir(); const l1 = S.distanceTo(E), l2 = E.distanceTo(G), d = Math.min((l1 + l2) * 0.998, Math.max(Math.abs(l1 - l2) + 0.02, S.distanceTo(T)));
        u.copy(S).sub(E).normalize(); w.copy(G).sub(E).normalize(); n.crossVectors(u, w);
        if (n.lengthSq() > 1e-6) { q.setFromAxisAngle(n.normalize(), Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))) - u.angleTo(w)); girar(codo); }
        medir(); u.copy(G).sub(S).normalize(); w.copy(T).sub(S).normalize(); q.setFromUnitVectors(u, w); girar(hombro);
      }
      medir();
    },
  };
}

export function crearMartillo(scene, j) {
  const f = j.figura, alto = f.alto(), agarre = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), M = new THREE.Vector3();
  // Firme: el clip se queda en su primer cuadro. Si el cuerpo voltea mientras carga, el mango le atraviesa el pecho.
  f.anim("reposo", { bucle: false, vel: 1e-4, mezcla: 0 }); f.update(0.02); f.obj.updateMatrixWorld(true);
  const der = crearBrazo(f, "mano_der", 1), izq = crearBrazo(f, "mano_izq", -1);
  let dos = !!(der && izq);
  const brazos = dos ? [der, izq] : [];
  const leer = () => { f.obj.updateMatrixWorld(true); brazos.forEach(b => b.medir()); };
  /** Que los hombros miren a la cámara, venga como venga el clip. */
  function alFrente() { leer(); A.copy(izq.S).sub(der.S); f.obj.rotation.y -= Math.atan2(-A.z, A.x); leer(); }
  if (dos) alFrente();
  const largo = dos ? Math.min(der.alcance(), izq.alcance()) * 0.96 : 0, puno = dos ? der.puno() : 0.3, alcance = [largo, largo], listo = [largo, largo];
  // Lo más alto que sube cargando: los puños no pasan del cuello (los gigantes traen la cabeza más abajo que los hombros).
  let arriba = ARRIBA, cabeza = null; f.obj.traverse(o => { if (!cabeza && o.isBone && /head$/i.test(o.name)) cabeza = o; });
  if (dos && cabeza) { cabeza.getWorldPosition(M); arriba = Math.max(ABAJO + 0.2, Math.min(ARRIBA, Math.asin(Math.max(-0.9, Math.min(0.9, (M.y - puno * 1.25 - (der.S.y + izq.S.y) / 2) / largo))))); }
  /** Las dos manos en la misma línea del mango, una encima de la otra. */
  function dosManos(angulo, peso, pesoIzq, tiembla) {
    eje.copy(RECARGA); eje.z -= 0.24 * liso((angulo - ABAJO) / (arriba - ABAJO)); eje.normalize(); // al subir, la cabeza se aleja de la cadera
    if (!dos) { agarre.set(j.x, alto * 0.42 + Math.max(0, angulo - ABAJO) * alto * 0.25, Math.max(0.8, f.ancho() * 0.4)); return; }
    const cx = (der.S.x + izq.S.x) / 2, r = acerca(alcance[0], alcance[1], (angulo - ABAJO) / (arriba - ABAJO));
    agarre.set(cx, (der.S.y + izq.S.y) / 2 + r * Math.sin(angulo) + tiembla, (der.S.z + izq.S.z) / 2 + r * Math.cos(angulo));
    der.agarrar(M.copy(agarre).addScaledVector(eje, puno / 2), eje, peso); izq.agarrar(M.copy(agarre).addScaledVector(eje, -puno / 2), eje, pesoIzq);
  }
  /** Digno: el brazo derecho arriba y hacia afuera, para que ni el mango ni la cabeza del martillo toquen la suya. */
  function enAlto(k, peso) {
    if (!dos) { agarre.y += alto * 0.5 * k; eje.set(0, 1 - 2 * k, 0.01).normalize(); return; }
    // `eje` va de la cabeza del martillo hacia el mango: se da la vuelta por enfrente.
    const g = Math.PI * k, l = largo * (0.85 + 0.12 * k), an = acerca(ABAJO, 1.1, k);
    eje.set(0.36 * k, Math.cos(g), -Math.sin(g) * 0.9 + eje.z * (1 - k) - 0.1 * k).normalize();
    M.set(-0.55 * k, Math.sin(an), Math.cos(an) * (1 - 0.55 * k)).normalize().multiplyScalar(l).add(der.S);
    agarre.lerp(M, liso(k * 2.5)); der.agarrar(agarre, eje, peso); agarre.copy(der.G);
    // El otro brazo, abierto y abajo, con el puño cerrado.
    izq.agarrar(M.set(0.72, -0.62, 0.3).normalize().multiplyScalar(largo * 0.95).add(izq.S), Y, peso * liso(k * 2 - 0.6));
  }
  // Cada figura tiene otros hombros y otro largo de brazo: se acorta la distancia hasta que las dos manos lleguen al mango.
  if (dos) [ABAJO, arriba].forEach((angulo, i) => {
    alcance[0] = alcance[1] = largo;
    for (let v = 0; v < 16; v++) {
      brazos.forEach(b => b.deBase()); alFrente(); dosManos(angulo, 1, 1, 0);
      if (Math.max(der.G.distanceTo(M.copy(agarre).addScaledVector(eje, puno / 2)), izq.G.distanceTo(M.copy(agarre).addScaledVector(eje, -puno / 2))) < 0.02) break;
      alcance[0] = alcance[1] = alcance[0] * 0.96;
    }
    listo[i] = alcance[0];
  });
  alcance.splice(0, 2, ...listo); if (dos) { brazos.forEach(b => b.deBase()); alFrente(); }
  dosManos(ABAJO, 1, 1, 0);
  // Brazos diminutos o casi en el piso (MODOK): el martillo flota enfrente, como si lo moviera con la mente.
  if (dos && agarre.y < 0.6) { dos = false; brazos.forEach(b => b.deBase()); brazos.length = 0; dosManos(ABAJO, 1, 1, 0); }
  // Un gigante carga uno grande, sin que tape a los demás: lo que falte de alto lo pone la piedra.
  const s = Math.min(1.25, agarre.y / 1.4), sube = Math.max(0, agarre.y - 1.3 * s), base = agarre.clone(), azul = mat("#a4a9b1", { roughness: 0.38, emissive: lin("#5fb8ff"), emissiveIntensity: 0 }), color = mat(j.color.base);
  const cabe = brazos.map(b => b.cabe).filter(Boolean), grueso = cabe.length ? Math.max(0.045, Math.min(0.085, (Math.min(...cabe) * 0.93) / s)) : 0.066;
  const g = armarMartillo(s, azul, color, (puno + 0.03) / s, grueso), p = armarPiedra(s, sube); p.position.set(base.x, sube, base.z - 0.89 * s * RECARGA.z);
  scene.add(g, p);

  let meta = 0, h = 0, v = 0, peso = 0, modo = "juego", t = 0, tiembla = 0, reloj = Math.random() * 9, brillo = 0, lean = 0;
  return {
    piedra: p.position, tam: s, libre: false,
    /** Altura de 0 a 100. `digno`: desde ahí ya salió de la piedra. */
    altura(a, digno) { meta = a / 100; if (a >= digno) this.libre = true; },
    /** Jalón: fuerza positiva lo sube de golpe, negativa se le resbala. */
    tiron(k) { v += k > 0 ? k * 1.9 : -1.1; if (k < 0) tiembla = 1; },
    alzar() { modo = "digno"; t = 0; }, soltar() { modo = "suelta"; t = 0; }, cargar(k = 2) { brillo = Math.max(brillo, k); },
    cabeza() { return g.localToWorld(new THREE.Vector3(0, -1.1, 0)); },
    cuadro(dt, fuerza) {
      if (!dt) return;
      reloj += dt; t += dt; tiembla = Math.max(0, tiembla - dt * 2.2);
      const n = Math.ceil(dt / 0.016); // resorte en pasos cortos: con pocos cuadros por segundo no se dispara
      for (let i = 0; i < n; i++) { const d = dt / n; v += ((modo === "suelta" ? 0 : meta) - h) * 95 * d - v * 11 * d; h += v * d; }
      if (h < 0) { h = 0; v = Math.max(0, v); }
      const alza = modo === "digno" ? liso((t - 0.12) / 0.6) : 0;
      peso = modo === "suelta" ? Math.max(0, peso - (t > 0.3 ? dt * 5 : 0)) : Math.min(1, peso + dt * 3);
      lean += ((modo === "juego" ? -0.13 * fuerza + tiembla * 0.12 : 0) - lean) * Math.min(1, dt * 12);
      f.obj.rotation.x = lean;
      // Digno: el poder lo levanta del piso.
      const vuela = modo === "digno" ? liso((t - 0.9) / 0.9) : 0; if (modo !== "juego") f.obj.position.y = vuela * (0.55 + Math.sin(reloj * 2.2) * 0.07);
      const vibra = Math.sin(reloj * 47) * (0.012 * fuerza + 0.05 * tiembla);
      if (dos) { if (modo === "suelta") { f.obj.rotation.y *= Math.exp(-dt * 6); leer(); } else { brazos.forEach(b => b.deBase()); alFrente(); } }
      dosManos(acerca(ABAJO, arriba, h), alza > 0 ? 0 : peso, peso * (1 - liso(alza * 3)), vibra);
      g.userData.correa.visible = alza < 0.3; // en alto, la correa se metía en el antebrazo
      if (alza > 0) enAlto(alza, peso);
      if (modo === "suelta" && t > 0.3) g.position.lerp(base, Math.min(1, dt * 14)); else g.position.copy(agarre);
      g.quaternion.setFromUnitVectors(Y, eje); if (modo === "juego") g.rotateZ(vibra * 0.5);
      brillo = Math.max(modo === "digno" ? 0.7 + Math.sin(reloj * 9) * 0.2 : 0, brillo - dt * 1.6);
      azul.emissiveIntensity = Math.max(brillo, h * 0.35);
    },
    mango: grueso, quitar() { scene.remove(g, p); [der, izq].forEach(b => b && b.quitar()); f.obj.rotation.set(0, 0, 0); f.obj.position.y = 0; azul.dispose(); color.dispose(); },
  };
}

/** Caja con las orillas cortadas, a lo largo de X. En las puntas se angosta `corte`; las otras cuatro aristas, `filo`. */
function cajaCortada(largo, alto, fondo, corte, filo) {
  const anillo = (x, m) => { const h = alto / 2 - m, d = fondo / 2 - m; return [[h, d - filo], [h - filo, d], [filo - h, d], [-h, d - filo], [-h, filo - d], [filo - h, -d], [h - filo, -d], [h, filo - d]].map(([y, z]) => [x, y, z]); };
  const aros = (corte ? [[-largo / 2, corte], [corte - largo / 2, 0], [largo / 2 - corte, 0], [largo / 2, corte]] : [[-largo / 2, 0], [largo / 2, 0]]).map(([x, m]) => anillo(x, m)), P = [];
  for (let a = 0; a + 1 < aros.length; a++) for (let i = 0; i < 8; i++) { const k = (i + 1) % 8, A = aros[a][i], B = aros[a][k], C = aros[a + 1][k], D = aros[a + 1][i]; P.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const [I, F] = [aros[0], aros[aros.length - 1]]; for (let i = 1; i < 7; i++) P.push(...I[0], ...I[i + 1], ...I[i], ...F[0], ...F[i], ...F[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const BLOQUE = cajaCortada(0.36, 0.52, 0.5, 0, 0.045), PUNTA = (() => { // media punta: recta por dentro y cortada por fuera
  const g = cajaCortada(0.76, 0.52, 0.5, 0.09, 0.045), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, Math.max(0, p.getX(i))); g.computeVertexNormals(); return g;
})();
/** Mango de ladrillo: placas cafés con un aro gris cada cuatro y sus juntas. */
let pinta = null;
function mangoMat() {
  if (pinta) return pinta;
  const c = document.createElement("canvas"); c.width = 64; c.height = 512; const x = c.getContext("2d"), n = 40;
  for (let i = 0; i < n; i++) { const y = (i * 512) / n; x.fillStyle = i % 5 === 2 ? "#c4c8ce" : i % 2 ? "#6e3119" : "#74351c"; x.fillRect(0, y, 64, 13); x.fillStyle = "rgba(20,8,4,.55)"; x.fillRect(0, y, 64, 1.4); }
  x.fillStyle = "rgba(20,8,4,.5)"; for (const k of [0, 16, 32, 48]) x.fillRect(k, 0, 1.2, 512);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return (pinta = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.05 }));
}

/** El martillo: el origen es donde lo agarran y la cabeza cuelga hacia abajo. `grueso`: radio del mango. */
export function armarMartillo(s, azul, color, sobra = 0.29, grueso = 0.066) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const punta = Math.max(0.29, sobra), d = grueso * 2; // el mango sale por arriba de las dos manos
  pieza(g, tubo, mangoMat(), [0, (punta - 0.66) / 2, 0], [d, punta + 0.66, d]);
  pieza(g, tubo, gris, [0, punta + 0.02, 0], [d + 0.07, 0.09, d + 0.07]); pieza(g, tubo, junta, [0, punta + 0.075, 0], [d + 0.03, 0.03, d + 0.03]); pieza(g, tubo, negro, [0, punta + 0.1, 0], [0.07, 0.04, 0.07]);
  const correa = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 20), color); correa.position.set(0.03, punta + 0.05, d / 2 + 0.11); correa.rotation.set(0.5, Math.PI / 2, 0, "YXZ"); correa.scale.set(1.2, 0.6, 1.6); correa.castShadow = true; g.add(correa); g.userData.correa = correa;
  // Cabeza: tres bloques con la junta a la vista, placa al frente y tacos en las orillas de arriba.
  pieza(g, caja, junta, [0, -0.89, 0], [0.9, 0.49, 0.47]); pieza(g, BLOQUE, azul, [0, -0.89, 0], [1, 1, 1]);
  for (const l of [-1, 1]) {
    const p = pieza(g, PUNTA, azul, [l * 0.19, -0.89, 0], [1, 1, 1]); if (l < 0) p.rotation.y = Math.PI;
    for (let i = -2; i <= 2; i++) pieza(g, tubo, azul, [l * 0.45, -0.625, i * 0.075], [0.05, 0.025, 0.05]);
  }
  for (const l of [-1, 1]) pieza(g, cajaPlaca, azul, [0, -0.735, l * 0.25], [1, 1, 1]);
  pieza(g, tubo, gris, [0, -0.62, 0], [d + 0.1, 0.05, d + 0.1]);
  return g;
}
const cajaPlaca = (() => { // la muesca de la cara: más ancha arriba que abajo
  const f = new THREE.Shape(); f.moveTo(-0.27, 0.075); f.lineTo(0.27, 0.075); f.lineTo(0.2, -0.05); f.lineTo(-0.2, -0.05); return new THREE.ExtrudeGeometry(f, { depth: 0.024, bevelEnabled: false }).translate(0, 0, -0.012);
})();
/** La roca: placas y ladrillos oscuros alrededor de la cabeza, con cristales azules. sube: pedestal que le falta para llegar a las manos. */
export function armarPiedra(s, sube = 0) {
  const p = new THREE.Group(); p.scale.setScalar(s);
  if (sube > 0.05) pieza(p, caja, roca, [0, -sube / s / 2, 0], [1.9, sube / s, 0.95]);
  const B = [[0, 0.05, 0.02, 1.95, 0.1, 1.05, roca, 0], [-0.7, 0.2, 0.04, 0.4, 0.22, 0.66, roca2, 0.12], [0.7, 0.2, 0, 0.4, 0.22, 0.7, roca, -0.1], [0.05, 0.17, 0.33, 0.86, 0.16, 0.18, roca2, 0], [0, 0.2, -0.32, 0.9, 0.24, 0.16, roca, 0],
    [-0.74, 0.4, -0.02, 0.28, 0.2, 0.42, roca, -0.28], [0.75, 0.37, 0.05, 0.27, 0.16, 0.36, roca2, 0.3], [-0.3, 0.29, 0.34, 0.24, 0.1, 0.16, roca, 0.2]];
  for (const [x, y, z, w, h, d, m, giro] of B) pieza(p, caja, m, [x, y, z], [w, h, d], giro);
  for (const [x, y, z, m] of [[-0.88, 0.12, 0.42, roca], [-0.62, 0.12, 0.46, roca], [0.6, 0.12, 0.46, roca], [0.86, 0.12, 0.44, roca], [0.34, 0.27, 0.33, roca2], [0.1, 0.27, 0.33, roca2]]) pieza(p, tubo, m, [x, y, z], [0.15, 0.06, 0.15]);
  for (const [x, y, z, a, giro] of [[-0.52, 0.2, 0.42, 0.2, 0.35], [0.52, 0.18, 0.44, 0.16, -0.5], [0.9, 0.34, 0.26, 0.22, 0.25], [-0.92, 0.3, 0.24, 0.17, -0.3], [0.62, 0.5, 0.06, 0.15, 0.6]]) { const c = pieza(p, caja, cristal, [x, y, z], [0.07, a, 0.07], giro); c.castShadow = false; }
  return p;
}
