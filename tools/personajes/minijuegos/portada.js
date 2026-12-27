// Portada de ALV (Elías, 24 dic 2026): la azotea de noche, tarde o día con tu personaje al centro y otros haciendo lo suyo.
// Thor levanta el martillo, Spider-Man se mece colgado y Banner se vuelve Hulk. No sabe nada de la cuenta: la app le manda
// de dónde bajar las figuras y cuál es la tuya. Avisa «listo», «fallo» o «lento» y la app decide qué hacer. Sin figuras (no hay sesión) se ve la azotea sola.
import { crearEfectos } from "./efectos-mj.js";
import { crearMartillo } from "./martillo.js";
import { elegirElenco } from "/src/personajes/minijuegos/elenco.ts";
import { tallaDe } from "/src/personajes/tallas.ts";

const q = new URLSearchParams(location.search), avisar = tipo => parent.postMessage({ origen: "portada", tipo }, location.origin);
const entre = (a, b) => a + Math.random() * (b - a), liso = k => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
const lin = c => new THREE.Color(c).convertSRGBToLinear();
const BAJA = q.get("calidad") === "baja", MEDIA = BAJA || q.get("calidad") === "media", OSCURO = q.get("ambiente") !== "dia";

function montar() {
  const escena = EscenaMJ.crear(document.getElementById("lienzo"), { fov: 30, sinClima: true }), { scene, camera } = escena;
  if (MEDIA) { escena.renderer.setPixelRatio(BAJA ? 0.7 : 1); if (BAJA) escena.renderer.shadowMap.enabled = false; escena.clave.shadow.mapSize.set(1024, 1024); escena.medir(); }
  EscenaMJ.ciudad(scene, { abre: 2.2 });
  const piso = EscenaMJ.losas(34, 14, OSCURO ? 0x3b4170 : 0x5b68d6, OSCURO ? 0x343a66 : 0x4a55b8); piso.position.z = -1.5; scene.add(piso);
  const fx = crearEfectos(escena), actores = [];
  adornar(scene, escena);

  // ---------- Encuadre: los pies caen arriba del botón y las cabezas abajo del logo ----------
  const mira = new THREE.Vector3(), puntero = { x: 0, y: 0, sx: 0, sy: 0 };
  let t = 0, entra = -1;
  function encuadre() {
    const w = innerWidth, h = innerHeight, parada = w < h;
    const abajo = parada ? 1 - 168 / h : h <= 480 ? 0.7 : 0.8, arriba = parada ? Math.max(0.3, 1 - (190 + w * 0.62) / h) : h <= 480 ? 0.4 : 0.44;
    // Alto visible para que quepan 3.4 de alto en esa franja y el ancho del grupo.
    return { alto: Math.max(3.4 / (abajo - arriba), (parada ? 6.1 : 12.5) / (w / h)), abajo };
  }
  escena.alCuadro(dt => {
    t += dt;
    puntero.sx += (puntero.x - puntero.sx) * Math.min(1, dt * 3); puntero.sy += (puntero.y - puntero.sy) * Math.min(1, dt * 3);
    const e = encuadre(), k = entra < 0 ? 0 : liso((t - entra) / 0.75), d = e.alto / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const giro = Math.sin(t * 0.16) * 0.2 + puntero.sx * 0.07, medio = e.alto * (e.abajo - 0.5);
    const lejos = d * (1 - k * 0.76) * (1 + Math.sin(t * 0.11) * 0.03);
    mira.set(0, medio * (1 - k) + 1.6 * k, 1.3); // gira alrededor de tu personaje: siempre queda al centro
    camera.position.set(mira.x + Math.sin(giro * (1 - k)) * lejos, mira.y + (0.9 - puntero.sy * 0.35) * (1 - k * 0.7), mira.z + Math.cos(giro * (1 - k)) * lejos);
    camera.lookAt(mira);
    actores.forEach(a => a.cuadro(dt));
  });

  // ---------- Los personajes ----------
  let catalogo = new Map();
  const traer = async id => { const x = catalogo.get(id), f = await FigurasMJ.crear(x.ficha, { base: x.base, idFigura: "portada-" + id, talla: tallaDe(id), poderes: [], movs: [] }); f.anim("reposo", { mezcla: 0 }); return f; };
  const poner = (f, x, z, giro = 0) => { f.obj.position.set(x, 0, z); f.obj.rotation.set(0, giro, 0); scene.add(f.obj); };

  /** El tuyo: saluda al llegar y de vez en cuando festeja. */
  async function centro(id) {
    const f = await traer(id); poner(f, 0, 1.3);
    const aro = EscenaMJ.aro("#ffd21a", Math.max(0.9, f.ancho() * 0.55)); aro.position.set(0, 0.03, 1.3); scene.add(aro);
    let falta = 0.7, vez = 0;
    actores.push({ cuadro(dt) {
      f.update(dt); aro.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
      if ((falta -= dt) > 0 || entra >= 0) return;
      const cual = vez++ % 2 ? "festejo" : "saludo"; falta = 8 + Math.random() * 3;
      f.anim(f.tiene(cual) ? cual : "festejo", { mezcla: 0.2, luego: () => f.anim("reposo", { mezcla: 0.3 }) });
    } });
    fx.onda(0, 0, 1.3, { color: "#ffd21a", radio: 3 });
  }

  const PAPEL = {
    /** Levanta el martillo de la piedra a jalones, lo alza entre rayos y vuelve a empezar. */
    async martillo([id], x, z) {
      const f = await traer(id); poner(f, x, z);
      const j = { x, z, figura: f, color: { base: "#e8343a" } };
      let m = crearMartillo(scene, j), r = 0, paso = 0;
      actores.push({ cuadro(dt) {
        f.update(dt); r += dt; m.cuadro(dt, paso ? 0.4 : 0.8);
        if (paso < 4 && r > 1 + paso * 0.8) { paso++; m.altura(paso * 25, 60); m.tiron(0.8); m.cargar(1); }
        else if (paso === 4 && r > 4.6) { paso = 5; m.alzar(); }
        else if (paso === 5 && r > 5.4) { paso = 6; const c = m.cabeza(); chispa({ x: c.x + entre(-2, 2), y: 16, z: c.z }, c, 0.09); fx.onda(x, 0, z, { color: "#8fd0ff", radio: 4 }); fx.romper(x, 0.5, z, { n: 10, colores: ["#98a1b6", "#7d869c"], tam: 0.2 }); luz(c.x, c.y, c.z + 1.5, 0x8fd0ff); }
        else if (paso === 6 && Math.random() < dt * 3) { const c = m.cabeza(); chispa(c, { x: c.x + entre(-2, 2), y: c.y + entre(0.4, 2), z: c.z }, 0.035); }
        if (paso === 6 && r > 10.5) { paso = 7; m.soltar(); }
        if (paso === 7 && r > 12.5) { m.quitar(); f.obj.position.set(x, 0, z); m = crearMartillo(scene, j); r = 0; paso = 0; }
      } });
    },
    /** De cabeza, colgado de su telaraña. */
    async colgado([id], x, z) {
      const f = await traer(id), eje = new THREE.Group(), LARGO = 9, bajo = (innerWidth < innerHeight ? 0.75 : 1.1) + f.alto(); // la cabeza a la altura de los demás: arriba va el logo
      eje.position.set(x, bajo + LARGO, z); scene.add(eje);
      const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, LARGO, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); hilo.position.y = -LARGO / 2; eje.add(hilo);
      f.obj.position.set(0, -LARGO, 0); f.obj.rotation.set(0, 0, Math.PI); eje.add(f.obj);
      const empieza = t;
      actores.push({ cuadro(dt) { f.update(dt); const u = t - empieza; eje.rotation.z = Math.sin(u * 1.15) * 0.075; eje.rotation.y = Math.sin(u * 0.5) * 0.35; eje.position.y = bajo + LARGO + (1 - liso(u / 0.9)) * 9; } });
    },
    /** Se enoja, tiembla y crece; al rato se calma. */
    async gigante([antes, despues], x, z) {
      const [a, b] = [await traer(antes), await traer(despues)]; poner(a, x, z, -0.25); poner(b, x, z, -0.25); b.obj.visible = false;
      let r = 0, paso = 0;
      const cambio = grande => { a.obj.visible = !grande; b.obj.visible = grande; a.obj.position.x = x; fx.romper(x, 1.6, z, { n: 16, colores: grande ? ["#4caf3a", "#7ed957", "#7a4fc0"] : ["#ffffff", "#c9b8ff"], tam: 0.24 }); fx.levantar(x, 0, z, { n: 14, tam: 0.9, color: grande ? "#a8e68a" : "#e9e4f2", ancho: 1.6 }); };
      actores.push({ cuadro(dt) {
        a.update(dt); b.update(dt); r += dt;
        if (paso === 0 && r > 2.5) { paso = 1; a.anim("nervios", { mezcla: 0.2 }); }
        if (paso === 1) { const f = liso((r - 2.5) / 1.8); a.obj.position.x = x + Math.sin(r * 55) * 0.06 * f; if (Math.random() < dt * 5 * f) luz(x, 1.6, z + 1.2, 0x5fe04a); }
        if (paso === 1 && r > 4.4) { paso = 2; cambio(true); b.anim("festejo", { mezcla: 0, luego: () => b.anim("reposo", { mezcla: 0.3 }) }); fx.onda(x, 0, z, { color: "#7ed957", radio: 5 }); luz(x, 2, z + 2, 0x5fe04a); }
        if (paso === 2) { const k = Math.min(1, (r - 4.4) / 0.5); b.obj.scale.setScalar(escB * (0.5 + 0.5 * (1 - (1 - k) ** 3) + Math.sin(k * Math.PI) * 0.08)); }
        if (paso === 2 && r > 14) { b.obj.scale.setScalar(escB); cambio(false); a.anim("reposo", { mezcla: 0 }); r = 0; paso = 0; }
      } });
      const escB = b.obj.scale.x;
    },
  };
  /** Rayo quebrado. */
  function chispa(a, b, grueso) {
    let p = { ...a }; const n = 5;
    for (let i = 1; i <= n; i++) { const k = i / n, s = i < n ? 0.5 : 0, c = { x: a.x + (b.x - a.x) * k + entre(-s, s), y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; fx.rayo(p, c, { color: "#bfe6ff", grueso, dura: 0.3 }); p = c; }
  }
  // Una sola luz de destello, siempre puesta: agregar y quitar luces obliga a recompilar los materiales.
  const destello = new THREE.PointLight(0xffffff, 0, 14, 1.6); scene.add(destello);
  escena.alCuadro(dt => { destello.intensity = Math.max(0, destello.intensity - dt * 9); });
  function luz(x, y, z, color) { destello.color.set(color); destello.position.set(x, y, z); destello.intensity = 4; }

  let corriendo = false;
  async function elenco(d) {
    if (corriendo) return;
    corriendo = true;
    if (typeof d.fuente !== "string") { avisar("listo"); medirRitmo(); return; }
    try {
      catalogo = await FigurasMJ.indice(new URL(d.fuente, location.href).href.replace(/\/?$/, "/"));
      const parada = innerWidth < innerHeight, e = elegirElenco(id => catalogo.has(id), typeof d.mio === "string" ? d.mio : null, parada);
      if (!e.centro) { avisar("fallo"); return; }
      try { await centro(e.centro); } catch (err) { console.warn("portada", e.centro, err); avisar("fallo"); return; }
      avisar("listo"); medirRitmo();
      // Los demás van llegando de uno en uno, sin detener la portada.
      const lugar = { martillo: parada ? [-1.75, -0.4] : [-3.7, 0.2], colgado: parada ? [1.75, -0.4] : [3.3, -0.4], gigante: parada ? [1.8, -1.6] : [e.actores.some(a => a.papel === "colgado") ? 6.2 : 4.3, -1.4] };
      for (const a of e.actores) { if (entra >= 0) return; try { await PAPEL[a.papel](a.ids, ...lugar[a.papel]); } catch (err) { console.warn("portada", a.ids, err); } }
    } catch (err) { console.warn("portada", err); avisar("fallo"); }
  }
  /** Equipo lento: si el cuadro típico (la mediana, un tropiezo no cuenta) baja de 18 por segundo, la app la pide más sencilla. */
  function medirRitmo() {
    const cuadros = []; let antes = performance.now(), espera = 1.5, suma = 0;
    const ver = ahora => {
      const dt = (ahora - antes) / 1000; antes = ahora;
      if (dt < 0.5 && !document.hidden) { if (espera > 0) espera -= dt; else { cuadros.push(dt); suma += dt; } }
      if (suma < 3) requestAnimationFrame(ver); else if (cuadros.sort((x, y) => x - y)[cuadros.length >> 1] > 1 / (BAJA ? 10 : 18)) avisar("lento");
    };
    requestAnimationFrame(ver);
  }
  addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== parent || !e.data || e.data.origen !== "alv") return;
    if (e.data.tipo === "elenco") void elenco(e.data);
    if (e.data.tipo === "mirar" && Number.isFinite(e.data.x) && Number.isFinite(e.data.y)) { puntero.x = e.data.x; puntero.y = e.data.y; }
    if (e.data.tipo === "entrar" && entra < 0) { entra = t; fx.confeti(0, 0, 2.5, { ancho: 3, tandas: 2 }); }
  });
  // Al girar el celular cambia el elenco y su lugar: se arma de nuevo (la app vuelve a mandar los datos).
  const parada0 = innerWidth < innerHeight; let giro = 0;
  addEventListener("resize", () => { clearTimeout(giro); giro = setTimeout(() => { if (entra < 0 && innerWidth < innerHeight !== parada0) location.reload(); }, 300); });
  // Confeti de vez en cuando.
  const fiesta = () => { if (entra < 0) { fx.confeti(entre(-4, 4), 1.5, 0, { ancho: 6, tandas: 3 }); fx.despues(9, fiesta); } }; fx.despues(3, fiesta);
  window.__portada = { escena, actores, elenco, get t() { return t; } };
  avisar("puesta");
}

/** Focos colgados entre postes y, sin sol, dos reflectores que barren el cielo. */
function adornar(scene, escena) {
  const metal = new THREE.MeshStandardMaterial({ color: lin("#232848"), roughness: 0.7 }), COL = ["#ffd21a", "#e8343a", "#2f7cf0", "#3fd07a", "#ff8a1f"];
  const postes = [-13, -4.4, 4.4, 13], alto = 6.6, z = -6.5, focos = [];
  postes.forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, alto, 8), metal); p.position.set(x, alto / 2, z); scene.add(p); });
  for (let i = 0; i < postes.length - 1; i++) for (let k = 0; k <= 12; k++) { const u = k / 12; focos.push([postes[i] + (postes[i + 1] - postes[i]) * u, alto - Math.sin(u * Math.PI) * 1.5]); }
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial(), focos.length), M = new THREE.Matrix4();
  focos.forEach(([x, y], i) => { m.setMatrixAt(i, M.makeTranslation(x, y, z)); m.setColorAt(i, lin(COL[i % COL.length])); }); scene.add(m);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(focos.flatMap((f, i) => (i && i % 13 ? [focos[i - 1], f] : [])).map(([x, y]) => new THREE.Vector3(x, y + 0.12, z))), new THREE.LineBasicMaterial({ color: 0x0d0e1a })));
  let r = 0, tanda = -1;
  const haces = OSCURO ? [-11, 11].map((x, i) => {
    const g = new THREE.ConeGeometry(2.4, 34, 24, 1, true).translate(0, 17, 0).rotateX(Math.PI).translate(0, 34, 0);
    const h = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: lin(i ? "#7fb4ff" : "#ffe08a"), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    h.position.set(x, 0, -9); scene.add(h); return h;
  }) : [];
  const c = new THREE.Color();
  escena.alCuadro(dt => {
    r += dt; haces.forEach((h, i) => { h.rotation.z = Math.sin(r * 0.45 + i * 2.1) * 0.42; });
    const v = Math.floor(r * 2); if (v === tanda) return; tanda = v;
    focos.forEach((_, i) => m.setColorAt(i, c.copy(lin(COL[i % COL.length])).multiplyScalar((i + v) % 3 ? 1.15 : 0.35))); m.instanceColor.needsUpdate = true;
  });
}

try { if (!self.EscenaMJ || !self.FigurasMJ) throw new Error("sin motor 3D"); montar(); } catch (e) { console.warn("portada", e); avisar("fallo"); }
