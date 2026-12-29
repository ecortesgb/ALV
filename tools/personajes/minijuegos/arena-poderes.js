// Lo que se ve y se oye de cada poder de la Arena. Las reglas y la lista están en src/personajes/minijuegos/arena-poderes.ts.
const T = window.THREE, ARR = new T.Vector3(0, 1, 0), A = new T.Vector3(), B = new T.Vector3(), Z = new T.Vector3(0, 0, 1);

export function crearPoderes({ scene, nube, saltan, col, truena, nota }) {
  const brilla = (mas = {}) => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, ...mas });
  // Rayos: un centro blanco y un halo de color. Aros: ondas que se abren. De listas fijas, como los demás efectos.
  const tubo = new T.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2), hoja = new T.RingGeometry(0.78, 1, 56);
  const haces = Array.from({ length: 36 }, () => { const g = new T.Group(), c = new T.Mesh(tubo, brilla()), h = new T.Mesh(tubo, brilla()); c.scale.set(0.35, 0.35, 1); g.add(c, h); g.visible = false; scene.add(g); return { g, c, h, vida: 0, dura: 1, ancho: 1 }; });
  const aros = Array.from({ length: 16 }, () => { const m = new T.Mesh(hoja, brilla({ side: T.DoubleSide })); m.visible = false; scene.add(m); return { m, vida: 0, dura: 1, a: 0, b: 1, espera: 0 }; });
  const luz = new T.PointLight(0xffffff, 0, 16); scene.add(luz); const viajan = [], cuerdas = new Map(); let sigHaz = 0, sigAro = 0;
  function estira(g, a, b) { g.position.copy(a).lerp(b, 0.5); g.lookAt(b); }
  function haz(a, b, color, ancho = 0.12, dura = 0.3) { const x = haces[sigHaz++ % haces.length], l = a.distanceTo(b); estira(x.g, a, b); x.g.scale.set(ancho, ancho, l); x.h.material.color.copy(col(color)).multiplyScalar(1.6); Object.assign(x, { vida: dura, dura, ancho }); x.g.visible = true; }
  function aro(p, hacia, a, b, color, dura = 0.45, espera = 0) { const x = aros[sigAro++ % aros.length]; x.m.position.copy(p); x.m.quaternion.setFromUnitVectors(Z, hacia); x.m.material.color.copy(col(color)).multiplyScalar(1.5); Object.assign(x, { vida: dura, dura, a, b, espera }); x.m.visible = false; }
  const alumbra = (p, color, k = 3) => { luz.position.copy(p); luz.color.copy(col(color)); luz.intensity = k; };
  function explota(p, color, lejos) {
    alumbra(p, color, 6); truena(700, 0.6, 0.7, lejos); aro(A.copy(p).addScaledVector(ARR, 0.15), ARR, 0.4, 5, color, 0.4);
    for (let i = 0; i < 9; i++) { const a = i * 0.7, v = new T.Vector3(Math.cos(a) * 4, 1.5 + (i % 3), Math.sin(a) * 4); nube(p, i % 3 ? "brasa" : "fuego", { v, a: 1.4, b: 2.8, dura: 0.32 + (i % 3) * 0.06, op: 0.85, color }); if (i % 2) nube(p, "humo", { v: v.multiplyScalar(0.6), a: 0.8, b: 3.2, dura: 1.1, op: 0.35, color: 0x5a5450 }); }
    saltan(p, 12, [color, 0x2b2f36, 0xffcf2e], 7, 0.7);
  }
  /** En el momento en que alguien lo usa. `mano`: de dónde sale. `rival`: posiciones de a quién le dio. */
  function lanza(clase, { mano, pies, hasta, color, lejos, rivales }) {
    const alto = A.copy(pies).addScaledVector(ARR, 1.4).clone(); if (clase !== "bomba") alumbra(mano, color, 3);
    if (clase === "rayo") { haz(mano, hasta, color, 0.13, 0.34); truena(5200, 0.3, 0.4, lejos); nota(300, 0.22, 0.1 / (1 + lejos / 9)); nube(mano, "fuego", { a: 1.1, b: 0.3, dura: 0.12, op: 1, color }); nube(hasta, "fuego", { a: 0.6, b: 1.7, dura: 0.25, op: 1, color }); saltan(hasta, 6, color, 4, 0.4); }
    else if (clase === "hielo") { haz(mano, hasta, color, 0.17, 0.4); truena(7000, 0.4, 0.3, lejos); nota(1500, 0.3, 0.07 / (1 + lejos / 9)); for (let i = 0; i < 6; i++) nube(A.copy(mano).lerp(hasta, i / 5), "humo", { a: 0.25, b: 1.1, dura: 0.7, op: 0.4, color: 0xd9f6ff }); saltan(hasta, 8, [0xd9f6ff, color], 4, 0.45); }
    else if (clase === "bomba") { viajan.push({ a: mano.clone(), b: hasta.clone(), t: 0, dura: Math.min(0.32, mano.distanceTo(hasta) / 80), color, lejos }); truena(900, 0.25, 0.35, lejos); }
    else if (clase === "fuerza") { B.copy(hasta).sub(mano).normalize(); for (let i = 0; i < 4; i++) aro(A.copy(mano).addScaledVector(B, 0.6 + i * 2.6), B, 0.3 + i * 0.35, 1.3 + i * 0.75, color, 0.4, i * 0.055); truena(420, 0.5, 0.55, lejos); nota(150, 0.35, 0.12 / (1 + lejos / 9)); }
    else if (clase === "gancho") { haz(mano, hasta, color, 0.045, rivales.length ? 0.7 : 0.15); truena(3800, 0.16, 0.3, lejos); nota(880, 0.12, 0.08 / (1 + lejos / 9)); }
    else if (clase === "onda") { const p = A.copy(pies).addScaledVector(ARR, 0.12).clone(); aro(p, ARR, 0.5, 8, color, 0.5); aro(p, ARR, 0.3, 6, 0xffffff, 0.42, 0.07); truena(330, 0.7, 0.8, lejos); for (let i = 0; i < 12; i++) { const a = i * 0.524; nube(B.set(p.x + Math.cos(a), p.y + 0.2, p.z + Math.sin(a)), "humo", { v: new T.Vector3(Math.cos(a) * 9, 0.8, Math.sin(a) * 9), a: 0.6, b: 2.2, dura: 0.75, op: 0.4, color: 0xcfc6b4 }); } }
    else if (clase === "vuelo") { aro(A.copy(pies).addScaledVector(ARR, 0.15), ARR, 0.3, 2.6, color, 0.4); truena(1300, 0.55, 0.45, lejos); }
    else { aro(alto, ARR, 0.4, 2.4, color, 0.45); nube(alto, "fuego", { a: 0.8, b: 3, dura: 0.3, op: 0.5, color }); const n = { rapido: [520, 780], invisible: [900, 450], escudo: [390, 585], chico: [700, 1050], gigante: [220, 147], llamas: [260, 390] }[clase]; n?.forEach((h, i) => setTimeout(() => nota(h, 0.22, 0.12 / (1 + lejos / 9)), i * 90)); if (clase === "llamas" || clase === "gigante") truena(600, 0.6, 0.5, lejos); }
    for (const r of rivales) if (clase !== "bomba") nube(r, "fuego", { a: 0.7, b: 1.8, dura: 0.22, op: 0.8, color });
  }

  // Lo que se queda puesto: burbuja, silueta, hielo, estela y fuego. Cada figura lo crea la primera vez que lo necesita.
  const bola = new T.SphereGeometry(1, 28, 20), pico = new T.ConeGeometry(0.16, 0.9, 5).translate(0, 0.45, 0), hielo = new T.MeshStandardMaterial({ color: col(0xbfeeff), roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, emissive: col(0x3aa8d8), emissiveIntensity: 0.35 });
  const vidrio = color => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: col(color) }, t: { value: 0 }, k: { value: 1 } },
    vertexShader: "varying vec3 n,v,p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;p=position;gl_Position=projectionMatrix*q;}",
    fragmentShader: "varying vec3 n,v,p;uniform vec3 c;uniform float t,k;void main(){float f=1.-abs(dot(normalize(n),normalize(v))),l=smoothstep(.93,1.,sin(p.y*16.-t*7.));gl_FragColor=vec4(c*1.7,(pow(f,2.4)*.85+l*.12+.04)*k);}" });
  const fantasma = [0.07, 0.3].map(o => new T.MeshBasicMaterial({ color: col(0x9fb4e8), transparent: true, opacity: o, depthWrite: false, skinning: true }));
  function silueta(f, modo) { // 0 normal, 1 casi nada (la ve un rival), 2 tenue (la ve su dueño)
    if (!f.fig || f.silueta === modo || (f.silueta === undefined && !modo)) return; f.silueta = modo;
    f.fig.obj.traverse(o => { if (!o.isMesh) return; o.userData.arenaMat ??= o.material; o.castShadow = !modo; const m = fantasma[modo - 1]; o.material = !modo ? o.userData.arenaMat : Array.isArray(o.userData.arenaMat) ? o.userData.arenaMat.map(() => m) : m; });
  }
  /** Cada cuadro y por jugador. `e`: su estado; `p`: su poder; `suyo`: es el de esta pantalla. */
  function puesto(f, e, p, suyo, dt, t) {
    const si = e.vivo && e.ac > 0, k = p?.clase, color = p?.color, g = f.grupo.position, visible = f.grupo.visible;
    silueta(f, (si && k === "invisible") || (e.vivo && e.oc === 2) ? (suyo ? 2 : 1) : 0); if (f.silueta === 1 && f.arma) f.arma.visible = false;
    if (si && k === "escudo" && !f.burbuja) { f.burbuja = new T.Mesh(bola, vidrio(color)); scene.add(f.burbuja); }
    if (f.burbuja) { f.burbuja.visible = si && k === "escudo" && visible; f.burbuja.position.set(g.x, g.y + (e.al || 2.7) * 0.5, g.z); f.burbuja.scale.setScalar(1.75 + Math.sin(t / 160) * 0.03); f.burbuja.material.uniforms.t.value = t / 1000; f.burbuja.material.uniforms.k.value = (suyo ? 0.45 : 1) * (e.ac < 0.8 ? 0.5 + 0.5 * Math.sin(t / 45) : 1); }
    const frio = e.vivo && e.fr > 0; if (frio && !f.hielo) { f.hielo = new T.Group(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(pico, hielo), a = i * 0.7; m.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); m.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); m.scale.setScalar(0.7 + (i * 7 % 5) * 0.16); m.castShadow = true; f.hielo.add(m); } scene.add(f.hielo); }
    if (f.hielo) { f.hielo.visible = !!frio && visible; f.hielo.position.copy(g); if (frio) f.hielo.scale.setScalar(Math.min(1, e.fr * 2)); }
    // Cuerda del gancho mientras lo lleva.
    let c = cuerdas.get(f); const cuelga = e.vivo && (e.cq || (e.ga && [e.ga[0], e.ga[1] + 1, e.ga[2]])); if (cuelga) { if (!c) { c = new T.Mesh(tubo, brilla({ blending: T.NormalBlending })); scene.add(c); cuerdas.set(f, c); } B.set(cuelga[0], cuelga[1], cuelga[2]); c.material.color.copy(col(e.cq ? (f.cable === "red" ? 0xf2f6ff : 0x20242c) : color)); estira(c, f.boca, B); c.scale.set(0.03, 0.03, f.boca.distanceTo(B)); c.visible = true; } else if (c) c.visible = false;
    if (!si) return; f.estela = (f.estela || 0) + dt; const anda = Math.hypot(e.vx, e.vz) > 3;
    if (k === "rapido" && anda && f.estela > 0.035) { f.estela = 0; for (const h of [0.5, 1.5, 2.3]) nube(A.set(g.x, g.y + h, g.z), "brasa", { a: 0.9, b: 0.2, dura: 0.32, op: suyo ? 0.35 : 0.7, color }); }
    if (k === "vuelo" && !e.piso && f.estela > 0.04) { f.estela = 0; nube(A.set(g.x, g.y + 0.1, g.z), "brasa", { v: B.set(0, -3, 0).clone(), a: 0.9, b: 0.2, dura: 0.34, op: 0.8, color }); }
    if (k === "llamas" && f.estela > 0.035) { f.estela = 0; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = i ? 1 : 0.55; nube(A.set(g.x + Math.cos(a) * r, g.y + 0.2 + Math.random() * 1.9, g.z + Math.sin(a) * r), "brasa", { v: B.set(0, 2.8, 0).clone(), a: 1.15, b: 0.25, dura: 0.45, op: suyo ? 0.5 : 0.9, color }); } if (Math.random() < 0.2) aro(A.copy(g).addScaledVector(ARR, 0.12), ARR, 3.4, 4, color, 0.35); }
  }
  /** Rayo que sigue prendido, de `a` a `b`; sin `a`, se apaga. */
  function continuo(f, a, b, color, dt) {
    if (!a) { if (f.continuo) f.continuo.visible = false; return; }
    if (!f.continuo) { const g = f.continuo = new T.Group(), c = new T.Mesh(tubo, brilla()), h = new T.Mesh(tubo, brilla({ opacity: 0.7, blending: T.NormalBlending })); h.material.color.copy(col(color)).multiplyScalar(1.3); c.scale.set(0.38, 0.38, 1); g.add(c, h); scene.add(g); }
    const l = a.distanceTo(b), w = 0.11 + Math.random() * 0.02; estira(f.continuo, a, b); f.continuo.scale.set(w, w, l); f.continuo.visible = true; if ((f.quemando = (f.quemando || 0) + dt) < 0.05) return; f.quemando = 0;
    nube(b, "fuego", { a: 0.9, b: 1.7, dura: 0.14, op: 0.9, color }); saltan(b, 2, [color, 0xffb347], 5, 0.35); nube(b, "humo", { v: new T.Vector3((Math.random() - 0.5) * 2, 1.4, (Math.random() - 0.5) * 2), a: 0.3, b: 1.3, dura: 0.6, op: 0.25, color: 0x6a625a }); alumbra(b, color, 2.5);
  }
  function quita(f) { silueta(f, 0); for (const m of [f.burbuja, f.hielo, f.continuo, cuerdas.get(f)]) if (m) scene.remove(m); cuerdas.delete(f); }
  function paso(dt) {
    luz.intensity = Math.max(0, luz.intensity - dt * 14);
    for (const x of haces) if (x.vida > 0) { x.vida -= dt; const k = Math.max(0, x.vida / x.dura); x.g.scale.x = x.g.scale.y = x.ancho * (0.35 + 0.65 * k); x.h.material.opacity = 0.6 * k; x.c.material.opacity = Math.min(1, k * 1.6); if (x.vida <= 0) x.g.visible = false; }
    for (const x of aros) if (x.vida > 0) { if (x.espera > 0) { x.espera -= dt; continue; } x.m.visible = true; x.vida -= dt; const k = Math.max(0, x.vida / x.dura); x.m.scale.setScalar(x.b + (x.a - x.b) * k * k); x.m.material.opacity = 0.75 * k; if (x.vida <= 0) x.m.visible = false; }
    for (let i = viajan.length - 1; i >= 0; i--) { const v = viajan[i]; v.t += dt; const k = Math.min(1, v.t / Math.max(0.01, v.dura)); A.copy(v.a).lerp(v.b, k); nube(A, "fuego", { a: 1, b: 0.2, dura: 0.22, op: 1, color: v.color }); alumbra(A, v.color, 3); if (k >= 1) { viajan.splice(i, 1); explota(v.b, v.color, v.lejos); } }
  }
  return { lanza, puesto, continuo, quita, paso, haz, aro };
}
