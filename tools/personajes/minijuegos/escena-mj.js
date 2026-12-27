/* ============ Mini-Juegos y cuarto de Físico: escena 3D común de la TV (prototipo, zona aparte) ============ */
// Renderer, luces, cielo de noche, cuadro por cuadro y escenarios: la pista de la bala y el cuarto (caja o plataforma).
// En pantallas grandes el lugar lo arma escenario.js (public/minifig), el mismo de los juegos de mesa, con sus efectos; aquí
// queda el fondo ligero de siempre para celulares, equipos lentos y páginas que no lo cargan (portada, Físico).
// Solo dibuja; las reglas viven en src/personajes/minijuegos/*.ts.
(function (raiz) {
  "use strict";
  const T = raiz.THREE;
  if (!T) { raiz.EscenaMJ = null; return; }
  /** Color en sRGB (como se escribe en CSS) pasado a lineal: r128 no lo convierte solo y sin esto todo sale deslavado. */
  const col = h => new T.Color(h).convertSRGBToLinear();
  const azarDe = xs => xs[Math.floor(Math.random() * xs.length)];

  /** Cielo (de arriba al horizonte), luces y cuánto se prenden las ventanas de cada ambiente. `cielo` es también el color de la bruma. */
  const AMBIENTES = {
    amanecer: { cielo: 0x8a9eb4, degradado: ["#233557", "#725d79", "#df9272", "#ffe0ae"], cieloLuz: 0xe8cdbb, suelo: 0x4c4147, hemi: 0.78, sol: 0xffc38d, fuerza: 1.65,
      muro: 0.78, prendidas: 0.45, astro: "sol", nube: "#f1ad91", oscuro: false },
    noche: { cielo: 0x26314d, degradado: ["#04060f", "#0c1630", "#33405f", "#6b5d62"], cieloLuz: 0xbccdf2, suelo: 0x2a2833, hemi: 0.62, sol: 0xfff0dc, fuerza: 1.5,
      muro: 0.34, prendidas: 1.25, astro: "luna", nube: "#3a4664", estrellas: true, oscuro: true },
    atardecer: { cielo: 0xb57a66, degradado: ["#1f2a4a", "#6a5476", "#cf7d5c", "#ffc98a"], cieloLuz: 0xffd2b0, suelo: 0x43323a, hemi: 0.72, sol: 0xffb47a, fuerza: 1.65,
      muro: 0.62, prendidas: 0.85, astro: "sol", nube: "#e79a78", oscuro: true },
    dia: { cielo: 0xbfd0dc, degradado: ["#3f7fbd", "#86b4d8", "#c6dae6", "#e9eff2"], cieloLuz: 0xe4eef8, suelo: 0x77736c, hemi: 0.85, sol: 0xfff6e6, fuerza: 1.75,
      muro: 1, prendidas: 0, astro: "sol", nube: "#ffffff" },
  };
  /** Clima: nieve del 1 dic al 6 ene (como src/app/temporada.ts, que también se apaga en Configuración). ?clima=nieve|lluvia|seco lo fuerza. */
  const CLIMA = (() => {
    const pide = new URLSearchParams(raiz.location.search).get("clima");
    if (pide === "azar") return azarDe(["despejado", "nubes", "lluvia", "tormenta", "nieve", "niebla"]);
    if (["despejado", "seco", "nubes", "lluvia", "tormenta", "nieve", "niebla"].includes(pide)) return pide === "seco" ? "despejado" : pide;
    try { const p = raiz.localStorage.getItem("alv-temporada"); if (p === "apagada") return "despejado"; if (p === "encendida") return "nieve"; } catch (e) { /* sin almacenamiento */ }
    const f = new Date(); return f.getMonth() === 11 || (f.getMonth() === 0 && f.getDate() <= 6) ? "nieve" : "despejado";
  })();
  const QUIETO = !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /** ¿Se arma con escenario.js? Igual que en los juegos de mesa: solo en pantallas de 900 px o más. */
  const GRANDE = !!(raiz.EscenarioALV && raiz.matchMedia && raiz.matchMedia("(min-width: 900px)").matches);
  const pedido = new URLSearchParams(raiz.location.search).get("lugar");
  /** Bajo techo no llueve ni resbala, se vea o no el escenario. */
  const TECHO = ["ring", "teatro", "concurso", "cabana", "nave"];
  /** Los lugares de la lista común (src/content/lugares.ts) y, para el fondo ligero, a cuál de los cuatro se parece cada uno. */
  const LIGERO = { azotea: "ciudad", barco: "playa", alberca: "playa", campamento: "bosque-nevado", feria: "ciudad", ring: "ciudad", teatro: "ciudad", concurso: "ciudad", cabana: "bosque-nevado", nave: "ciudad", aldea: "bosque-nevado", ciudad: "ciudad", playa: "playa", desierto: "desierto", "bosque-nevado": "bosque-nevado", volcan: "desierto" };
  let puesto = pedido === "azar" || pedido === "mezcla" ? azarDe(Object.keys(LIGERO)) : pedido === "alturas" || LIGERO[pedido] ? pedido : "ciudad";
  let viva = null; // la escena de esta página
  let amb = AMBIENTES.noche; // el que quedó puesto en crear(): la ciudad se pinta con él

  /**
   * Cuánto apaga cada clima (Elías, 26 dic 2026: nublado, lluvia y tormenta se veían igual que despejado).
   * gris: el cielo y la bruma se van a ese color · sol y luz: lo que queda de cada una · bruma: desde dónde y hasta dónde.
   */
  const CIELOS = { nubes: { gris: 0.62, tono: 0x8d98a6, sol: 0.55, luz: 0.95, bruma: [30, 105] }, lluvia: { gris: 0.78, tono: 0x5f7080, sol: 0.3, luz: 0.82, bruma: [20, 84] },
    tormenta: { gris: 0.88, tono: 0x343c52, sol: 0.16, luz: 0.62, bruma: [16, 72] }, niebla: { gris: 0.7, tono: 0xc3ccd3, sol: 0.45, luz: 1, bruma: [12, 50] } };
  function conClima(a) {
    const k = CIELOS[CLIMA]; if (!k) return a;
    // De noche el gris también es oscuro.
    const tono = new T.Color(k.tono).multiplyScalar(a.estrellas ? 0.4 : a.oscuro ? 0.72 : 1), mezcla = (c, f) => new T.Color(c).lerp(tono, f), hex = c => "#" + c.getHexString();
    return Object.assign({}, a, { cielo: mezcla(a.cielo, k.gris).getHex(), degradado: a.degradado.map((c, i) => hex(mezcla(c, k.gris).multiplyScalar(0.82 + i * 0.07))), nube: hex(mezcla(a.nube, k.gris * 0.7).multiplyScalar(CLIMA === "nubes" ? 1.12 : 0.9)),
      cieloLuz: mezcla(a.cieloLuz, 0.4).getHex(), hemi: a.hemi * k.luz, fuerza: a.fuerza * k.sol, muro: a.muro * (0.45 + k.sol * 0.6), prendidas: Math.max(a.prendidas, CLIMA === "tormenta" ? 0.8 : CLIMA === "lluvia" ? 0.5 : CLIMA === "niebla" ? 0.3 : 0), estrellas: false, tapado: true });
  }

  /** Cielo: degradado, estrellas de noche y nubes largas y difusas cerca del horizonte. */
  function pintarCielo(a, nuboso = true) {
    const c = raiz.document.createElement("canvas"); c.width = 1024; c.height = 512;
    const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 512); let s = 11; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    [0, 0.38, 0.68, 0.92].forEach((k, i) => d.addColorStop(k, a.degradado[i])); g.fillStyle = d; g.fillRect(0, 0, 1024, 512);
    if (a.estrellas) for (let i = 0; i < 150; i++) { g.globalAlpha = 0.15 + azar() * 0.6; g.fillStyle = "#fff"; g.beginPath(); g.arc(azar() * 1024, azar() * 230, azar() < 0.1 ? 1.3 : 0.65, 0, 7); g.fill(); }
    if (nuboso) { g.fillStyle = a.nube;
    for (let n = 0; n < 9; n++) { const x = azar() * 1024, y = 90 + azar() * 260, w = 90 + azar() * 170; for (let i = 0; i < 26; i++) {
      const bx = x + (azar() - 0.5) * w * 2, by = y + (azar() - 0.5) * 26, r = 18 + azar() * 44, h = g.createRadialGradient(bx, by, 0, bx, by, r); g.save(); g.globalAlpha = 0.055; h.addColorStop(0, a.nube); h.addColorStop(1, a.nube + "00"); g.fillStyle = h; g.fillRect(bx - r, by - r, r * 2, r * 2); g.restore(); } } }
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
    const scene = new T.Scene(), ticksClima = [];
    // Ambiente que eligió el configurador de ALV PARTY (?ambiente=noche|atardecer|dia). Sin él, la noche de siempre.
    const qs = new URLSearchParams(raiz.location.search);
    const pide = qs.get("ambiente"), hora = pide === "azar" ? azarDe(Object.keys(AMBIENTES)) : AMBIENTES[pide] ? pide : "noche";
    amb = AMBIENTES[hora];
    if (!o.transparente) amb = conClima(amb);
    const cieloDeSiempre = () => {
      scene.background = pintarCielo(amb, CLIMA !== "despejado" && CLIMA !== "seco");
      scene.fog = o.sinNiebla ? null : new T.Fog(col(amb.cielo), ...(CIELOS[CLIMA]?.bruma || [40, 120]));
      if (["nieve", "lluvia", "tormenta"].includes(CLIMA) && !o.sinClima && !TECHO.includes(puesto)) clima(scene, CLIMA);
    };
    const camera = new T.PerspectiveCamera(o.fov || 32, 1, 0.1, 300);
    const hemi = new T.HemisphereLight(amb.cieloLuz, amb.suelo, amb.hemi); scene.add(hemi);
    const clave = new T.DirectionalLight(amb.sol, amb.fuerza);
    clave.position.set(8, 18, 14); clave.castShadow = true; clave.shadow.mapSize.set(2048, 2048);
    Object.assign(clave.shadow.camera, { left: -16, right: 16, top: 14, bottom: -10, near: 1, far: 60 });
    scene.add(clave, clave.target);
    const contra = new T.DirectionalLight(0x8fb0ff, 0.55); contra.position.set(-10, 8, -12); scene.add(contra);
    if (CLIMA === "tormenta" && !QUIETO && !o.transparente) {
      const relampago = new T.PointLight(0xa9c8ff, 0, 95); relampago.position.set(-18, 24, -30); scene.add(relampago);
      ticksClima.push(t => { relampago.intensity = Math.max(0, Math.sin(t * 0.9) - 0.96) * (Math.sin(t * 47) > -0.2 ? 90 : 12); });
    }

    function medir() {
      const w = lienzo.clientWidth || raiz.innerWidth, h = lienzo.clientHeight || raiz.innerHeight;
      // Con escenario se dibuja en varias pasadas: se topan los puntos por cuadro, como en la mesa.
      renderer.setPixelRatio(Math.min(raiz.devicePixelRatio || 1, 1.5, api && api.E && api.E.activo ? Math.sqrt((api.E.nivel === "alta" ? 1.4e6 : 0.85e6) / Math.max(1, w * h)) : 9));
      renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    }
    let api = null; raiz.addEventListener("resize", medir); medir();
    const cuadros = [], finales = [];
    const basePos = new T.Vector3(), baseGiro = new T.Quaternion();
    let previo = performance.now();
    // pausa: la escena se sigue dibujando pero el juego no avanza (nadie se mueve ni corre el tiempo).
    // alFinal: después de mover la cámara (lo que se dibuja en HTML encima de los personajes: placas y barras).
    // mover(camera, dt): lo pone tv-comun.js. Mueve la cámara solo para este cuadro; el encuadre del juego no se toca.
    // E: el escenario con efectos (null si no toca); viejos: lo que solo se ve con el fondo ligero.
    api = { renderer, scene, camera, clave, medir, alCuadro: f => cuadros.push(f), alFinal: f => finales.push(f), mover: null, pausa: false, E: null, hora, viejos: [], fondo: null };
    if (GRANDE && !o.transparente && !o.sinClima) {
      const relleno = new T.DirectionalLight(0xffffff, 0); relleno.position.set(-9, 6, 12); scene.add(relleno);
      try { api.E = raiz.EscenarioALV.crear({ scene, renderer, camera, tactil: false, quieto: QUIETO, minimo: 46, luces: { luz: clave, contra, relleno, hemi }, alBajar: () => { medir(); if (!api.E.activo) { api.E = null; cieloDeSiempre(); if (api.fondo) lugar(scene, api.fondo); } } }); } catch (e) { console.warn("escenario: se queda el fondo ligero", e); }
    }
    viva = api; if (!api.E && !o.transparente) cieloDeSiempre();
    const pies = new T.Vector3();
    /** Oclusión bajo los pies: las figuras que están cerca del piso. */
    function apoyos(piso) {
      const l = []; if (piso) return l;
      for (const x of scene.children) if (x.userData.figura && x.visible && l.length < 24) { x.getWorldPosition(pies); const k = 1 - pies.y / 2.4; if (k > 0) l.push([pies.x, pies.z, 1.15, 0.72 * k]); }
      return l;
    }
    function bucle(t) {
      ticksClima.forEach(f => f(t / 1000));
      const bruto = (t - previo) / 1000, dt = Math.min(0.1, bruto); previo = t;
      if (!api.pausa) cuadros.forEach(f => f(dt, t));
      // En un celular parado la cámara se aleja para que quepan todos: la niebla se va con ella o los tapa.
      const E = api.E && api.E.activo ? api.E : null, lejos = scene.fog && !E ? camera.position.length() + 12 : 0;
      if (scene.fog && !E && scene.fog.near < lejos) { scene.fog.near = lejos; scene.fog.far = lejos + 80; }
      basePos.copy(camera.position); baseGiro.copy(camera.quaternion);
      if (api.mover) { api.mover(camera, api.pausa ? 0 : dt); camera.updateMatrixWorld(true); }
      finales.forEach(f => f(api.pausa ? 0 : dt, t));
      if (E) { api.viejos.forEach(x => { x.visible = false; }); E.cuadro(t / 1000, dt, { bruto, oc: apoyos(api.fondo && api.fondo.hondo) }); E.dibujar(); }
      else { api.viejos.forEach(x => { x.visible = true; }); renderer.render(scene, camera); }
      camera.position.copy(basePos); camera.quaternion.copy(baseGiro); camera.updateMatrixWorld(true);
      raiz.requestAnimationFrame(bucle);
    }
    raiz.requestAnimationFrame(bucle);
    return api;
  }

  const caja1 = new T.BoxGeometry(1, 1, 1), tuerca = new T.CylinderGeometry(0.5, 0.5, 1, 14);
  const lote = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; return m; };
  const textura = (c, rep) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const lienzoDe = (w, h) => { const c = raiz.document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  /** Ventanas que caben a lo ancho y a lo alto en cada textura, y lo que mide cada una en la escena. */
  const VX = 16, VY = 16, VW = 1.25, VH = 1.5;
  /** Fachadas: ladrillo, concreto con ventanas corridas, cristal y piedra con pilares. Cada una con su mapa de ventanas prendidas. */
  const FACHADAS = [
    { muro: "#8a5a48", linea: "#6f4537", w: 0.46, h: 0.6, tipo: "ladrillo" }, { muro: "#9b978f", linea: "#7f7b74", w: 0.86, h: 0.5, tipo: "corrida" },
    { muro: "#4b5a68", linea: "#2f3a45", w: 0.93, h: 0.9, tipo: "cristal" }, { muro: "#b3a68f", linea: "#978a74", w: 0.5, h: 0.74, tipo: "pilar" },
  ];
  let hechas = null, hechaDe = null;
  function fachadas() {
    if (hechas && hechaDe === amb) return hechas;
    hechaDe = amb; let s = 5; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647), L = 1024, cw = L / VX, ch = L / VY;
    return (hechas = FACHADAS.map(f => {
      const [c, g] = lienzoDe(L, L), [e, k] = lienzoDe(L, L);
      g.fillStyle = f.muro; g.fillRect(0, 0, L, L); k.fillStyle = "#000"; k.fillRect(0, 0, L, L);
      if (f.tipo === "ladrillo") { g.fillStyle = f.linea; for (let y = 0; y < L; y += 8) { g.globalAlpha = 0.5; g.fillRect(0, y, L, 1.4); for (let x = (y / 8) % 2 ? 0 : 9; x < L; x += 18) g.fillRect(x, y, 1.2, 8); } g.globalAlpha = 1; }
      for (let i = 0; i < 1400; i++) { g.globalAlpha = 0.05; g.fillStyle = azar() < 0.5 ? "#000" : "#fff"; g.fillRect(azar() * L, azar() * L, 4 + azar() * 40, 2 + azar() * 24); }
      g.globalAlpha = 1;
      for (let y = 0; y < VY; y++) {
        if (f.tipo !== "cristal") { g.fillStyle = f.linea; g.fillRect(0, y * ch + ch - 5, L, 3); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(0, y * ch + ch - 7, L, 2); }
        const piso = azar(); // en las oficinas se prende casi todo el piso
        for (let x = 0; x < VX; x++) {
          const w = cw * f.w, h = ch * f.h, px = x * cw + (cw - w) / 2, py = y * ch + (ch - h) / 2 - 2, d = g.createLinearGradient(0, py, 0, py + h), claro = 40 + azar() * 40;
          d.addColorStop(0, `rgb(${claro + 62},${claro + 84},${claro + 104})`); d.addColorStop(1, `rgb(${claro - 14},${claro},${claro + 14})`);
          g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(px - 2, py - 3, w + 4, h + 5); g.fillStyle = d; g.fillRect(px, py, w, h);
          if (azar() < 0.35) { g.fillStyle = "rgba(235,228,212,.55)"; g.fillRect(px, py, w, h * (0.2 + azar() * 0.45)); } // persiana
          g.fillStyle = "rgba(15,18,24,.75)"; g.fillRect(px + w / 2 - 1, py, 2, h); if (f.tipo !== "corrida") g.fillRect(px, py + h * 0.45, w, 1.6);
          if (f.tipo === "ladrillo" || f.tipo === "pilar") { g.fillStyle = "rgba(230,225,214,.7)"; g.fillRect(px - 4, py + h, w + 8, 3.5); }
          const prende = f.tipo === "cristal" || f.tipo === "corrida" ? (piso < 0.42 ? azar() < 0.72 : azar() < 0.09) : azar() < 0.33; if (!prende) continue;
          const [R, V, A] = azar() < 0.74 ? [255, 196 + azar() * 26, 120 + azar() * 40] : azar() < 0.8 ? [214, 228, 255] : [150, 190, 255], b = 0.35 + azar() * 0.65, z = k.createLinearGradient(0, py, 0, py + h);
          z.addColorStop(0, `rgba(${R},${V},${A},${b})`); z.addColorStop(1, `rgba(${R},${V * 0.86},${A * 0.7},${b * 0.6})`); k.fillStyle = z; k.fillRect(px, py, w, h);
          k.fillStyle = "rgba(0,0,0,.8)"; k.fillRect(px + w / 2 - 1, py, 2, h); if (azar() < 0.4) { k.fillStyle = "rgba(0,0,0,.45)"; k.fillRect(px + azar() * w * 0.6, py + h * 0.45, w * 0.3, h * 0.55); } // muebles y gente
        }
      }
      if (f.tipo === "pilar") for (let x = 0; x <= VX; x += 2) { g.fillStyle = "rgba(255,248,232,.35)"; g.fillRect(x * cw - 6, 0, 10, L); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x * cw + 4, 0, 4, L); }
      return new T.MeshStandardMaterial({ map: textura(c, true), vertexColors: true, roughness: f.tipo === "cristal" ? 0.35 : 0.9, metalness: f.tipo === "cristal" ? 0.25 : 0,
        emissiveMap: textura(e, true), emissive: new T.Color(1, 1, 1), emissiveIntensity: amb.prendidas });
    }));
  }
  /** Junta cajas con fachada en una sola malla: así toda la ciudad son unos cuantos dibujos por cuadro. */
  function bloques() {
    const P = [], N = [], U = [], C = [];
    return {
      /** Caja parada en `y0` con giro; el muro se oscurece hacia la calle. `u`: desde qué ventana empieza la textura. */
      caja(x, z, giro, w, h, d, y0, tinte, u, luz) {
        const cs = Math.cos(giro), sn = Math.sin(giro), nx = Math.max(1, Math.round(w / VW)), nz = Math.max(1, Math.round(d / VW)), ny = Math.max(1, Math.round(h / VH));
        for (const [ax, az, bx, bz, n, nX, nZ] of [[-1, 1, 1, 1, nx, 0, 1], [1, 1, 1, -1, nz, 1, 0], [1, -1, -1, -1, nx, 0, -1], [-1, -1, -1, 1, nz, -1, 0]]) {
          const q = (sx, sz, y) => [x + cs * sx * w / 2 + sn * sz * d / 2, y, z - sn * sx * w / 2 + cs * sz * d / 2], a = q(ax, az, y0), b = q(bx, bz, y0), c = q(bx, bz, y0 + h), e = q(ax, az, y0 + h);
          const abajo = luz * (nZ > 0 ? 0.5 : 0.36), arriba = luz * (nZ > 0 ? 1 : 0.68), u0 = u / VX, u1 = (u + n) / VX, v1 = 1, v0 = 1 - ny / VY;
          [[a, u0, v0, abajo], [b, u1, v0, abajo], [c, u1, v1, arriba], [a, u0, v0, abajo], [c, u1, v1, arriba], [e, u0, v1, arriba]].forEach(([p, U0, V0, l]) => { P.push(...p); N.push(nX * cs + nZ * sn, 0, -nX * sn + nZ * cs); U.push(U0, V0); C.push(tinte.r * l, tinte.g * l, tinte.b * l); });
        }
      },
      malla(mat) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(g, mat); m.frustumCulled = false; return m; },
    };
  }
  /** Mancha de luz suave (luna, sol, focos). */
  function halo(color, tam, fuerza) {
    const [c, g] = lienzoDe(128, 128), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, color); d.addColorStop(0.25, color + "88"); d.addColorStop(1, color + "00"); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(tam, tam), new T.MeshBasicMaterial({ map: textura(c), transparent: true, opacity: fuerza, depthWrite: false, fog: false, blending: T.AdditiveBlending })); return m;
  }
  /** Luna con sus mares, o el sol, a un lado del centro del arco. */
  function astroDe(hacia) {
    const aa = hacia - 0.5, cielo = new T.Group(), [lz, k] = lienzoDe(256, 256); // luna con sus mares, o el sol
    const h = k.createRadialGradient(110, 104, 10, 128, 128, 122); if (amb.astro === "luna") { h.addColorStop(0, "#fffdf2"); h.addColorStop(1, "#cfd0cc"); } else { h.addColorStop(0, "#ffffff"); h.addColorStop(1, "#ffe9b8"); }
    k.fillStyle = h; k.beginPath(); k.arc(128, 128, 120, 0, 7); k.fill();
    if (amb.astro === "luna") { k.globalCompositeOperation = "source-atop"; [[92, 84, 34], [140, 70, 22], [120, 128, 30], [168, 120, 20], [84, 158, 18], [150, 178, 26], [190, 160, 12]].forEach(([x, y, r0]) => { const d = k.createRadialGradient(x, y, 0, x, y, r0); d.addColorStop(0, "rgba(120,124,136,.42)"); d.addColorStop(1, "rgba(120,124,136,0)"); k.fillStyle = d; k.fillRect(0, 0, 256, 256); }); }
    const astro = new T.Mesh(new T.PlaneGeometry(6.4, 6.4), new T.MeshBasicMaterial({ map: textura(lz), transparent: true, fog: false, depthWrite: false })); astro.position.z = 0.1;
    cielo.add(halo(amb.astro === "luna" ? "#b9c8f0" : "#ffd9a0", amb.astro === "luna" ? 26 : 44, amb.astro === "luna" ? 0.4 : 0.6), astro); cielo.position.set(Math.cos(aa) * 95, 27, Math.sin(aa) * 95); cielo.lookAt(0, 4, 0);
    if (amb.tapado) cielo.visible = false;
    return cielo;
  }
  const NAVIDAD = [0xff3b30, 0xffc22e, 0x35d06a, 0x3f8cff, 0xff8a1f];
  /**
   * Ciudad en arco alrededor de la azotea (nunca del lado de la cámara): tres filas de edificios con fachada, azoteas con
   * tinacos y antenas, luna o sol y bruma. En temporada, nieve en los techos, focos de colores en las cornisas y un árbol.
   * hacia: ángulo del centro del arco (−z si no se dice).
   */
  function ciudad(scene, op) {
    const { hacia = -Math.PI / 2, abre = 1.9, lejos = 38 } = op || {}, nevado = CLIMA === "nieve";
    const g = new T.Group(), BASE = -44;
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const B = FACHADAS.map(bloques), techos = [], cosas = [], focos = [], rojos = [], frente = [], bruma = col(amb.cielo), blanco = new T.Color(1, 1, 1);
    const eje = new T.Vector3(0, 1, 0), m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3();
    [[0, 7, 13], [15, 13, 19], [34, 20, 24]].forEach(([mas, minimo, varia], fila) => {
      const radio = lejos + mas;
      for (let a = hacia - abre; a < hacia + abre;) {
        const w = 6 + azar() * 6, alto = minimo + azar() * varia - 14 + (azar() < 0.12 ? 9 : 0), rr = radio + azar() * 5, d = 6 + azar() * 4;
        a += (w / 2 + 0.25) / radio; const x = Math.cos(a) * rr, z = Math.sin(a) * rr, giro = Math.atan2(-x, -z), cual = Math.floor(azar() * 4), tinte = blanco.clone().multiplyScalar(0.8 + azar() * 0.35).lerp(bruma, fila * 0.16), luz = amb.muro, u = Math.floor(azar() * 16);
        B[cual].caja(x, z, giro, w, alto - BASE, d, BASE, tinte, u, luz);
        let tope = alto, tw = w, td = d; techos.push([x, tope, z, giro, w, d]);
        if (azar() < 0.4) { const sube = 2.5 + azar() * 5; tw *= 0.62; td *= 0.62; B[cual].caja(x, z, giro, tw, sube, td, tope, tinte, u + 3, luz); tope += sube; techos.push([x, tope, z, giro, tw, td]); }
        const en = (s, f) => [x + Math.cos(giro) * s + Math.sin(giro) * f, z - Math.sin(giro) * s + Math.cos(giro) * f];
        if (fila < 2) {
          const n = 1 + Math.floor(azar() * 3); for (let i = 0; i < n; i++) { const [cx, cz] = en((azar() - 0.5) * tw * 0.6, (azar() - 0.5) * td * 0.4), t = azar(); // tinacos, cuartos de máquinas y aire acondicionado
            cosas.push(t < 0.35 ? ["t", cx, tope + 0.9, cz, 1.3, 1.8] : ["c", cx, tope + 0.5, cz, 1 + azar(), 1, giro]); }
        }
        if (azar() < 0.3) { const h = 3 + azar() * 3, [cx, cz] = en(tw * 0.22, 0); cosas.push(["a", cx, tope + h / 2, cz, 0.1, h]); rojos.push([cx, tope + h, cz]); }
        if (nevado && fila < 2 && azar() < 0.62) { const cada = 0.62, n = Math.floor(w / cada), un = azar() < 0.4 ? 0xffe2a0 : null; for (let i = 0; i <= n; i++) { const [cx, cz] = en((i / n - 0.5) * w, d / 2 + 0.1); focos.push([cx, alto - 0.25 - Math.abs(Math.sin((i / n) * Math.PI * Math.max(1, Math.round(w / 3)))) * 0.45, cz, un || NAVIDAD[i % 5]]); } }
        if (!fila) frente.push({ a, x, z, giro, w, d, alto, tope });
        a += (w / 2 + 0.25) / radio;
      }
    });
    fachadas().forEach((mat, i) => g.add(B[i].malla(mat)));
    // La calle, muy abajo: avenidas con faroles y coches, y manzanas entre ellas.
    const [cl, k0] = lienzoDe(512, 512), osc = amb.oscuro; k0.fillStyle = osc ? "#141722" : nevado ? "#c9d1d8" : "#8b8a86"; k0.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j2 = 0; j2 < 4; j2++) { k0.fillStyle = osc ? ["#1d2230", "#232838", "#191d29"][(i + j2) % 3] : nevado ? ["#e9eef3", "#dde4ea", "#f1f4f7"][(i + j2) % 3] : ["#a19c92", "#94928c", "#b0a99b"][(i + j2) % 3]; k0.fillRect(i * 128 + 20, j2 * 128 + 20, 88, 88); }
    for (let i = 0; i < 900; i++) { const v = Math.floor(azar() * 4) * 128, largo = azar() * 512, lado = azar() < 0.5, izq = azar() < 0.5, u = v + (izq ? 5 : 13) - 9 + (azar() - 0.5) * 3; k0.fillStyle = osc ? (izq ? "rgba(255,70,50,.75)" : "rgba(255,226,170,.85)") : ["#b8352c", "#2d4f86", "#33363c", "#e4e4e2"][i % 4]; if (osc || i < 260) k0.fillRect(lado ? u : largo, lado ? largo : u, lado ? 2 : 5, lado ? 5 : 2); }
    if (osc) for (let i = 0; i < 16; i++) for (let j2 = 0; j2 < 4; j2++) for (const [x, y] of [[i * 32, j2 * 128], [j2 * 128, i * 32]]) { const d = k0.createRadialGradient(x, y, 0, x, y, 17); d.addColorStop(0, "rgba(255,190,110,.55)"); d.addColorStop(1, "rgba(255,170,90,0)"); k0.fillStyle = d; k0.fillRect(x - 17, y - 17, 34, 34); }
    const mapa = textura(cl, true); mapa.repeat.set(5, 5); const calle = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshBasicMaterial({ map: mapa })); calle.rotation.x = -Math.PI / 2; calle.position.y = BASE; g.add(calle);
    // Azoteas: losa, pretil y, en temporada, su capa de nieve.
    const losa = lote(caja1, new T.MeshStandardMaterial({ color: col(nevado ? 0xe6edf6 : 0x6c6a68).multiplyScalar(amb.oscuro ? 0.62 : 1), roughness: 0.95 }), techos.length);
    techos.forEach((t, i) => losa.setMatrixAt(i, m.compose(p.set(t[0], t[1] + 0.12, t[2]), q.setFromAxisAngle(eje, t[3]), e.set(t[4] + 0.3, nevado ? 0.42 : 0.3, t[5] + 0.3)))); g.add(losa);
    const metal = new T.MeshStandardMaterial({ color: col(0x565b63).multiplyScalar(amb.oscuro ? 0.6 : 1), roughness: 0.8 }), por = k => cosas.filter(c => c[0] === k);
    [["t", tuerca], ["c", caja1], ["a", caja1]].forEach(([k, geo]) => { const l = por(k); if (!l.length) return; const w = lote(geo, metal, l.length); l.forEach((c, i) => w.setMatrixAt(i, m.compose(p.set(c[1], c[2], c[3]), q.setFromAxisAngle(eje, c[6] || 0), e.set(c[4], c[5], c[4])))); g.add(w); });
    const bolita = new T.SphereGeometry(0.5, 8, 6), luces = [];
    if (focos.length) { const w = lote(bolita, new T.MeshBasicMaterial({ color: 0xffffff }), focos.length); focos.forEach((f, i) => { w.setMatrixAt(i, m.makeScale(0.24, 0.24, 0.24).setPosition(f[0], f[1], f[2])); w.setColorAt(i, col(f[3])); }); luces.push([w, focos]); g.add(w); }
    if (rojos.length && amb.oscuro) { const w = lote(bolita, new T.MeshBasicMaterial({ color: col(0xff2a1f) }), rojos.length); rojos.forEach((f, i) => w.setMatrixAt(i, m.makeScale(0.3, 0.3, 0.3).setPosition(...f))); w.onBeforeRender = () => { w.material.color.setRGB(0.35 + 0.65 * Math.max(0, Math.sin(performance.now() / 500)), 0.02, 0.02); }; g.add(w); }

    // Letrero propio en la azotea del edificio que queda a la derecha.
    const cerca = d => c => Math.abs(c.a - hacia - d), del = d => frente.slice().sort((x, y) => cerca(d)(x) - cerca(d)(y))[0], f = del(0.62);
    if (f) {
      const [c, t] = lienzoDe(512, 256); t.fillStyle = "#16181f"; t.fillRect(0, 0, 512, 256); t.strokeStyle = "#ffd21a"; t.lineWidth = 10; t.strokeRect(14, 14, 484, 228);
      t.shadowColor = "#ff3b30"; t.shadowBlur = 34; t.fillStyle = "#ff5a4a"; t.font = "italic 900 188px 'Barlow Condensed',Impact,sans-serif"; t.textAlign = "center"; t.textBaseline = "middle"; for (let i = 0; i < 3; i++) t.fillText("ALV", 248, 138); t.shadowBlur = 0; t.fillStyle = "#fff1ec"; t.font = "italic 900 180px 'Barlow Condensed',Impact,sans-serif"; t.fillText("ALV", 248, 138);
      const l = new T.Mesh(new T.PlaneGeometry(6.4, 3.2), new T.MeshBasicMaterial({ map: textura(c), side: T.DoubleSide })); l.position.set(f.x * 0.97, f.tope + 2.6, f.z * 0.97); l.rotation.y = f.giro; g.add(l);
    }
    const n = nevado && del(-0.42);
    if (n) { // árbol de Navidad con sus focos
      const ar = new T.Group(), verde = new T.MeshStandardMaterial({ color: col(0x1f5a35), roughness: 0.95 }), nieve = new T.MeshStandardMaterial({ color: col(0xe9f1fa), roughness: 0.9 }), l = [];
      for (let i = 0; i < 4; i++) { const rr = 2.3 - i * 0.5, y = 1.2 + i * 1.25, k = new T.Mesh(new T.ConeGeometry(rr, 2.1, 12), verde), w = new T.Mesh(new T.ConeGeometry(rr * 0.55, 1.1, 12), nieve); k.position.y = y; w.position.y = y + 0.54; ar.add(k, w); for (let b = 0; b < 12; b++) { const an = (b / 12) * Math.PI * 2 + i; l.push([Math.cos(an) * rr * 0.95, y - 0.95, Math.sin(an) * rr * 0.95, NAVIDAD[(b + i) % 5]]); } }
      const w = lote(bolita, new T.MeshBasicMaterial({ color: 0xffffff }), l.length); l.forEach((o, i) => { w.setMatrixAt(i, m.makeScale(0.26, 0.26, 0.26).setPosition(o[0], o[1], o[2])); w.setColorAt(i, col(o[3])); }); luces.push([w, l]);
      const es = halo("#ffd86a", 4, 0.95), punta = new T.Mesh(bolita, new T.MeshBasicMaterial({ color: col(0xffe27a) })); punta.scale.setScalar(0.7); punta.position.y = es.position.y = 6.3; es.rotation.y = n.giro; ar.add(w, punta, es); ar.position.set(n.x, n.tope + 0.2, n.z); g.add(ar);
    }
    // Los focos se prenden por turnos, dos veces por segundo.
    luces.forEach(([w, l]) => { let v = -1; const c = new T.Color(); w.onBeforeRender = () => { const t = QUIETO ? 0 : Math.floor(performance.now() / 520); if (t === v) return; v = t; l.forEach((o, i) => w.setColorAt(i, c.copy(col(o[3])).multiplyScalar((i + t) % 3 ? 1.1 : 0.3))); w.instanceColor.needsUpdate = true; }; });

    g.add(astroDe(hacia));
    g.userData.ciudad = true; scene.add(g);
    return g;
  }

  /**
   * Lugar del juego (?lugar=). La ciudad es la de siempre; los demás son paisajes que la sustituyen. Todo queda al fondo,
   * en el mismo arco que la ciudad: nunca entre la cámara y los personajes. La pista y sus reglas no cambian.
   * hondo: a qué profundidad queda el suelo (en Piso falso la gente cae).
   */
  function lugar(scene, op) {
    const o = op || {}; if (o.lugar) puesto = o.lugar;
    if (viva && viva.scene === scene) {
      viva.fondo = o;
      if (viva.E) {
        const giro = o.hacia === undefined ? 0 : -Math.PI / 2 - o.hacia, antes = viva.E.activo;
        viva.E.poner({ lugar: puesto, hora: viva.hora, clima: CLIMA, marco: puesto === "alturas" ? { giro, abierto: true } : Object.assign({ esc: 2, y: -(o.hondo || 0), giro, abierto: true }, o.marco) });
        if (viva.E.activo) { scene.background = null; if (!antes) viva.medir(); return viva.E; }
        viva.E = null; viva.renderer.setPixelRatio(Math.min(raiz.devicePixelRatio || 1, 1.5));
      }
    }
    const ligero = LIGERO[puesto] || "ciudad";
    return ligero === "ciudad" ? ciudad(scene, op) : paisaje(scene, ligero, op);
  }
  /** Cambia el lugar a media partida (ALVacío, en cada ronda). Con el fondo ligero se queda el que estaba. */
  const cambiarLugar = id => { if (viva && viva.E && viva.fondo && id !== puesto) lugar(viva.scene, Object.assign({}, viva.fondo, { lugar: id })); };
  /** Con escenario la luz es más fuerte: las piezas claras se bajan para no quemarse. */
  const conLuz = () => (viva && viva.E ? 0.3 : 1);
  /** Relieve y aspereza de escenario.js para las piezas de un juego (losas, muros). Con el fondo ligero se quedan lisas. */
  function conRelieve(m, id, fuerza = 1) {
    if (!viva || !viva.E) return m;
    const x = raiz.EscenarioALV.texturas(id); m.normalMap = x.normalMap; m.normalScale = new T.Vector2(fuerza, fuerza); m.roughnessMap = x.roughnessMap; m.needsUpdate = true; return m;
  }
  /** Pisos y muros que solo hacen falta con el fondo ligero: con escenario, el piso es el del lugar. */
  const deSiempre = x => { if (viva) viva.viejos.push(x); return x; };
  let base = 0; // color de la base de la pista fuera de la ciudad (en la ciudad es un edificio)
  function paisaje(scene, nombre, op) {
    base = { playa: 0xc9a66b, desierto: 0xa9603c, "bosque-nevado": 0x8794a8 }[nombre];
    const { hacia = -Math.PI / 2, abre = 1.9, lejos = 38, hondo = 1.6 } = op || {}, S = -hondo, g = new T.Group();
    let semilla = 23; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const mat = (c, mas) => new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: 0.95, flatShading: true }, mas)), piezas = new Map();
    const m = new T.Matrix4(), q = new T.Quaternion(), giro = new T.Euler();
    /** Apunta una pieza; al final cada clase se dibuja de un solo jalón. */
    const pon = (clase, geo, color, x, y, z, ex, ey, ez, ry, rx, rz) => { const k = clase + color; if (!piezas.has(k)) piezas.set(k, { geo, color, l: [] });
      piezas.get(k).l.push(m.compose(new T.Vector3(x, y, z), q.setFromEuler(giro.set(rx || 0, ry || 0, rz || 0, "YXZ")), new T.Vector3(ex, ey, ez)).clone()); };
    const cono = new T.ConeGeometry(1, 1, 7), tubo = new T.CylinderGeometry(0.8, 1, 1, 7), bola = new T.SphereGeometry(1, 14, 9), hoja = new T.SphereGeometry(1, 6, 4);
    /** n puntos repartidos en el arco, entre dos distancias; ninguno sobre la pista. */
    const reparte = (n, r0, r1, f) => { for (let i = 0; i < n; i++) { const a = hacia - abre + ((i + 0.15 + azar() * 0.7) / n) * abre * 2, r = r0 + azar() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z) < 9 && Math.abs(x) < 36 && hacia) continue; f(x, z, 0.8 + azar() * 0.5, azar() * 6.28, i); } };
    const suelo = (radio, c, y) => { const d = new T.Mesh(new T.CircleGeometry(radio, 48), mat(c)); if (amb.oscuro) d.material.color.multiplyScalar(0.4); d.rotation.x = -Math.PI / 2; d.position.y = y; g.add(d); };
    const cerca = Math.max(15, lejos - 22);
    if (nombre === "playa") {
      suelo(260, 0x1c93b4, S - 0.25); suelo(lejos + 3, 0xf3f7ee, S - 0.12); suelo(lejos + 1.6, 0xecd29a, S);
      reparte(13, cerca, lejos - 5, (x, z, t, r) => { const alto = 5.6 * t, cae = 0.16;
        for (let i = 0; i < 4; i++) pon("tronco", tubo, 0x9a7146, x + Math.cos(r) * i * i * cae, S + alto * (i + 0.5) / 4, z + Math.sin(r) * i * i * cae, 0.3, alto / 4 + 0.15, 0.3, 0);
        const cx = x + Math.cos(r) * 9 * cae, cz = z + Math.sin(r) * 9 * cae;
        for (let i = 0; i < 8; i++) { const a = r + i * Math.PI / 4; pon("palma", hoja, i % 2 ? 0x2f9a4c : 0x43b45c, cx + Math.cos(a) * 1.25 * t, S + alto - 0.12, cz - Math.sin(a) * 1.25 * t, 1.5 * t, 0.1, 0.42, a, 0, -0.38); } });
      reparte(7, cerca + 1, cerca + 8, (x, z, t, r, i) => { pon("palo", tubo, 0xf4f4f4, x, S + 1.1, z, 0.07, 2.2, 0.07, 0); pon("sombrilla", cono, [0xe8343a, 0xffc42b, 0x2f6fe0][i % 3], x, S + 2.4, z, 1.5, 0.75, 1.5, r); });
      reparte(6, lejos + 24, lejos + 44, (x, z, t, r) => { pon("isla", bola, 0x4f8f5c, x, S - 0.6, z, 9 * t, 4.2 * t, 6 * t, r); });
    } else if (nombre === "desierto") {
      suelo(260, 0xdfa866, S);
      reparte(12, lejos - 6, lejos + 18, (x, z, t, r) => pon("duna", bola, 0xe6b374, x, S - 0.5, z, 11 * t, 2.6 * t, 6 * t, r));
      reparte(8, lejos + 16, lejos + 34, (x, z, t, r) => { let y = S; [[6, 6, 0xa9502f], [5.2, 4, 0xc4673c], [4.6, 2.4, 0xdb8450]].forEach(([w, h, c]) => { pon("mesa", tubo, c, x, y + h * t / 2, z, w * t, h * t, w * t * 0.8, r); y += h * t; }); });
      reparte(15, cerca, lejos - 6, (x, z, t, r, i) => { if (i % 4 === 3) { pon("piedra", hoja, 0xb5673f, x, S + 0.3, z, 1.3 * t, 0.9 * t, 1 * t, r); return; }
        pon("cactus", bola, 0x3f8a4d, x, S + 1.7 * t, z, 0.46 * t, 2 * t, 0.46 * t, 0);
        [-1, 1].forEach(l => { const h = l > 0 ? 1.9 : 1.4; pon("cactus", bola, 0x3f8a4d, x + l * 0.62 * t, S + h * t, z, 0.5 * t, 0.24 * t, 0.26 * t, 0); pon("cactus", bola, 0x3f8a4d, x + l * 0.98 * t, S + (h + 0.55) * t, z, 0.26 * t, 0.78 * t, 0.26 * t, 0); }); });
    } else {
      suelo(260, 0xe8eff8, S);
      reparte(9, lejos + 20, lejos + 36, (x, z, t, r) => { pon("monte", cono, 0x667892, x, S + 8 * t, z, 13 * t, 17 * t, 12 * t, r); pon("cumbre", cono, 0xf6f9ff, x, S + 13.3 * t, z, 5 * t, 6.6 * t, 4.6 * t, r); });
      [[16, cerca, cerca + 7], [24, cerca + 8, lejos + 2], [30, lejos + 4, lejos + 16]].forEach(([n, r0, r1]) => reparte(n, r0, r1, (x, z, t, r) => { pon("tronco", tubo, 0x6b4630, x, S + 0.5, z, 0.3, 1.2, 0.3, 0);
        for (let i = 0; i < 3; i++) { const w = (1.9 - i * 0.5) * t, y = S + (1.7 + i * 1.35) * t; pon("pino", cono, i % 2 ? 0x2c6b48 : 0x245a3d, x, y, z, w, 2.1 * t, w, r + i); pon("copo", cono, 0xf3f8ff, x, y + 0.62 * t, z, w * 0.46, 0.95 * t, w * 0.46, r + i); } }));
      reparte(12, cerca - 1, lejos, (x, z, t, r) => pon("monticulo", bola, 0xf6faff, x, S - 0.2, z, 3 * t, 0.9 * t, 2 * t, r));
    }
    piezas.forEach(({ geo, color, l }) => { const w = lote(geo, mat(color), l.length); l.forEach((x, i) => w.setMatrixAt(i, x)); g.add(w); });
    g.add(astroDe(hacia)); g.userData.lugar = nombre; scene.add(g); return g;
  }

  /** Nieve o lluvia que cae en la escena. Todo lo mueve la tarjeta de video: cuesta un dibujo por cuadro. */
  function clima(scene, tipo) {
    const lluvia = tipo === "lluvia" || tipo === "tormenta", n = tipo === "tormenta" ? 1900 : lluvia ? 1200 : 900, P = [], F = [];
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = Math.random() * 46 - 34, f = Math.random(); P.push(x, y, z); F.push(f, 0); if (lluvia) { P.push(x, y, z); F.push(f, 1); } }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setAttribute("f", new T.Float32BufferAttribute(F, 2));
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, alto: { value: 700 } },
      vertexShader: `attribute vec2 f; uniform float t, alto; varying float a; void main(){ vec3 p = position;
        ${lluvia ? "p.y = mod(p.y - t * (17. + f.x * 6.), 30.) - 8. + f.y * 1.05; p.x += f.y * " + (tipo === "tormenta" ? ".34" : ".08") + ";" : "p.y = mod(p.y - t * (1.1 + f.x * 1.3), 30.) - 8.; p.x += sin(t * (.4 + f.x) + f.x * 40.) * .7; p.z += cos(t * .5 + f.x * 60.) * .4;"}
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; a = smoothstep(2., 7., -v.z) * ${lluvia ? (tipo === "tormenta" ? ".6" : ".5") : "(.45 + f.x * .5)"}; gl_PointSize = clamp((.07 + f.x * .09) * alto / -v.z, 1.5, 11.); }`,
      fragmentShader: lluvia ? "varying float a; void main(){ gl_FragColor = vec4(.75,.84,1.,a); }" : "varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1.,1.,1., a * smoothstep(.5, .18, d)); }" });
    const o = lluvia ? new T.LineSegments(geo, mat) : new T.Points(geo, mat); o.frustumCulled = false; o.renderOrder = 5; const t0 = performance.now(), tam = new T.Vector2();
    o.onBeforeRender = r0 => { mat.uniforms.t.value = QUIETO ? 9 : (performance.now() - t0) / 1000 + 30; r0.getDrawingBufferSize(tam); mat.uniforms.alto.value = tam.y * 1.7; };
    scene.add(o); return o;
  }

  /** Concreto gastado: manchas, grietas y juntas. Se multiplica por el color de cada losa. */
  let gastado = null;
  function concreto() {
    if (gastado) return gastado;
    const [c, g] = lienzoDe(512, 512); let s = 3; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = "#dcdad6"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 220; i++) { const x = azar() * 512, y = azar() * 512, r = 10 + azar() * 70, d = g.createRadialGradient(x, y, 0, x, y, r), o = azar() < 0.6; d.addColorStop(0, o ? "rgba(70,68,70,.10)" : "rgba(255,255,255,.12)"); d.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = azar() < 0.5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.14)"; g.fillRect(azar() * 512, azar() * 512, 1.6, 1.6); }
    g.strokeStyle = "rgba(40,38,40,.35)"; g.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = azar() * 512, y = azar() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo((x += (azar() - 0.5) * 60), (y += azar() * 34)); g.stroke(); }
    return (gastado = textura(c, true));
  }
  /** Edificio debajo de la azotea, con la misma clase de fachada que los demás. */
  function edificio(ancho, alto, fondo, cual) { const b = bloques(); b.caja(0, 0, 0, ancho, alto, fondo, -alto, new T.Color(1, 1, 1), 2, amb.muro * 0.9); return b.malla(fachadas()[cual || 0]); }

  /** Azotea de losas de concreto, con cornisa, su edificio debajo y nieve acumulada atrás en temporada. */
  function losas(ancho, fondo, color1, color2) {
    const g = new T.Group(), t = 2, nevado = CLIMA === "nieve", gris = amb.oscuro ? 0x8d8f9a : 0xa9a7a2;
    // El color que pide cada juego queda como un tono: el piso es concreto.
    const mat = c => new T.MeshStandardMaterial({ color: col(gris).lerp(col(c), 0.3), map: concreto(), roughness: nevado ? 0.7 : 0.88 }), m1 = mat(color1), m2 = mat(color2), nx = Math.ceil(ancho / t), nz = Math.ceil(fondo / t), m = new T.Matrix4(), q = new T.Quaternion(), giros = new T.Vector3(0, 1, 0);
    [m1, m2].forEach((mm, par) => { const l = lote(new T.BoxGeometry(t - 0.05, 0.3, t - 0.05), mm, Math.ceil((nx * nz) / 2) + 1); let k = 0;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2 === par) l.setMatrixAt(k++, m.compose(new T.Vector3(-ancho / 2 + t / 2 + i * t, -0.15, -fondo / 2 + t / 2 + j * t), q.setFromAxisAngle(giros, ((i * 7 + j * 3) % 4) * Math.PI / 2), new T.Vector3(1, 1, 1)));
      l.count = k; l.receiveShadow = true; g.add(l); });
    const obra = new T.MeshStandardMaterial({ color: col(gris).multiplyScalar(0.72), map: concreto(), roughness: 0.92 });
    const pretil = new T.Mesh(new T.BoxGeometry(ancho + 0.3, 0.62, 0.42), obra); pretil.position.set(0, 0.16, -fondo / 2 - 0.12); pretil.receiveShadow = true; g.add(pretil);
    const cornisa = new T.Mesh(new T.BoxGeometry(ancho + 0.3, 0.34, 0.3), obra); cornisa.position.set(0, -0.36, fondo / 2 - 0.08); g.add(cornisa);
    if (nevado) {
      const nieve = new T.MeshStandardMaterial({ color: col(0xeaf1fb), roughness: 0.95 }), tapa = new T.Mesh(new T.BoxGeometry(ancho + 0.36, 0.16, 0.5), nieve); tapa.position.set(0, 0.54, -fondo / 2 - 0.12); tapa.receiveShadow = true; g.add(tapa);
      const monton = lote(new T.SphereGeometry(0.5, 12, 8), nieve, Math.ceil(ancho * 1.2)); let s = 9; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647); // contra el pretil, donde nadie juega
      for (let i = 0; i < monton.count; i++) monton.setMatrixAt(i, m.compose(new T.Vector3(-ancho / 2 + azar() * ancho, 0, -fondo / 2 + 0.12 + azar() * 0.2), q.identity(), new T.Vector3(1.4 + azar() * 2, 0.35 + azar() * 0.5, 0.7 + azar() * 0.5))); monton.receiveShadow = true; g.add(monton);
      const orilla = new T.Mesh(new T.BoxGeometry(ancho + 0.32, 0.09, 0.32), nieve); orilla.position.set(0, -0.17, fondo / 2 - 0.05); g.add(orilla);
    }
    const muro = base ? new T.Mesh(new T.BoxGeometry(ancho - 0.6, 60, fondo - 0.6), new T.MeshStandardMaterial({ color: col(base), map: concreto(), roughness: 0.95 })) : edificio(ancho - 0.6, 30, fondo - 0.6, 0); muro.position.y = base ? -30.3 : -0.3; g.add(muro);
    return g;
  }

  /** Pista de la bala: tarima larga con franja por donde pasa la bala y luces de aviso a los lados. */
  function pista(scene, largo, op) {
    lugar(scene, op);
    const g = new T.Group();
    g.add(deSiempre(losas(Math.ceil((largo + 14) / 2) * 2, 10, 0x3b4170, 0x343a66)));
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
  function cuarto(scene, forma, ancho, fondo, radio, op) {
    lugar(scene, op);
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
    const tapa = new T.Mesh(new T.CircleGeometry(0.985, 64), new T.MeshStandardMaterial({ map: tx, color: new T.Color().setScalar(conLuz()), roughness: 0.75 }));
    tapa.rotation.x = -Math.PI / 2; tapa.position.y = 0.006; tapa.receiveShadow = true; arriba.add(tapa);
    const aro = new T.Mesh(new T.TorusGeometry(0.98, 0.02, 8, 64), new T.MeshStandardMaterial({ color: col(0xffcf2e), emissive: col(0x553300) }));
    aro.rotation.x = Math.PI / 2; aro.position.y = 0.02; arriba.add(aro);
    const centro = new T.Mesh(new T.CircleGeometry(0.2, 40), new T.MeshStandardMaterial({ color: col(0xffcf2e), roughness: 0.7 }));
    centro.rotation.x = -Math.PI / 2; centro.position.y = 0.012; centro.receiveShadow = true; arriba.add(centro);
    g.add(arriba);
    // Edificio debajo: torre angosta con ventanas, para que se vea la altura.
    const torre = edificio(radio * 1.1, 60, radio * 1.1, 3); torre.position.y = -1.2; g.add(torre);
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

  raiz.EscenaMJ = { get clima() { return TECHO.includes(puesto) ? "despejado" : CLIMA; }, lugarPedido: pedido, lugares: Object.keys(LIGERO), cambiarLugar, conRelieve, conLuz, deSiempre, crear, ciudad, lugar, edificio, losas, pista, bala, cuarto, azotea, aro, pisoSombra };
})(typeof self !== "undefined" ? self : this);
