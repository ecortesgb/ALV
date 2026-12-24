/* ============ Mini-Juegos y cuarto de Físico: escena 3D común de la TV (prototipo, zona aparte) ============ */
// Renderer, luces, cielo de noche, cuadro por cuadro y escenarios: la pista de la bala y el cuarto (caja o plataforma).
// Solo dibuja; las reglas viven en src/personajes/minijuegos/*.ts.
(function (raiz) {
  "use strict";
  const T = raiz.THREE;
  if (!T) { raiz.EscenaMJ = null; return; }
  /** Color en sRGB (como se escribe en CSS) pasado a lineal: r128 no lo convierte solo y sin esto todo sale deslavado. */
  const col = h => new T.Color(h).convertSRGBToLinear();

  /** Cielo (de arriba al horizonte), luces, edificios y ventanas de cada ambiente. `cielo` es también el color de la niebla. */
  const AMBIENTES = {
    noche: { cielo: 0x3a3f9a, degradado: ["#070a26", "#1c2a78", "#6a4fc0"], cieloLuz: 0xcfe0ff, suelo: 0x30253a, hemi: 0.85, sol: 0xfff2dd, fuerza: 1.15,
      casas: [0x232a68, 0x33307a, 0x472a72, 0x1c3a70], ventana: 0xffd36b, astro: 0xf4f0dc, estrellas: true },
    atardecer: { cielo: 0xe88a5a, degradado: ["#40246e", "#d24d6e", "#ffc070"], cieloLuz: 0xffc9a0, suelo: 0x4a2a3a, hemi: 0.9, sol: 0xffb070, fuerza: 1.25,
      bruma: 0x9a4a86, casas: [0x4a2a62, 0x5e2f60, 0x3c2560, 0x74365e], ventana: 0xffe08a, astro: 0xffe9a8, nubes: 0xffc7a6 },
    dia: { cielo: 0xa9dcf8, degradado: ["#1a78dc", "#62bdf6", "#e2f5ff"], cieloLuz: 0xe6f3ff, suelo: 0x5a6a48, hemi: 1.05, sol: 0xffffff, fuerza: 1.35,
      casas: [0xf2b134, 0xe8604c, 0x3aa7d8, 0xf3f1ea, 0x58b56b], ventana: 0x86b4da, astro: 0xfff6c8, nubes: 0xffffff },
  };
  let amb = AMBIENTES.noche; // el que quedó puesto en crear(): la ciudad se pinta con él

  /** Degradado del cielo, con estrellas de noche. */
  function pintarCielo(a) {
    const c = raiz.document.createElement("canvas"); c.width = a.estrellas ? 1024 : 4; c.height = 512;
    const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 512);
    d.addColorStop(0, a.degradado[0]); d.addColorStop(0.42, a.degradado[1]); d.addColorStop(0.8, a.degradado[2]);
    g.fillStyle = d; g.fillRect(0, 0, c.width, 512);
    if (a.estrellas) {
      let s = 11; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 130; i++) { g.globalAlpha = 0.25 + azar() * 0.7; g.fillStyle = "#fff"; const r = azar() < 0.12 ? 1.6 : 0.8; g.beginPath(); g.arc(azar() * 1024, azar() * 300, r, 0, 7); g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  function crear(lienzo, op) {
    const o = op || {};
    // o.transparente: sin cielo ni niebla; la página pone su fondo (la sala de Físico usa la imagen del escenario).
    const renderer = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: !!o.transparente });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(raiz.devicePixelRatio || 1, 1.5));
    const scene = new T.Scene();
    // Ambiente que eligió el configurador de ALV PARTY (?ambiente=noche|atardecer|dia). Sin él, la noche de siempre.
    amb = AMBIENTES[new URLSearchParams(raiz.location.search).get("ambiente")] || AMBIENTES.noche;
    if (!o.transparente) {
      scene.background = pintarCielo(amb);
      scene.fog = new T.Fog(col(amb.cielo), 40, 120);
    }
    const camera = new T.PerspectiveCamera(o.fov || 32, 1, 0.1, 300);
    scene.add(new T.HemisphereLight(amb.cieloLuz, amb.suelo, amb.hemi));
    const clave = new T.DirectionalLight(amb.sol, amb.fuerza);
    clave.position.set(8, 18, 14); clave.castShadow = true; clave.shadow.mapSize.set(2048, 2048);
    Object.assign(clave.shadow.camera, { left: -16, right: 16, top: 14, bottom: -10, near: 1, far: 60 });
    scene.add(clave, clave.target);
    const contra = new T.DirectionalLight(0x8fb0ff, 0.55); contra.position.set(-10, 8, -12); scene.add(contra);

    function medir() {
      const w = lienzo.clientWidth || raiz.innerWidth, h = lienzo.clientHeight || raiz.innerHeight;
      renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    }
    raiz.addEventListener("resize", medir); medir();
    const cuadros = [], finales = [];
    const basePos = new T.Vector3(), baseGiro = new T.Quaternion();
    let previo = performance.now();
    // pausa: la escena se sigue dibujando pero el juego no avanza (nadie se mueve ni corre el tiempo).
    // alFinal: después de mover la cámara (lo que se dibuja en HTML encima de los personajes: placas y barras).
    // mover(camera, dt): lo pone tv-comun.js. Mueve la cámara solo para este cuadro; el encuadre del juego no se toca.
    const api = { renderer, scene, camera, clave, medir, alCuadro: f => cuadros.push(f), alFinal: f => finales.push(f), mover: null, pausa: false };
    function bucle(t) {
      const dt = Math.min(0.1, (t - previo) / 1000); previo = t;
      if (!api.pausa) cuadros.forEach(f => f(dt, t));
      // En un celular parado la cámara se aleja para que quepan todos: la niebla se va con ella o los tapa.
      const lejos = scene.fog ? camera.position.length() + 12 : 0;
      if (scene.fog && scene.fog.near < lejos) { scene.fog.near = lejos; scene.fog.far = lejos + 80; }
      basePos.copy(camera.position); baseGiro.copy(camera.quaternion);
      if (api.mover) { api.mover(camera, api.pausa ? 0 : dt); camera.updateMatrixWorld(true); }
      finales.forEach(f => f(api.pausa ? 0 : dt, t));
      renderer.render(scene, camera);
      camera.position.copy(basePos); camera.quaternion.copy(baseGiro); camera.updateMatrixWorld(true);
      raiz.requestAnimationFrame(bucle);
    }
    raiz.requestAnimationFrame(bucle);
    return api;
  }

  const caja1 = new T.BoxGeometry(1, 1, 1), tuerca = new T.CylinderGeometry(0.5, 0.5, 1, 14);
  const lote = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; return m; };
  /**
   * Ciudad de bloques en arco alrededor de la azotea (nunca del lado de la cámara): edificios de colores con ventanas y
   * tacos arriba, un letrero de ALV, el sol o la luna y nubes que pasan. hacia: ángulo del centro del arco (−z si no se dice).
   */
  function ciudad(scene, op) {
    const { hacia = -Math.PI / 2, abre = 1.9, lejos = 38 } = op || {};
    const g = new T.Group();
    let semilla = 7;
    const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const casas = [], ventanas = [], tacos = [];
    for (let fila = 0; fila < 2; fila++) {
      const radio = lejos + fila * 15;
      for (let a = hacia - abre; a < hacia + abre;) {
        const w = 5 + azar() * 5, h = (fila ? 20 : 9) + azar() * (fila ? 20 : 15), r = radio + azar() * 5;
        a += (w / 2 + 0.5) / radio;
        // Con bruma del color del cielo, más la fila de atrás: el fondo no compite con los personajes.
        casas.push({ a, r, w, h, d: 5 + azar() * 3, c: col(amb.casas[Math.floor(azar() * amb.casas.length)]).lerp(col(amb.bruma || amb.cielo), fila ? 0.55 : 0.3) });
        a += (w / 2 + 0.5) / radio;
      }
    }
    const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3(), eje = new T.Vector3(0, 1, 0);
    const BASE = -14;
    casas.forEach(c => {
      c.x = Math.cos(c.a) * c.r; c.z = Math.sin(c.a) * c.r; c.giro = Math.atan2(-c.x, -c.z); // el frente mira a la azotea
      const sx = Math.cos(c.giro), sz = -Math.sin(c.giro), fx = Math.sin(c.giro), fz = Math.cos(c.giro);
      const cols = Math.max(2, Math.floor(c.w / 1.7)), pisos = Math.floor((c.h - 2) / 2.4);
      for (let i = 0; i < cols; i++) for (let k = 0; k < pisos; k++) {
        if (azar() < (amb.estrellas ? 0.42 : 0.16)) continue;
        const u = (i - (cols - 1) / 2) * (c.w / cols);
        ventanas.push([c.x + sx * u + fx * (c.d / 2 + 0.03), BASE + c.h - 2 - k * 2.4, c.z + sz * u + fz * (c.d / 2 + 0.03), c.giro]);
      }
      const nt = Math.max(2, Math.round(c.w / 2));
      for (let i = 0; i < nt; i++) { const u = (i - (nt - 1) / 2) * (c.w / nt); tacos.push([c.x + sx * u + fx * c.d * 0.25, BASE + c.h + 0.2, c.z + sz * u + fz * c.d * 0.25, c.c]); }
    });
    const muros = lote(caja1, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), casas.length);
    casas.forEach((c, i) => { muros.setMatrixAt(i, m.compose(p.set(c.x, BASE + c.h / 2, c.z), q.setFromAxisAngle(eje, c.giro), e.set(c.w, c.h, c.d))); muros.setColorAt(i, c.c); });
    const vidrios = lote(caja1, new T.MeshBasicMaterial({ color: col(amb.ventana) }), ventanas.length);
    ventanas.forEach((v, i) => vidrios.setMatrixAt(i, m.compose(p.set(v[0], v[1], v[2]), q.setFromAxisAngle(eje, v[3]), e.set(0.8, 1.15, 0.06))));
    const arriba = lote(tuerca, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), tacos.length);
    q.identity(); tacos.forEach((k, i) => { arriba.setMatrixAt(i, m.compose(p.set(k[0], k[1], k[2]), q, e.set(1.3, 0.4, 1.3))); arriba.setColorAt(i, k[3]); });
    g.add(muros, vidrios, arriba);

    // Letrero propio en el edificio más alto del frente.
    const frente = casas.filter(c => c.r < lejos + 6 && Math.abs(c.a - hacia - 0.62) < 0.2).sort((x, y) => y.h - x.h)[0];
    if (frente) {
      const c = raiz.document.createElement("canvas"); c.width = 256; c.height = 128;
      const t = c.getContext("2d"); t.fillStyle = "#d8262f"; t.fillRect(0, 0, 256, 128); t.strokeStyle = "#ffd21a"; t.lineWidth = 12; t.strokeRect(6, 6, 244, 116);
      t.fillStyle = "#fff"; t.font = "italic 900 92px 'Barlow Condensed',Impact,sans-serif"; t.textAlign = "center"; t.textBaseline = "middle"; t.fillText("ALV", 124, 70);
      const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
      const l = new T.Mesh(new T.PlaneGeometry(7, 3.5), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }));
      l.position.set(frente.x * 0.97, BASE + frente.h + 2.4, frente.z * 0.97); l.rotation.y = frente.giro; g.add(l);
    }
    const astro = new T.Mesh(new T.CircleGeometry(4.2, 40), new T.MeshBasicMaterial({ color: col(amb.astro), fog: false }));
    const aa = hacia - 0.5; astro.position.set(Math.cos(aa) * 95, 27, Math.sin(aa) * 95); astro.lookAt(0, 4, 0); g.add(astro);
    if (amb.nubes) {
      const bolas = [];
      for (let i = 0; i < 9; i++) {
        const a = hacia - 1.3 + (i / 8) * 2.6, r = 58 + azar() * 12, y = 13 + azar() * 14;
        [[0, 0, 6, 1.6], [-2.2, 0.9, 3, 1.4], [1.2, 1.3, 3.6, 1.8], [3.2, 0.5, 2.4, 1.1]].forEach(b => bolas.push([Math.cos(a) * r - Math.sin(a) * b[0], y + b[1], Math.sin(a) * r + Math.cos(a) * b[0], b[2], b[3], Math.atan2(-Math.cos(a), -Math.sin(a))]));
      }
      const nubes = lote(caja1, new T.MeshBasicMaterial({ color: col(amb.nubes), transparent: true, opacity: 0.92, fog: false }), bolas.length);
      bolas.forEach((b, i) => nubes.setMatrixAt(i, m.compose(p.set(b[0], b[1], b[2]), q.setFromAxisAngle(eje, b[5]), e.set(b[3], b[4], 2))));
      nubes.onBeforeRender = () => { nubes.rotation.y = Math.sin(performance.now() / 60000) * 0.25; };
      g.add(nubes);
    }
    scene.add(g);
    return g;
  }

  /** Piso de bloques: losas con borde, como la base de la azotea. */
  function losas(ancho, fondo, color1, color2) {
    const g = new T.Group();
    const m1 = new T.MeshStandardMaterial({ color: col(color1), roughness: 0.85 });
    const m2 = new T.MeshStandardMaterial({ color: col(color2), roughness: 0.85 });
    const t = 2;
    for (let i = 0; i < ancho / t; i++) for (let j = 0; j < fondo / t; j++) {
      const l = new T.Mesh(new T.BoxGeometry(t - 0.06, 0.3, t - 0.06), (i + j) % 2 ? m1 : m2);
      l.position.set(-ancho / 2 + t / 2 + i * t, -0.15, -fondo / 2 + t / 2 + j * t); l.receiveShadow = true; g.add(l);
    }
    // Tacos en las losas de atrás: se ve de juguete sin estorbar donde pisan los personajes.
    const n = Math.floor(ancho), filas = 3, k = lote(tuerca, m1, n * filas), m = new T.Matrix4();
    for (let i = 0; i < n; i++) for (let j = 0; j < filas; j++) k.setMatrixAt(i * filas + j, m.makeScale(0.6, 0.14, 0.6).setPosition(-ancho / 2 + 0.5 + i, 0.06, -fondo / 2 + 0.5 + j));
    k.receiveShadow = true; g.add(k);
    // El edificio debajo de la azotea: sin él, las losas flotaban.
    const muro = new T.Mesh(new T.BoxGeometry(ancho - 0.6, 26, fondo - 0.6), new T.MeshStandardMaterial({ color: col(color2).multiplyScalar(0.6), roughness: 0.9 }));
    muro.position.y = -13.3; g.add(muro);
    const orilla = new T.Mesh(new T.BoxGeometry(ancho, 0.22, 0.24), new T.MeshStandardMaterial({ color: col(0xffcf2e), roughness: 0.6 }));
    orilla.position.set(0, -0.42, fondo / 2 - 0.1); g.add(orilla);
    return g;
  }

  /** Pista de la bala: tarima larga con franja por donde pasa la bala y luces de aviso a los lados. */
  function pista(scene, largo) {
    ciudad(scene);
    const g = new T.Group();
    g.add(losas(Math.ceil((largo + 14) / 2) * 2, 10, 0x3b4170, 0x343a66));
    const franja = new T.Mesh(new T.BoxGeometry(largo + 14, 0.02, 1.1), new T.MeshStandardMaterial({ color: col(0xff4d3a), emissive: col(0x5a0d05), roughness: 0.6 }));
    franja.position.set(0, 0.011, 1.2); franja.receiveShadow = true; g.add(franja);
    const avisos = [-1, 1].map(lado => {
      const a = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.25, 24), new T.MeshStandardMaterial({ color: col(0x552222), emissive: col(0x000000) }));
      a.position.set(lado * (largo / 2 + 5.5), 0.13, 1.2); g.add(a);
      return a;
    });
    scene.add(g);
    return { g, avisos, zBala: 1.2 };
  }

  /** La bala: proyectil redondo con punta, aleta y estela. */
  function bala() {
    const g = new T.Group();
    const cuerpo = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.9, 24), new T.MeshStandardMaterial({ color: col(0x22252e), metalness: 0.6, roughness: 0.35 }));
    cuerpo.rotation.z = Math.PI / 2; cuerpo.castShadow = true; g.add(cuerpo);
    const punta = new T.Mesh(new T.SphereGeometry(0.34, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), cuerpo.material);
    punta.rotation.z = -Math.PI / 2; punta.position.x = 0.45; punta.castShadow = true; g.add(punta);
    const banda = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.14, 24), new T.MeshStandardMaterial({ color: col(0xe8343a), roughness: 0.5 }));
    banda.rotation.z = Math.PI / 2; banda.position.x = 0.1; g.add(banda);
    const ojo = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), new T.MeshBasicMaterial({ color: col(0xffffff) }));
    ojo.position.set(0.5, 0.13, 0.22); g.add(ojo);
    const estela = new T.Mesh(new T.ConeGeometry(0.3, 1.6, 16, 1, true), new T.MeshBasicMaterial({ color: col(0xffa64d), transparent: true, opacity: 0.55, depthWrite: false }));
    estela.rotation.z = Math.PI / 2; estela.position.x = -1.2; g.add(estela);
    g.userData.estela = estela;
    return g;
  }

  /** Cuarto de Físico: caja con tres paredes bajas (se ve todo desde la cámara) o plataforma redonda flotante. */
  function cuarto(scene, forma, ancho, fondo, radio) {
    ciudad(scene);
    const g = new T.Group();
    if (forma === "plataforma") {
      const base = new T.Mesh(new T.CylinderGeometry(radio, radio * 0.92, 1.2, 64), new T.MeshStandardMaterial({ color: col(0x3b4170), roughness: 0.85 }));
      base.position.y = -0.6; base.receiveShadow = true; g.add(base);
      const aro = new T.Mesh(new T.TorusGeometry(radio - 0.15, 0.15, 10, 64), new T.MeshStandardMaterial({ color: col(0xffcf2e), emissive: col(0x332200) }));
      aro.rotation.x = Math.PI / 2; aro.position.y = 0.02; g.add(aro);
      const centro = new T.Mesh(new T.CircleGeometry(2, 40), new T.MeshStandardMaterial({ color: col(0x2f7cf0), roughness: 0.7 }));
      centro.rotation.x = -Math.PI / 2; centro.position.y = 0.01; centro.receiveShadow = true; g.add(centro);
    } else {
      g.add(losas(ancho, fondo, 0x3b4170, 0x343a66));
      const pared = new T.MeshStandardMaterial({ color: col(0x5a3fa8), roughness: 0.8 });
      const zoclo = new T.MeshStandardMaterial({ color: col(0xffcf2e), roughness: 0.6 });
      const atras = new T.Mesh(new T.BoxGeometry(ancho + 1, 3.2, 0.5), pared); atras.position.set(0, 1.6, -fondo / 2 - 0.25); atras.receiveShadow = true; g.add(atras);
      [-1, 1].forEach(l => { const p = new T.Mesh(new T.BoxGeometry(0.5, 1.6, fondo + 1), pared); p.position.set(l * (ancho / 2 + 0.25), 0.8, 0); p.receiveShadow = true; p.castShadow = true; g.add(p); });
      const z1 = new T.Mesh(new T.BoxGeometry(ancho + 1.1, 0.35, 0.6), zoclo); z1.position.set(0, 3.25, -fondo / 2 - 0.25); g.add(z1);
      // Cajas para tener algo con qué jugar alrededor (no estorban: van en las esquinas de atrás).
      const caja = new T.MeshStandardMaterial({ color: col(0xff8a1f), roughness: 0.7 });
      [[-ancho / 2 + 1.4, -fondo / 2 + 1.4], [ancho / 2 - 1.4, -fondo / 2 + 1.4]].forEach(([x, z]) => {
        const c = new T.Mesh(new T.BoxGeometry(1.6, 1.6, 1.6), caja); c.position.set(x, 0.8, z); c.castShadow = true; c.receiveShadow = true; g.add(c);
      });
    }
    scene.add(g);
    return g;
  }

  /**
   * ALVacío (Elías, 27 nov): plataforma redonda en la azotea de un edificio, sin paredes. El grupo de arriba (piso y aro)
   * se encoge con setRadio(r); el edificio se queda. → { grupo, setRadio(r), quitar() }.
   */
  function azotea(scene, radio) {
    const g = new T.Group(), arriba = new T.Group();
    const piso = new T.Mesh(new T.CylinderGeometry(1, 0.94, 1.2, 64), new T.MeshStandardMaterial({ color: col(0x3b4170), roughness: 0.85 }));
    piso.position.y = -0.6; piso.receiveShadow = true; arriba.add(piso);
    // Tapa con gajos y anillos: al moverse sobre ella se nota la velocidad y qué tan cerca está la orilla.
    const lz = raiz.document.createElement("canvas"); lz.width = lz.height = 512; const g2 = lz.getContext("2d");
    for (let i = 0; i < 16; i++) { g2.fillStyle = i % 2 ? "#4a55b8" : "#5b68d6"; g2.beginPath(); g2.moveTo(256, 256); g2.arc(256, 256, 256, (i / 16) * Math.PI * 2, ((i + 1.02) / 16) * Math.PI * 2); g2.fill(); }
    [[0.97, "#e8343a", 22], [0.72, "#ffffff55", 5], [0.48, "#ffffff55", 5]].forEach(([r, c, w]) => { g2.strokeStyle = c; g2.lineWidth = w; g2.beginPath(); g2.arc(256, 256, 256 * r - 6, 0, 7); g2.stroke(); });
    const tx = new T.CanvasTexture(lz); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
    const tapa = new T.Mesh(new T.CircleGeometry(0.985, 64), new T.MeshStandardMaterial({ map: tx, roughness: 0.75 }));
    tapa.rotation.x = -Math.PI / 2; tapa.position.y = 0.006; tapa.receiveShadow = true; arriba.add(tapa);
    const aro = new T.Mesh(new T.TorusGeometry(0.98, 0.02, 8, 64), new T.MeshStandardMaterial({ color: col(0xffcf2e), emissive: col(0x553300) }));
    aro.rotation.x = Math.PI / 2; aro.position.y = 0.02; arriba.add(aro);
    const centro = new T.Mesh(new T.CircleGeometry(0.2, 40), new T.MeshStandardMaterial({ color: col(0xffcf2e), roughness: 0.7 }));
    centro.rotation.x = -Math.PI / 2; centro.position.y = 0.012; centro.receiveShadow = true; arriba.add(centro);
    g.add(arriba);
    // Edificio debajo: torre angosta con ventanas encendidas, para que se vea la altura.
    const torre = new T.Mesh(new T.BoxGeometry(radio * 1.1, 60, radio * 1.1), new T.MeshStandardMaterial({ color: col(0x1d2350), roughness: 0.9 }));
    torre.position.y = -31.2; g.add(torre);
    const luz = new T.MeshBasicMaterial({ color: col(0xffd77a) });
    for (let y = -4; y > -58; y -= 3.2) for (let x = -2; x <= 2; x++) {
      if ((x * 7 + y * 3) % 5 === 0) continue;
      const v = new T.Mesh(new T.PlaneGeometry(radio * 0.12, 1.3), luz); v.position.set(x * radio * 0.2, y, radio * 0.551); g.add(v);
    }
    const setRadio = r => { arriba.scale.set(r, 1, r); };
    setRadio(radio);
    scene.add(g);
    return { grupo: g, aro, setRadio, quitar: () => scene.remove(g) };
  }

  /** Piso invisible que solo recibe sombras (para dibujar sobre una imagen de fondo). */
  function pisoSombra(scene, ancho) {
    const p = new T.Mesh(new T.PlaneGeometry(ancho, 12), new T.ShadowMaterial({ opacity: 0.35 }));
    p.rotation.x = -Math.PI / 2; p.receiveShadow = true; scene.add(p);
    return p;
  }

  /** Aro de color bajo los pies (el color del jugador, como en el lobby). */
  function aro(color, r) {
    const m = new T.Mesh(new T.RingGeometry(r * 0.78, r, 40), new T.MeshBasicMaterial({ color: col(color), transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03;
    return m;
  }

  raiz.EscenaMJ = { crear, ciudad, losas, pista, bala, cuarto, azotea, aro, pisoSombra };
})(typeof self !== "undefined" ? self : this);
