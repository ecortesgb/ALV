/* ============ La figura del selector por niveles ============ */
// Un lienzo transparente a pantalla completa con una sola figura (el fondo y los botones son de la página de arriba).
// Mensajes (mismo origen, {origen:"alv"}): poner {plano, rev, dir, pedestal, color, gesto, quieto, careta}, encuadre {x, y, z},
// activo {si}, base {si}, precarga {lista}, gesto {cual}, poder {id}, girar {v | fijo}, frente.
// Responde {origen:"selector"}: listo, error y puesta {rev, ok, alto, ancho}.
(function () {
  "use strict";
  const enviar = m => { try { if (window.parent !== window) window.parent.postMessage(Object.assign({ origen: "selector" }, m), location.origin); } catch (e) { /* sin ventana */ } };
  const M = window.MotorPersonajes, T = window.THREE;
  if (!M) { enviar({ tipo: "error" }); return; }
  const lienzo = document.getElementById("lienzo"), calma = matchMedia("(prefers-reduced-motion: reduce)");
  let R;
  try { R = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { enviar({ tipo: "error" }); return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const E = new T.Scene(), C = new T.PerspectiveCamera(24, 1, 0.05, 200), blanco = new T.Color("#fff");
  E.add(new T.HemisphereLight(0xdfe8ff, 0x3a3020, 0.7));
  const frente = new T.DirectionalLight(0xffffff, 1.1); frente.position.set(1.2, 2, 2.4);
  const luzA = new T.DirectionalLight(0x9fb8ff, 2), luzB = luzA.clone(); luzA.position.set(-1.5, 1.4, -2); luzB.position.set(1.8, 0.9, -1.6);
  E.add(frente, luzA, luzB);
  { // El estudio que se refleja en el plástico y el cromo.
    const s = new T.Scene(), caja = new T.BoxGeometry(1, 1, 1);
    const p = (c, k, q, z, l) => { const m = new T.Mesh(caja, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: l || T.FrontSide })); m.position.set(...q); m.scale.set(...z); s.add(m); };
    p(0x4a5262, 1, [0, 0, 0], [20, 12, 20], T.BackSide); p(0xffffff, 4, [0, 5.6, 1], [9, 0.2, 4]); p(0xffffff, 3, [-9.6, 1.5, 3], [0.2, 6, 3]); p(0xcfe0ff, 2.4, [9.6, 1.5, -1], [0.2, 6, 4]);
    const pm = new T.PMREMGenerator(R); E.environment = pm.fromScene(s, 0.02).texture; pm.dispose();
  }
  // Base propia (solo donde el escenario no trae pedestal), sombra y polvo.
  const aro = new T.Group(), tapa = new T.Mesh(new T.CylinderGeometry(1, 1.06, 0.09, 64), new T.MeshStandardMaterial({ color: 0x14161f, roughness: 0.35, metalness: 0.6 }));
  tapa.position.y = -0.046;
  const luz = new T.Mesh(new T.TorusGeometry(1.01, 0.018, 10, 80), new T.MeshBasicMaterial({ color: 0xffffff })); luz.rotation.x = Math.PI / 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d"), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "#000c"); gr.addColorStop(1, "#0000"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const sombra = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.003;
  aro.add(tapa, luz, sombra); aro.visible = false; E.add(aro);
  const N = 46, P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.5) * 1.5; P[i * 3 + 1] = Math.random() * 0.7; P[i * 3 + 2] = -0.15 - Math.random() * 0.6; }
  const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(P, 3));
  const polvo = new T.Points(G, new T.PointsMaterial({ size: 0.04, transparent: true, opacity: 0.7, color: 0xffffff, depthWrite: false, blending: T.AdditiveBlending })); polvo.visible = false; E.add(polvo);

  let actual = null, turno = 0, activo = false, antes = 0, giro = 0, vel = 0, nace = 1, sube = 0, salen = [], alto = 2.7, ancho = 2.7;
  const meta = { x: 0, y: 0, z: 1 }, cam = { x: 0, y: 0, z: 1 };

  function ajusta() { const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; }
  new ResizeObserver(ajusta).observe(lienzo); ajusta();
  // La misma cuenta está en src/personajes/niveles/visor.ts (sueloEn): si cambia una, cambia la otra.
  function encuadra(k) {
    for (const q of ["x", "y", "z"]) cam[q] += (meta[q] - cam[q]) * k;
    const W = lienzo.clientWidth, H = lienzo.clientHeight, t = 0.21256, libre = 1 - Math.abs(cam.x) * 1.1;
    const d = Math.max(alto * 1.5 / 2 / t, ancho * 1.12 / 2 / t / Math.max(0.2, C.aspect * libre)) * cam.z, y = alto * (0.44 + (1 - cam.z) * 0.75);
    C.position.set(0, y + alto * 0.12, d); C.lookAt(0, y, 0); if (W && H) C.setViewOffset(W, H, -cam.x * W, -cam.y * H, W, H);
  }
  /* Mide la figura ya posada, en una imagen de 96 px: así caben igual un niño, un Hulk o alguien con alas. */
  const medidas = new Map(); let rt, orto;
  function mide(obj, clave, escala) {
    if (medidas.has(clave)) return medidas.get(clave);
    const n = 96, L = 1.5 * escala;
    rt = rt || new T.WebGLRenderTarget(n, n); orto = new T.OrthographicCamera(-L / 2, L / 2, L, 0, 0.01, 12 * escala); orto.position.set(0, 0, 4 * escala);
    const v = [aro.visible, polvo.visible, obj.position.y, obj.scale.x, obj.rotation.y, obj.userData.piso];
    aro.visible = polvo.visible = false; salen.forEach(s => { s.o.visible = false; }); obj.position.y = v[5]; obj.scale.setScalar(escala); obj.rotation.y = 0;
    R.setRenderTarget(rt); R.clear(); R.render(E, orto); const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, px); R.setRenderTarget(null);
    aro.visible = v[0]; polvo.visible = v[1]; salen.forEach(s => { s.o.visible = true; }); obj.position.y = v[2]; obj.scale.setScalar(v[3]); obj.rotation.y = v[4];
    let t = 0, a = n, b = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3] > 60) { t = y; if (x < a) a = x; if (x > b) b = x; }
    const m = t ? { alto: (t + 1) / n * L, ancho: 2 * Math.max(Math.abs(a / n - 0.5), Math.abs((b + 1) / n - 0.5)) * L } : { alto: 0.4 * escala, ancho: 0.4 * escala };
    medidas.set(clave, m); return m;
  }
  /* Careta de Iron Man: gira sobre su bisagra (la misma definición de src/personajes/formas.ts). */
  function careta(obj) {
    const l = [], B = [0, 0.01, -0.01];
    obj.traverse(x => { if (x.isMesh && /HEARTBREAKERHELMET[ _]20000[6-9]/.test(x.userData.name || x.name)) l.push(x); });
    if (!l[0]) return null;
    const piv = new T.Group(); piv.position.set(...B); l[0].parent.add(piv);
    for (const x of l) { x.position.x -= B[0]; x.position.y -= B[1]; x.position.z -= B[2]; piv.add(x); }
    return { piv, k: 0, abre: false };
  }
  /* Memoria corta: se guardan los últimos 10 modelos; los demás se vuelven a pedir. */
  const usados = new Map();
  function anota(url) {
    usados.delete(url); usados.set(url, 1);
    for (const u of [...usados.keys()]) {
      if (usados.size <= 10) return;
      if (actual && (actual.plano.glb === u || (actual.plano.piezas || []).some(z => z.glb === u))) continue;
      usados.delete(u); const p = M.cache.get(u); if (!p) continue; M.cache.delete(u);
      p.then(m => m.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(x => { for (const t of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"]) if (x[t]) x[t].dispose(); x.dispose(); }); } })).catch(() => {});
    }
  }
  const dibuja = () => R.render(E, C);

  async function poner(d) {
    const yo = ++turno, pl = d.plano, misma = d.quieto && actual && actual.plano.glb === pl.glb;
    if (misma && JSON.stringify(actual.plano) === JSON.stringify(pl)) { // solo la careta
      if (actual.careta) actual.careta.abre = !!d.careta;
      enviar({ tipo: "puesta", rev: d.rev, ok: true, alto, ancho }); return;
    }
    let p; try { p = await M.crear(pl); } catch (e) { enviar({ tipo: "puesta", rev: d.rev, ok: false }); return; }
    if (yo !== turno) { p.quitar(); enviar({ tipo: "puesta", rev: d.rev, ok: false }); return; }
    salen.forEach(s => s.p.quitar()); salen = [];
    sube = misma || calma.matches || document.hidden ? 0 : d.dir || 0;
    if (actual) { if (sube) salen.push({ p: actual.p, o: actual.p.obj, y0: actual.p.obj.position.y, k: 0, d: sube, a: alto }); else actual.p.quitar(); }
    const obj = p.obj, escala = pl.escala || 1, giroAntes = misma ? actual.p.obj.rotation.y : -0.5; obj.userData.piso = obj.position.y;
    actual = { p, plano: pl, escala, careta: d.careta === undefined ? null : careta(obj) }; if (actual.careta) actual.careta.abre = !!d.careta;
    E.add(obj); anota(pl.glb); p.update(0);
    const m = mide(obj, pl.glb + JSON.stringify(pl.piezas || []), escala); alto = m.alto; ancho = Math.min(m.ancho, alto * 1.7);
    const col = new T.Color(d.color || "#ffd23f"); luzA.color.copy(col).lerp(blanco, 0.35); luzB.color.copy(luzA.color); luz.material.color.copy(col).lerp(blanco, 0.25); polvo.material.color.copy(luzA.color);
    aro.scale.setScalar(Math.min(alto * 0.62, Math.max(alto * 0.4, ancho * 0.42))); aro.visible = polvo.visible = true; polvo.scale.setScalar(escala); tapa.visible = luz.visible = !d.pedestal;
    if (!misma) { giro = 0; vel = 0; nace = calma.matches || document.hidden ? 1 : 0; }
    obj.rotation.y = document.hidden ? giro : giroAntes; if (sube) obj.position.y = obj.userData.piso - sube * alto * 2;
    if (d.gesto) p.tocar(d.gesto); p.update(0); encuadra(document.hidden ? 1 : 0.12); dibuja();
    enviar({ tipo: "puesta", rev: d.rev, ok: true, alto, ancho });
    // Poder que sale solo al elegir la figura (poderes.ts `alElegir`), ya que terminó de entrar.
    const solo = !misma && !calma.matches && (pl.poderes || []).find(x => x && x.alElegir);
    if (solo) setTimeout(() => { if (yo === turno && activo && !document.hidden) poder(solo.id); }, 650);
  }

  function poder(id) {
    const a = actual, pd = a && [].concat(a.plano.poderes || [], a.plano.movs || []).find(x => x && x.id === id); if (!pd || !a.p.tocarExt) return;
    a.p.tocarExt(pd.glb, pd.clip, { hasta: Number(pd.hasta) || 0, bucle: Number(pd.bucle) || 0, fijo: (a.plano.movs || []).includes(pd) }).then(dura => {
      if (dura && actual === a && window.EfectosALV) (pd.efectos || []).slice(0, 3).forEach(x => window.EfectosALV.lanzar(E, { obj: a.p.obj, hueso: a.p.hueso }, x, { camara: C }));
    });
  }
  addEventListener("message", e => {
    const d = e.data; if (e.origin !== location.origin || e.source !== window.parent || !d || d.origen !== "alv") return;
    if (d.tipo === "poner" && d.plano && typeof d.plano.glb === "string") poner(d);
    else if (d.tipo === "encuadre") { meta.x = +d.x || 0; meta.y = +d.y || 0; meta.z = +d.z || 1; if (document.hidden) { encuadra(1); if (actual) dibuja(); } }
    else if (d.tipo === "activo") activo = !!d.si;
    else if (d.tipo === "base") tapa.visible = luz.visible = !!d.si;
    else if (d.tipo === "precarga" && Array.isArray(d.lista)) d.lista.slice(0, 6).forEach(x => M.bajar(x.glb, x.carga).then(() => anota(x.glb)).catch(() => {}));
    else if (d.tipo === "gesto" && actual) actual.p.tocar(d.cual, { otra: true });
    else if (d.tipo === "poder") poder(d.id);
    else if (d.tipo === "girar") { if (typeof d.fijo === "number") giro += d.fijo; if (typeof d.v === "number") vel += d.v; }
    else if (d.tipo === "frente") { giro = Math.round(giro / (Math.PI * 2)) * Math.PI * 2; vel = 0; }
  });

  function cuadro(t) {
    requestAnimationFrame(cuadro);
    const d = Math.max(0, Math.min(0.05, (t - antes) / 1000)); antes = t;
    if (!actual || !activo || !lienzo.clientWidth) return;
    const o = actual.p.obj, k = 1 - Math.pow(1 - 0.12, d * 60);
    actual.p.update(d); giro += vel * d * 60; vel *= Math.pow(0.9, d * 60); o.rotation.y += (giro - o.rotation.y) * (1 - Math.pow(0.8, d * 60));
    if (nace < 1) {
      nace = Math.min(1, nace + d / 0.42); const e = 1 - Math.pow(1 - nace, 3);
      if (sube) o.position.y = o.userData.piso - sube * (1 - e) * alto * 2; else { o.scale.setScalar(actual.escala * (0.82 + 0.18 * e)); o.position.y = o.userData.piso + (1 - e) * alto * 0.22; }
    }
    for (const s of salen) { s.k += d / 0.3; s.o.position.y = s.y0 + s.d * s.k * s.k * s.a * 2; if (s.k >= 1) s.p.quitar(); }
    if (salen.length) salen = salen.filter(s => s.k < 1);
    const c = actual.careta; if (c) { c.k += ((c.abre ? 1 : 0) - c.k) * (1 - Math.pow(0.82, d * 60)); c.piv.rotation.x = c.k * -135 * Math.PI / 180; }
    if (!calma.matches) { const q = G.attributes.position; for (let i = 0; i < N; i++) { const y = q.getY(i) + d * 0.03; q.setY(i, y > 0.7 ? 0 : y); } q.needsUpdate = true; }
    encuadra(k); dibuja();
  }
  requestAnimationFrame(cuadro);
  window.__selector = { actual: () => actual, dibuja: () => { encuadra(1); dibuja(); return lienzo; }, camara: C, medidas: () => ({ alto, ancho, giro }) };
  enviar({ tipo: "listo" });
})();
