// Foro 3D de piezas (prototipo aprobado por Elías, 23 dic 2026): pared y piso de piezas que se voltean al cambiar de
// sección, faros, contraluces y una columna de ladrillos donde se para tu figura. La figura sigue siendo la escena de
// siempre (minifig/escena.html), encima y transparente: aquí se le dice dónde van sus pies y se dibuja su sombra.
// three.js r128 llega como script global (el mismo archivo que usa la figura), por eso va sin tipos.
import { ALTO, ANCHO, DIBUJO as DEL_MENU, K, LUZ as LUZ_MENU, PISO as PISO_MENU, azar, lineal, mezclar, type SeccionMenu, type Tono } from "./dibujos";
import { DIBUJO_PARTIDA, LUZ_PARTIDA, PISO_PARTIDA } from "./dibujosPartida";
import { columnaEn, escalaFigura, paredLobby, queCambio, type ForoLobby } from "./lobby";
import type { ParedPartida } from "./partida";
import { tinte } from "./tinte";
import type { Utileria } from "./lugares";
import { CASA, ENCUADRE, PASO_LUGAR, esInicio, lugarDe, lugarEn, lugarX, type VistaForo } from "./vista";

export type Escena = SeccionMenu | ParedPartida;
const DIBUJO = { ...DEL_MENU, ...DIBUJO_PARTIDA }, LUZ = { ...LUZ_MENU, ...LUZ_PARTIDA }, PISO = { ...PISO_MENU, ...PISO_PARTIDA };
const LUZ_LOBBY = ["#ffe2b8", "#9fc0ff"] as const;

/** Pies de la figura en la ventana y cuánto mide (px). */
export interface PuntoPodio { x: number; y: number; alto: number }
export interface OpcionesForo { calidad: "alta" | "media" | "baja"; tactil: boolean; quieto: boolean;
  /** Fondo de la partida: sin columna, cámara al centro y ritmo bajo en reposo (la partida dura mucho y el celular se calienta). */ partida?: boolean;
  /** Dibujo con el que abre. */ inicial?: Escena;
  /** El lobby: una columna de color y un podio por jugador (lobby.ts). */ lobby?: ForoLobby }
export interface MotorForo {
  /** Cambia el dibujo; las piezas se voltean en onda desde ese punto de la ventana. */
  ir(s: Escena, x?: number, y?: number): void;
  /** Las piezas se voltean en onda sin cambiar de dibujo (ronda nueva). */
  ola(x?: number, y?: number): void;
  /** Lobby: llegó, se fue o dio listo alguien. Solo se voltea su columna. */
  lobby(e: ForoLobby): void;
  /** Menú: la cámara camina al lugar de la sección y toma su encuadre (vista.ts). */
  vista(v: VistaForo): void;
  /** Brinco de cámara y lluvia de piezas. */
  fiesta(): void;
  pausa(si: boolean): void;
  alPodio(f: (p: PuntoPodio) => void): () => void;
  destruir(): void;
}

const PX = .5, Z0 = -4.2, LARGO_PISO = 27, ANCHO_PISO = 32, N_LADRILLOS = 8, N_PODIOS = 8, N_VUELAN = 70;
/** Donde pisa la figura y cuánto mide (igual que en la escena de la figura: 2.7 de los pies al casco). */
const PODIO = { x: 0, y: .6, z: 1.9 }, ALTO_FIGURA = 2.7;
const easeIO = (p: number) => (p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
/** Camina hasta `meta` sin pasarse ni brincar aunque la meta cambie a medio camino (resorte sin rebote). */
const caminar = (e: { x: number; v: number }, meta: number, tarda: number, dt: number) => {
  const w = 2 / tarda, k = w * dt, f = 1 / (1 + k + .48 * k * k + .235 * k * k * k), d = e.x - meta, j = (e.v + w * d) * dt;
  e.v = (e.v - w * j) * f; e.x = meta + (d + j) * f; if (Math.abs(e.x - meta) < .004 && Math.abs(e.v) < .02) { e.x = meta; e.v = 0; }
};
const suave = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function crearForo(T: any, lienzo: HTMLCanvasElement, op: OpcionesForo): MotorForo {
  const pobre = op.tactil || op.calidad !== "alta";
  const R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.LinearToneMapping; R.toneMappingExposure = .87;
  R.shadowMap.enabled = op.calidad !== "baja"; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  let densidad = Math.min(devicePixelRatio || 1, op.calidad === "baja" ? 1 : pobre ? 1.5 : 1.75);
  R.setPixelRatio(densidad);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 80); S.background = new T.Color(0x07070f);

  // Reflejos: cajas de luz de estudio.
  const pm = new T.PMREMGenerator(R), est = new T.Scene();
  const caja = (x: number, y: number, z: number, a: number, b: number, c: number, i: number, col = 0xffffff) => {
    const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(i) })); m.position.set(x, y, z); est.add(m);
  };
  est.add(new T.Mesh(new T.BoxGeometry(30, 20, 30), new T.MeshBasicMaterial({ color: 0x232636, side: T.BackSide })));
  caja(0, 9, 4, 12, .3, 4, 5); caja(-12, 3, 5, .3, 8, 5, 3, 0xffe2b8); caja(12, 3, 5, .3, 8, 5, 2.4, 0xb8ccff); caja(0, 3, 14, 10, 5, .3, 1.1);
  const reflejo = pm.fromScene(est, .03); S.environment = reflejo.texture; pm.dispose();

  // Luces.
  S.add(new T.HemisphereLight(0xe8ecff, 0x2a2238, .3));
  const clave = new T.SpotLight(0xfff0da, 1.75, 60, .5, .75, 0); clave.position.set(-5.5, 11, 11); clave.target.position.set(0, 1, -1);
  clave.castShadow = R.shadowMap.enabled; clave.shadow.mapSize.set(pobre ? 1024 : 2048, pobre ? 1024 : 2048); clave.shadow.bias = -.0004; clave.shadow.normalBias = .03;
  clave.shadow.camera.near = 4; clave.shadow.camera.far = 32; S.add(clave, clave.target);
  const contras = [-9, 9].map((x, i) => { const l = new T.SpotLight(lineal2((op.lobby ? LUZ_LOBBY : LUZ[op.inicial ?? "jugar"])[i]!), 2.2, 40, .7, .8, 0); l.position.set(x, 7, -3); l.target.position.set(0, 1.6, .6); S.add(l, l.target); return l; });
  function lineal2(h: string) { const c = lineal(h); return new T.Color(c[0], c[1], c[2]); }

  // Piezas.
  const bloque = (w: number, h: number, d: number, r: number) => {
    const f = new T.Shape(), a = w / 2 - r, b = h / 2 - r; f.moveTo(-a, -b); f.lineTo(a, -b); f.lineTo(a, b); f.lineTo(-a, b); f.lineTo(-a, -b);
    const g = new T.ExtrudeGeometry(f, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: pobre ? 1 : 2, steps: 1 }); g.translate(0, 0, -d / 2 + r); return g;
  };
  const plast = (o = {}) => new T.MeshStandardMaterial(Object.assign({ roughness: .3, metalness: 0, envMapIntensity: .6 }, o));
  const M4 = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E3 = new T.Euler(), V = new T.Vector3(), C = new T.Color();
  const mallas: unknown[] = [];
  const inst = (g: unknown, m: unknown, n: number, sombra = true) => {
    const i = new T.InstancedMesh(g, m, n); i.castShadow = sombra; i.receiveShadow = true; i.frustumCulled = false;
    i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.setColorAt(0, C.set(0xffffff)); i.instanceColor.setUsage(T.DynamicDrawUsage); S.add(i); mallas.push(i); return i;
  };
  const lados = pobre ? 10 : 14;
  const pared = inst(bloque(.492, .492, .3, .02), plast(), ANCHO * ALTO), postes = inst(new T.CylinderGeometry(.148, .148, .1, lados).rotateX(Math.PI / 2), plast(), ANCHO * ALTO, false);
  const piso = inst(bloque(.992, .992, .3, .022).rotateX(-Math.PI / 2), plast({ roughness: .15, envMapIntensity: .9 }), ANCHO_PISO * LARGO_PISO);
  const ladr = inst(bloque(.985, .485, .985, .025), plast(), op.lobby ? N_PODIOS * 8 : N_LADRILLOS), tapas = inst(new T.CylinderGeometry(.15, .15, .1, lados), plast(), op.lobby ? N_PODIOS * 16 : N_LADRILLOS * 4, false);
  const vuelan = inst(bloque(.3, .18, .3, .02), plast(), N_VUELAN); vuelan.count = 0;

  // Columna de tu figura: se arma una vez; en el menú se muda de lugar cuando no se ve (colocarColumna).
  if (op.partida) { ladr.count = 0; tapas.count = 0; } else {
    let n = 0;
    for (let q = 0; q < 4; q++, n++) {
      const x = PODIO.x + (q & 1 ? .5 : -.5), z = PODIO.z + (q & 2 ? .5 : -.5); Q.identity(); V.set(1, 1, 1); C.setRGB(...K.blanco);
      P.set(x, .25, z); M4.compose(P, Q, V); ladr.setMatrixAt(n, M4); ladr.setColorAt(n, C);
      for (let k = 0; k < 4; k++) { P.set(x + (k & 1 ? .25 : -.25), .54, z + (k & 2 ? .25 : -.25)); M4.compose(P, Q, V); tapas.setMatrixAt(n * 4 + k, M4); tapas.setColorAt(n * 4 + k, C); }
    }
    ladr.count = n; tapas.count = n * 4;
  }
  // Silueta invisible que solo hace la sombra de la figura en el piso, la columna y la pared.
  const silueta = new T.Group();
  if (!op.partida) {
    const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), g = silueta;
    const pon = (geo: unknown, x: number, y: number, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); };
    pon(new T.BoxGeometry(.5, .95, .5), -.27, .48); pon(new T.BoxGeometry(.5, .95, .5), .27, .48); pon(new T.CylinderGeometry(.42, .62, .85, 4).rotateY(Math.PI / 4), 0, 1.36);
    pon(new T.BoxGeometry(.24, .85, .3), -.72, 1.3, -.28); pon(new T.BoxGeometry(.24, .85, .3), .72, 1.3, .28); pon(new T.CylinderGeometry(.4, .4, .75, 18), 0, 2.2);
    g.position.set(PODIO.x, PODIO.y, PODIO.z); S.add(g);
  }

  // Lobby: las mismas siluetas, una por jugador (cuerpo y cabeza).
  const sombras = op.lobby ? [inst(new T.BoxGeometry(1.15, 1.75, .5).translate(0, .9, 0), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N_PODIOS), inst(new T.CylinderGeometry(.42, .42, .8, 18).translate(0, 2.2, 0), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N_PODIOS)] : [];

  // Faros de la parrilla con su haz.
  const faros = [-6, -2, 2, 6].map((x, i) => {
    const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(.3, .38, .8, 20), new T.MeshStandardMaterial({ color: 0x14151c, roughness: .5 })), l = new T.Mesh(new T.CircleGeometry(.3, 24), new T.MeshBasicMaterial({ color: 0xffffff }));
    l.rotation.x = Math.PI / 2; l.position.y = -.41;
    const cono = new T.Mesh(new T.ConeGeometry(1.7, 11, 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, f: { value: .2 } },
      vertexShader: "varying float v;varying vec3 n;varying vec3 e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
      fragmentShader: "uniform vec3 c;uniform float f;varying float v;varying vec3 n;varying vec3 e;void main(){float b=pow(abs(dot(n,e)),1.6);gl_FragColor=vec4(c*b*v*v*f,1.);}" }));
    cono.position.y = -5.9; g.add(c, l, cono); g.position.set(x, 8.4, -2.4); S.add(g); return { g, cono, l, i };
  });

  // ---------- estado ----------
  let sec: Escena = op.inicial ?? "jugar", ahora = 0, cambio = -9, sacude = 0, pausado = false, muerto = false, vueltas = 0;
  // El escenario largo del menú: qué dibujo tiene cada lugar, en cuál estás y por dónde va la cámara. La partida y el lobby
  // solo usan el primero. Lo pedido se resuelve al dibujar: `vista` e `ir` llegan en dos llamadas seguidas.
  const lugs = (op.partida ? [sec] : CASA).map(s => ({ sec: s as Escena, ant: s as Escena, cambio: -9, ox: ANCHO / 2, oy: 8 }));
  let lugar = 0, pendiente = true, tocado: { x?: number; y?: number } = {}, podX = 0, alza = 1, tras: VistaForo = "inicio"; const viaje = { x: 0, v: 0 };
  let util: Utileria | null = null, pedida = false, arriba = 0;
  const vuela = Array.from({ length: N_VUELAN }, () => ({ v: 0, p: new T.Vector3(), q: new T.Euler(), w: new T.Vector3(), d: new T.Vector3(), c: K.amar as Tono }));
  let sigVuela = 0;
  const estallar = (x: number, y: number, z: number, n: number) => {
    if (op.quieto) return;
    const cols = [K.amar, K.rosa, K.cian, K.blanco, K.azul];
    for (let i = 0; i < n; i++) { const b = vuela[sigVuela++ % N_VUELAN]!, a = Math.random() * 6.28, f = 2 + Math.random() * 4; b.v = 2.4 + Math.random(); b.p.set(x, y, z); b.d.set(Math.cos(a) * f, 4 + Math.random() * 6, Math.sin(a) * f * .7 + 1.2); b.w.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6); b.c = cols[i % cols.length]!; }
  };
  // Encuadre del menú: lo que se ve ahora y a dónde va. En una sección la columna se hunde y la pared baja su ritmo.
  let vista: VistaForo = "inicio", llego = 0; const enc = { lado: 0, ...ENCUADRE.inicio.ancho }; let encListo = false;
  const enMenu = !op.partida && !op.lobby, calma = () => op.partida || (enMenu && !esInicio(vista) && ahora - llego > 1.4 && viaje.v === 0);
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const mover = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; raton.x = e.clientX / innerWidth * 2 - 1; raton.y = e.clientY / innerHeight * 2 - 1; };
  if (!op.quieto && !op.tactil) addEventListener("pointermove", mover, { passive: true });
  const oyentes = new Set<(p: PuntoPodio) => void>();
  let an = 0, al = 0, ultimo: PuntoPodio | null = null, x0 = 0, y0 = 0;
  const medir = () => { const r = lienzo.getBoundingClientRect(); x0 = r.left; y0 = r.top; if (r.width < 2 || (r.width === an && r.height === al)) return; an = r.width; al = r.height; R.setSize(an, al, false); cam.aspect = an / al; rehacer = true; };

  // ---------- lobby ----------
  let salon = op.lobby ?? null, previo = salon, cambian: boolean[] = [], rehacer = true, mitad = 9, anchoCol = 3, ladoFig = 1;
  const nace = Array.from({ length: N_PODIOS }, () => -9);
  const tonos = (e: ForoLobby) => e.lugares.map(l => lineal(l.color)), estados = (e: ForoLobby) => e.lugares.map(l => l.estado);
  let hoyLobby = salon && paredLobby(tonos(salon), estados(salon), mitad), antesLobby = hoyLobby;
  /** Media pantalla sobre la pared, ancho de cada columna donde van las figuras y su tamaño. Solo al cambiar la ventana o los lugares. */
  function medirLobby() {
    if (!salon) return; const n = salon.lugares.length;
    mitad = 1 / Math.max(.001, V.set(1, 5, Z0).project(cam).x); anchoCol = 2 / n / Math.max(.001, V.set(1, 1, PODIO.z).project(cam).x); ladoFig = escalaFigura(anchoCol, n, salon.solo);
    hoyLobby = paredLobby(tonos(salon), estados(salon), mitad); antesLobby = paredLobby(tonos(previo!), estados(previo!), mitad);
  }
  /** Podio de dos pisos: base oscura (también en los lugares libres) y ladrillos del color de quien está. */
  function pintarPodios() {
    if (!salon) return; let n = 0, m = 0; Q.identity();
    salon.lugares.forEach((l, i) => {
      const s = Math.min(ladoFig, anchoCol * .46), cx = (i + .5 - salon!.lugares.length / 2) * anchoCol, c = lineal(l.color), hay = l.estado !== "libre";
      const p = op.quieto ? 1 : Math.max(0, Math.min(1, (ahora - nace[i]!) / .5)), k = hay ? 1 - (1 - p) ** 3 : 0;
      for (const piso of [0, 1]) {
        if (piso && k <= .02) continue;
        const t = piso ? mezclar(c, K.blanco, .06) : mezclar(c, K.negro, .72), lado = piso ? s : s * 1.06, alto = piso ? s * k : s * .5, y = piso ? s * .25 : 0;
        C.setRGB(t[0], t[1], t[2]);
        for (let q = 0; q < 4; q++, n++) { P.set(cx + (q & 1 ? .5 : -.5) * lado, y + .245 * alto, PODIO.z + (q & 2 ? .5 : -.5) * lado); V.set(lado, alto, lado); M4.compose(P, Q, V); ladr.setMatrixAt(n, M4); ladr.setColorAt(n, C); }
        if (piso || !hay) for (let q = 0; q < 16; q++, m++) { P.set(cx + (q % 4 - 1.5) * .5 * lado, y + .52 * alto, PODIO.z + (Math.floor(q / 4) - 1.5) * .5 * lado); V.set(lado, alto, lado); M4.compose(P, Q, V); tapas.setMatrixAt(m, M4); tapas.setColorAt(m, C); }
      }
      const f = hay ? ladoFig : 0; P.set(cx, .8 * s, PODIO.z); V.set(f, f, f); M4.compose(P, Q, V); sombras.forEach(o => o.setMatrixAt(i, M4));
    });
    ladr.count = n; tapas.count = m; sombras.forEach(o => { o.count = salon!.lugares.length; o.instanceMatrix.needsUpdate = true; });
    [ladr, tapas].forEach(o => { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; });
  }
  const pieLobby = () => .8 * Math.min(ladoFig, anchoCol * .46);

  function pintarPared(t: number, edad: number) {
    let i = 0, np = 0;
    // La pared es una ventana que sigue a la cámara por piezas enteras: cada columna sabe de qué lugar es.
    const c0 = Math.round(viaje.x / PX), filas = Array.from({ length: ANCHO }, (_, k) => {
      const m = c0 + k, l = enMenu ? lugarEn((m - ANCHO / 2 + .5) * PX) : 0, L = lugs[l]!, x = m - l * PASO_LUGAR / PX, d = x - ANCHO / 2 + .5;
      return { m, x, L, D1: hoyLobby ?? DIBUJO[L.sec], D0: antesLobby ?? DIBUJO[L.ant], orilla: enMenu && (d > 0 ? l < lugs.length - 1 : l > 0) ? PASO_LUGAR - Math.abs(d) : 9, luz: lineal(LUZ[L.sec][0]) };
    });
    for (let y = 0; y < ALTO; y++) for (let k = 0; k < ANCHO; k++, i++) {
      const { m, x, L, D0, D1, orilla, luz } = filas[k]!; if (enMenu) edad = ahora - L.cambio;
      const p = op.quieto || (salon && !cambian[columnaEn((x - ANCHO / 2 + .5) * PX / mitad, salon.lugares.length).i]) ? 1 : Math.max(0, Math.min(1, (edad - Math.hypot(x - L.ox, y - L.oy) * .021 - azar(x, y) * .1) / .5));
      let [c, sale, poste] = p < .5 ? D0(x, y, t) : D1(x, y, t);
      const tono = enMenu ? (p < .5 ? tinte.antes : tinte.hoy) : null;
      if (tono) c = mezclar(c, mezclar(lineal(tono[0]), lineal(tono[1]), x / (ANCHO - 1)), .55);
      // Entre un lugar y otro, un pilar con la luz de cada lado.
      if (orilla < 2) { c = orilla < 1 ? mezclar(luz, K.negro, .8) : y % 6 < 4 ? mezclar(luz, K.blanco, .25) : mezclar(luz, K.negro, .6); sale = orilla < 1 ? .5 : .3; poste = false; }
      const z = Z0 + sale + (p > 0 && p < 1 ? Math.sin(p * Math.PI) * .75 : 0);
      E3.set(easeIO(p) * Math.PI, 0, 0); Q.setFromEuler(E3); P.set((m - ANCHO / 2 + .5) * PX, (y + .5) * PX, z); V.set(1, 1, 1); M4.compose(P, Q, V); pared.setMatrixAt(i, M4);
      const l = .9 + azar(y, m) * .2; C.setRGB(c[0] * l, c[1] * l, c[2] * l); pared.setColorAt(i, C);
      if (poste && (p <= 0 || p >= 1)) { P.z += .18; Q.identity(); M4.compose(P, Q, V); postes.setMatrixAt(np, M4); postes.setColorAt(np, C); np++; }
    }
    postes.count = np;
    [pared, postes].forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }
  /** Piso del lobby: el carril de cada jugador sigue la perspectiva desde su columna hasta el frente. */
  function carril(px: number, pz: number, par: number): Tono {
    const e = salon!, l = e.lugares[columnaEn(V.set(px, 0, pz).project(cam).x, e.lugares.length).i]!;
    return mezclar(lineal(l.color), K.negro, (l.estado === "listo" ? .34 : l.estado === "espera" ? .62 : .86) + par * .1);
  }
  function pintarPiso(edad: number) {
    let i = 0; pisoEn = Math.round(viaje.x);
    for (let z = 0; z < LARGO_PISO; z++) for (let j = 0; j < ANCHO_PISO; j++, i++) {
      const x = j + pisoEn, l0 = enMenu ? lugarEn(x - ANCHO_PISO / 2 + .5) : 0, L = lugs[l0]!; if (enMenu) edad = ahora - L.cambio;
      const p = op.quieto ? 1 : Math.max(0, Math.min(1, (edad - Math.hypot(x - lugarX(l0) - ANCHO_PISO / 2, z - 5) * .045) / .45)), k = PISO[p < .5 ? L.ant : L.sec];
      const px = x - ANCHO_PISO / 2 + .5, pz = z - 3.9, gira = !salon && p > 0 && p < 1 && (op.partida || Math.hypot(px - podX, pz - PODIO.z) > 2.4); // las de junto a la columna no brincan: la atravesaban
      E3.set(gira ? p * Math.PI * 2 : 0, 0, 0); Q.setFromEuler(E3); P.set(px, -.15 + (gira ? Math.sin(p * Math.PI) * .35 : 0), pz); V.set(1, 1, 1); M4.compose(P, Q, V); piso.setMatrixAt(i, M4);
      const c = salon ? carril(px, pz, (x + z) & 1) : mezclar(k[0], k[1], (x + z) & 1 ? .55 : .15), l = .92 + azar(x, z) * .16; piso.setColorAt(i, C.setRGB(c[0] * l, c[1] * l, c[2] * l));
    }
    piso.instanceMatrix.needsUpdate = true; piso.instanceColor.needsUpdate = true;
  }
  // ---------- el recorrido (solo el menú) ----------
  /** Lo que se pidió: a qué lugar se camina y qué dibujo lleva. Si ya se ve, sus piezas se voltean; si no, llega puesto. */
  function decidir() {
    pendiente = false; lugar = lugarDe(sec, vista, lugar); const L = lugs[lugar]!, meta = lugarX(lugar);
    if (op.quieto || !encListo) { viaje.x = meta; viaje.v = 0; pisoEn = NaN; }
    if (L.sec !== sec) { const seVe = encListo && Math.abs(meta - viaje.x) < 20; L.ant = seVe ? L.sec : sec; L.sec = sec; if (seVe) desde(tocado.x, tocado.y); else pisoEn = NaN; }
  }
  /** Un lugar que ya no se ve vuelve a su dibujo (la configuración se abre donde estabas y lo cambia). */
  const alSalir = () => lugs.forEach((L, i) => { if (i !== lugar && L.sec !== CASA[i] && Math.abs(lugarX(i) - viaje.x) > 24) { L.sec = L.ant = CASA[i]!; L.cambio = -9; pisoEn = NaN; } });
  /** Hay una sola columna y se muda sin que se vea. Es de Jugar y Personaje; de Tienda en adelante va lo de cada sección, y
   *  solo llega si ahí se abre algo con tu figura o con un sobre encima. */
  function colocarColumna(dt: number) {
    const conAlgo = lugar >= 2 && (tras === "perfil" || tras === "elegir" || tras === "taller" || tras === "vitrina"), seVe = (x: number) => Math.abs(x - cam.position.x) < Math.min(10.5, .306 * (cam.position.z - PODIO.z) * cam.aspect * 1.3 + 1.3);
    let quiere = podX >= lugarX(2) && !(conAlgo && podX === lugarX(lugar)) ? lugarX(1) : podX;
    for (const l of conAlgo ? [0, 1, lugar] : [0, 1]) if (Math.abs(lugarX(l) - viaje.x) < Math.abs(quiere - viaje.x) - 1) quiere = lugarX(l);
    if (quiere === podX) { alza = op.quieto ? 1 : suave(alza, 1, 6, dt); return; }
    if (op.quieto || alza < .03 || !seVe(podX)) { podX = quiere; alza = op.quieto || !seVe(quiere) ? 1 : 0; ladr.position.x = tapas.position.x = silueta.position.x = podX; }
    else alza = suave(alza, 0, 9, dt);
  }
  function recorrer(dt: number) {
    if (pendiente) decidir();
    caminar(viaje, lugarX(lugar), .44, dt); alSalir(); const x = viaje.x;
    clave.position.x = x - 5.5; clave.target.position.x = x; contras.forEach((l, i) => { l.position.x = x + (i ? 9 : -9); l.target.position.x = x; }); faros.forEach(f => { f.g.position.x = x - 6 + f.i * 4; });
    // Lo que hay en cada lugar se pide cuando el menú ya se ve, para no atrasarlo.
    const menu = esInicio(vista);
    if (!pedida && menu && ahora > 1.2) { pedida = true; void import("./lugares").then(m => { if (!muerto) util = m.crearUtileria(T, R, S, cam, { pobre, quieto: op.quieto, bloque }); }).catch(() => {}); }
    if (util) { arriba = op.quieto ? Number(menu) : suave(arriba, Number(menu), 6, dt); if (util.pinta(ahora, x, arriba) && arriba < .99) R.shadowMap.needsUpdate = true; }
  }
  function pintarVuelan(dt: number) {
    let n = 0;
    for (const b of vuela) {
      if (b.v <= 0) continue;
      b.v -= dt; b.d.y -= 15 * dt; b.p.addScaledVector(b.d, dt);
      if (b.p.y < .1 && b.d.y < 0) { b.p.y = .1; b.d.y *= -.38; b.d.x *= .7; b.d.z *= .7; b.w.multiplyScalar(.5); }
      b.q.x += b.w.x * dt; b.q.y += b.w.y * dt; b.q.z += b.w.z * dt;
      const e = Math.max(0, Math.min(1, b.v * 3)); Q.setFromEuler(b.q); V.set(e, e, e); M4.compose(b.p, Q, V); vuelan.setMatrixAt(n, M4); vuelan.setColorAt(n, C.setRGB(b.c[0], b.c[1], b.c[2])); n++;
    }
    vuelan.count = n; if (n) { vuelan.instanceMatrix.needsUpdate = true; vuelan.instanceColor.needsUpdate = true; }
    return n > 0;
  }
  function camara(dt: number) {
    const t = ahora, vert = al > an, lej = vert ? 1.4 : Math.max(1, 1.55 / cam.aspect), v = op.quieto || op.tactil ? 0 : 1;
    raton.sx = suave(raton.sx, raton.x, 3, dt); raton.sy = suave(raton.sy, raton.y, 3, dt); sacude = suave(sacude, 0, 7, dt);
    cam.position.set(v * (raton.sx * .9 + Math.sin(t * .23) * .25), 2.6 + (vert ? .4 : 0) + v * (-raton.sy * .35 + Math.sin(t * .31) * .08) + Math.sin(t * 60) * sacude * .05, 13.6 * lej);
    if (salon) {
      const D = vert ? 17 : 12.6 * Math.max(1, 1.35 / cam.aspect); cam.position.set(0, 3 + v * Math.sin(t * .31) * .05 + Math.sin(t * 60) * sacude * .05, D); cam.lookAt(0, 2.4, 0); cam.clearViewOffset(); cam.updateMatrixWorld();
      if (rehacer) medirLobby();
      // La figura queda parada justo a la altura que pide la pantalla (salon.pie).
      const y = (1 - V.set(0, pieLobby(), PODIO.z).project(cam).y) / 2; cam.setViewOffset(an, al, 0, (y - salon.pie) * al, an, al);
    } else if (op.partida) { cam.position.y += .9; cam.position.z = 12.6 * (vert ? 1.5 : lej * 1.08); cam.lookAt(0, vert ? 5 : 4.1, 0); cam.clearViewOffset(); }
    else {
      const meta = { lado: 0, ...ENCUADRE[vista][vert ? "alto" : "ancho"] }, ritmo = vista.startsWith("asoma-") || vista === "inicio" ? 3.6 : 5, ya = op.quieto || !encListo; encListo = true;
      for (const k of Object.keys(enc) as (keyof typeof enc)[]) enc[k] = ya ? meta[k] : suave(enc[k], meta[k], ritmo, dt);
      cam.position.x += enc.lado + viaje.x; cam.position.y += enc.sube; cam.position.z *= enc.lejos; cam.lookAt(viaje.x, enc.mira, 0); colocarColumna(dt);
      // Sin pasarse de la orilla de la pared en pantallas muy anchas.
      const tope = Math.max(.1, 15.2 / (2 * Math.tan(17 * Math.PI / 180) * (cam.position.z - Z0) * cam.aspect) - .5);
      cam.setViewOffset(an, al, Math.min(enc.x, tope) * an, enc.y * al, an, al);
      const hunde = (Math.min(enc.columna, alza) - 1) * 1.5; ladr.position.y = tapas.position.y = hunde; silueta.position.y = PODIO.y + hunde; silueta.visible = enc.columna > .5 && alza > .5 && vista !== "vitrina";
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if ((op.partida && !salon) || (enMenu && vista === "seccion")) return;
    const base = salon ? pieLobby() : PODIO.y;
    // A varios lugares de distancia quedaría detrás de la cámara y la cuenta no sirve: basta con dejarla fuera de cuadro.
    const fx = enMenu ? Math.max(viaje.x - 30, Math.min(viaje.x + 30, podX)) : podX;
    V.set(fx, base, PODIO.z).project(cam); const x = x0 + (V.x + 1) / 2 * an, y = y0 + (1 - V.y) / 2 * al;
    V.set(fx, base + ALTO_FIGURA * (salon ? ladoFig : 1), PODIO.z).project(cam); const alto = y - (y0 + (1 - V.y) / 2 * al);
    if (!ultimo || Math.abs(ultimo.x - x) > .05 || Math.abs(ultimo.y - y) > .05 || Math.abs(ultimo.alto - alto) > .05) { ultimo = { x, y, alto }; oyentes.forEach(f => f(ultimo!)); }
  }

  let edadPiso = 0, lluvia = false, pisoEn = 0;
  function paso(dt: number) {
    ahora += dt; medir(); if (an < 2) return; if (enMenu) recorrer(dt);
    const edad = ahora - cambio, volteando = edad < 2.4 || viaje.v !== 0;
    // El lobby pinta según lo que se ve: primero la cámara.
    if (salon) { camara(dt); if (rehacer || volteando || edad < 3) { pintarPodios(); if (rehacer) edadPiso = 0; } rehacer = false; }
    // En reposo la pared se redibuja menos veces: el movimiento es lento y así el celular no se calienta.
    const toca = volteando || calma() || vueltas % (pobre ? 3 : 2) === 0;
    if (toca) { pintarPared(ahora, edad); R.shadowMap.needsUpdate = true; }
    if (edad < 2.4 || edadPiso < 2.4 || (enMenu && pisoEn !== Math.round(viaje.x))) pintarPiso(edad); edadPiso = edad;
    const hay = lluvia = pintarVuelan(dt); if (hay) R.shadowMap.needsUpdate = true;
    if (!salon) camara(dt);
    contras.forEach((l, k) => { const c = lineal((salon ? LUZ_LOBBY : LUZ[sec])[k]!); l.color.setRGB(suave(l.color.r, c[0], 4, dt), suave(l.color.g, c[1], 4, dt), suave(l.color.b, c[2], 4, dt)); });
    faros.forEach(f => { const w = op.quieto ? 0 : ahora; f.g.rotation.z = Math.sin(w * .6 + f.i * 1.4) * .42; f.g.rotation.x = .22 + Math.sin(w * .43 + f.i) * .16; const l = contras[f.i & 1 ? 0 : 1]!; f.cono.material.uniforms.c.value.copy(l.color); f.l.material.color.copy(l.color).lerp(C.setRGB(1, 1, 1), .5); });
    R.render(S, cam); vueltas++;
  }

  // ---------- reloj ----------
  // Si el aparato no alcanza, baja la nitidez; si ni así, el foro se queda casi quieto (10 cuadros por segundo).
  let id = 0, antes = performance.now(), suma = 0, cuantos = 0, nivel = 0, acumulado = 0;
  const vigilar = (dt: number) => {
    if (document.hidden || ahora < 2) return; suma += dt; if (++cuantos < 90) return;
    const cps = cuantos / suma; suma = cuantos = 0;
    if (nivel === 0 && cps < 40) { nivel = 1; densidad = Math.min(densidad, 1); R.setPixelRatio(densidad); an = 0; } else if (nivel === 1 && cps < 26) nivel = 2;
  };
  // Con la página en segundo plano no hay requestAnimationFrame (panel de pruebas oculto): sigue despacio con un reloj.
  const pedir = () => { id = document.hidden ? window.setTimeout(() => vuelta(performance.now()), 100) : requestAnimationFrame(vuelta); };
  function vuelta(n: number) {
    if (muerto || pausado) return;
    const real = (n - antes) / 1000; antes = n; vigilar(real); acumulado += real;
    const espera = ahora - cambio < 2.4 || viaje.v !== 0 || lluvia ? 0 : nivel === 2 ? .1 : calma() ? (pobre ? .083 : .033) : 0;
    if (acumulado >= espera) { paso(Math.min(.05, Math.max(.001, acumulado))); acumulado = 0; }
    pedir();
  }
  const parar = () => { cancelAnimationFrame(id); clearTimeout(id); };
  const visible = () => { if (muerto || pausado) return; parar(); antes = performance.now(); pedir(); };
  document.addEventListener("visibilitychange", visible);
  const alTamano = () => { if (op.quieto && !pausado) paso(.001); };
  addEventListener("resize", alTamano);
  paso(.001); pedir();

  const desde = (x?: number, y?: number) => { const L = lugs[lugar]!; cambio = L.cambio = ahora; L.ox = x == null ? ANCHO / 2 : x / innerWidth * ANCHO; L.oy = y == null ? 8 : (1 - y / innerHeight) * ALTO * .8; };
  return {
    ir(s, x, y) {
      if (s === sec) return; if (enMenu) { sec = s; tocado = { x, y }; pendiente = true; return; }
      const L = lugs[0]!; L.ant = L.sec; L.sec = sec = s; desde(x, y);
    },
    ola(x, y) { if (op.quieto) return; const L = lugs[lugar]!; L.ant = L.sec; desde(x, y); },
    lobby(e) {
      if (!salon) return; const nuevo = queCambio(salon, e), mueve = e.lugares.length !== salon.lugares.length || e.solo !== salon.solo, donde = nuevo.indexOf(true);
      if (donde < 0) { salon = e; return; }
      e.lugares.forEach((l, i) => { if (l.id && l.id !== salon!.lugares[i]?.id && !e.solo) nace[i] = ahora; });
      const brinca = !mueve && !e.solo && e.lugares.findIndex((l, i) => nuevo[i] && l.estado === "listo" && salon!.lugares[i]?.estado === "espera");
      previo = mueve ? e : salon; salon = e; cambian = nuevo; rehacer = true;
      desde(((donde + .5) / e.lugares.length) * innerWidth, innerHeight * .4);
      if (typeof brinca === "number" && brinca >= 0) estallar((brinca + .5 - e.lugares.length / 2) * anchoCol, 1.6, PODIO.z + .8, 14);
    },
    vista(v) { if (v === vista) return; vista = v; llego = ahora; pendiente = true; if (v !== "entra") tras = v; },
    fiesta() { sacude = 1; const d = op.partida || vista === "seccion" ? (al > an ? 1.6 : 5) : 2.6; estallar(viaje.x - d, 2, 2, 24); estallar(viaje.x + d, 2, 2, 24); },
    pausa(si) { if (si === pausado) return; pausado = si; if (si) parar(); else visible(); },
    alPodio(f) { oyentes.add(f); if (ultimo) f(ultimo); return () => { oyentes.delete(f); }; },
    destruir() {
      muerto = true; parar(); util?.destruir(); oyentes.clear(); document.removeEventListener("visibilitychange", visible); removeEventListener("resize", alTamano); removeEventListener("pointermove", mover);
      S.traverse((o: { geometry?: { dispose(): void }; material?: { dispose(): void } }) => { o.geometry?.dispose(); o.material?.dispose(); }); reflejo.dispose(); R.dispose(); R.forceContextLoss();
    },
  };
}
