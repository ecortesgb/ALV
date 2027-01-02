// La galería de logros en 3D: un museo de ladrillos con una sala tras otra. Una sola escena; dibuja solo mientras algo se mueve y se suelta
// entera al salir. React decide dónde estás (Logros.tsx); aquí solo se cuelga, se camina y se descubre.
import type { Rareza } from "../../content/logros";
import type { T3 } from "../mesa/escena";
import { LETRA, Taller } from "../tienda3d/local";
import { COLOR, pintarCuadro, pintarPlaca } from "./cuadros";
import type { Pieza, SalaLogros } from "./salas";

export interface Rect { x: number; y: number; w: number; h: number }
export interface Galeria {
  /** Cuelga o actualiza las salas. `tapados`: logros recién ganados que esperan bajo su manta. */ salas: (v: readonly SalaLogros[], tapados: ReadonlySet<string>) => void;
  /** Lleva la cámara a un cuadro. `hueco`: la parte libre de la pantalla, en píxeles. */ mira: (sala: number, pieza: number, cerca: boolean, hueco: Rect) => void;
  /** El dedo va jalando la pared. */ jala: (px: number) => void;
  /** Qué cuadro hay en ese punto. */ toca: (x: number, y: number) => { sala: number; pieza: number } | null;
  /** Cae la manta. */ destapa: (id: string) => void; fin: () => void;
}
const PASO = 2.75, ORILLA = 1.65, MINIMO = 5.6, PILAR = .8, ALTO = 5.8, CENTRO = 2.42, LADO = 1.56, MARCO = .2;
/** Color de pared de cada sala, por turno; la maestra siempre va en vino con oro. */
const PAREDES = ["#33598a", "#2f7468", "#7a4468", "#5d52a0", "#9a6236", "#3b7f9c"], VINO = "#8c2335";

interface Colgado { g: T3; z: number; zq: number; manta?: T3; cae?: number; pieza: Pieza; ganado: boolean; /** Ya sin manta: se prende su luz y la placa dice su nombre. */ descubre: () => void }
interface Cuarto { x: number; ancho: number; sala: SalaLogros; firma: string; i: number; g?: T3; cuadros: Colgado[]; suelta: (() => void)[]; polvo?: T3 }

export function crearGaleria(T: T3, caja: HTMLElement, { quieto, chico, alPerder }: { quieto: () => boolean; chico: boolean; alPerder: () => void }): Galeria {
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); caja.append(R.domElement);
  R.setPixelRatio(Math.min(devicePixelRatio || 1, chico ? 1.75 : 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.06; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const t = new Taller(T, R), E = new T.Scene(), C = new T.PerspectiveCamera(36, 1, .1, 60), entorno = t.reflejos(); E.environment = entorno; E.background = t.color("#14162a");
  E.add(new T.HemisphereLight(0xfff1dc, 0x3a3040, .38));
  const sol = new T.DirectionalLight(0xfff0d8, .62); sol.castShadow = true; sol.shadow.mapSize.set(chico ? 1024 : 2048, chico ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 5, bottom: -4, near: 1, far: 16 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; E.add(sol, sol.target);
  const foco = new T.SpotLight(0xffe2ae, 1.1, 0, .36, .75, 0); E.add(foco, foco.target);
  const geos = new Map<string, T3>(), geo = (w: number, h: number, d: number, r = .03) => { const k = [w, h, d, r].join(); let g = geos.get(k); if (!g) { g = t.bloque(w, h, d, r); geos.set(k, g); } return g; };
  const oro = t.plastico("#eab13a", { metalness: .8, roughness: .26 }), laton = t.plastico("#b98a3e", { metalness: .7, roughness: .35 }), apagado = t.plastico("#454b68"), crema = t.plastico("#efe3cb"), zocalo = t.plastico("#5b3a22"), respaldo = t.plastico("#1b1d30");
  const plano = new T.PlaneGeometry(1, 1), halo = t.redondo([[0, .8], [.45, .28], [1, 0]]), bombilla = new T.MeshBasicMaterial({ color: t.color("#fff0c4") });
  const punto = new T.CylinderGeometry(.072, .078, .05, 20), mudo = new T.Matrix4();
  const puntosDe = (ps: [number, number, number][], m: T3) => { const o = new T.InstancedMesh(punto, m, ps.length); ps.forEach(([x, y, z], i) => o.setMatrixAt(i, mudo.makeTranslation(x, y + .02, z))); o.castShadow = o.receiveShadow = true; return o; };
  const marcoDe = (r: Rareza, maestra: boolean) => maestra || r === "legendaria" ? oro : t.plastico(COLOR[r]);
  const ladrillos = (() => {
    const [c, x] = t.lienzo(256, 192); x.fillStyle = "#e6e6e6"; x.fillRect(0, 0, 256, 192);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const X = i * 128 + (j % 2) * 64, Y = j * 48; x.fillStyle = (i * 7 + j * 5) % 3 ? "#eeeeee" : "#e2e2e2"; x.fillRect(X + 1, Y + 1, 126, 46); x.fillStyle = "rgba(255,255,255,.65)"; x.fillRect(X + 1, Y + 1, 126, 2); x.fillStyle = "rgba(0,0,0,.2)"; x.fillRect(X + 1, Y + 45, 126, 3); x.fillRect(X + 126, Y + 1, 2, 46); }
    const q = t.deLienzo(c); q.wrapS = q.wrapT = T.RepeatWrapping; return q;
  })();
  const duela = (() => {
    const [c, x] = t.lienzo(512, 512), tonos = ["#a56a38", "#94592c", "#b0743f", "#9c6132"];
    for (let i = 0; i < 8; i++) { x.fillStyle = tonos[(i * 3) % 4]!; x.fillRect(i * 64, 0, 64, 512); for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(60,28,8,${.05 + (k * 7 % 5) * .012})`; x.fillRect(i * 64 + (k * 37 + i * 11) % 60, 0, 2, 512); } x.fillStyle = "rgba(40,18,6,.7)"; x.fillRect(i * 64, 0, 2, 512); x.fillRect(i * 64, (i * 197) % 512, 64, 3); }
    const q = t.deLienzo(c); q.wrapS = q.wrapT = T.RepeatWrapping; return q;
  })();
  const copia = (x: T3, u: number, v: number) => { const c = x.clone(); c.repeat.set(u, v); c.needsUpdate = true; return c; };

  let cuartos: Cuarto[] = [], sala = 0, pieza = 0, cerca = false, hueco: Rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, arrastre = 0, primera = true, acabada = false, raf = 0, antes = 0, tocaSombra = true;
  const cam = { x: 0, y: CENTRO, d: 7, ox: 0, oy: 0 }, rayo = new T.Raycaster();

  function colgar(q: Cuarto, k: number, tapados: ReadonlySet<string>): Colgado {
    const p = q.sala.piezas[k]!, g = new T.Group(), L = LADO, grande = q.sala.tipo === "obra" ? 1.16 : 1; g.position.set(lugar(q, k), CENTRO, 0); g.scale.setScalar(grande); q.g.add(g);
    const r: Rareza = p.tipo === "logro" ? p.l.rareza : p.tipo === "insignia" ? p.rareza : p.tipo === "titulo" ? p.l?.rareza ?? "comun" : p.tipo === "objetivo" && p.o.va >= p.o.meta ? "legendaria" : "comun";
    const ganado = p.tipo === "logro" ? !!p.l.ganado : p.tipo === "insignia" ? p.hay > 0 : p.tipo === "titulo" ? !!p.l : p.tipo === "objetivo" ? p.o.va >= p.o.meta : false, tapado = p.tipo === "logro" && tapados.has(p.id);
    const m = ganado ? marcoDe(r, q.sala.maestra) : apagado, F = L + MARCO * 2, sec = new T.Group(); g.add(sec);
    // Marco: cuatro barras de ladrillo con sus puntos al frente y esquinas del color de la rareza.
    sec.add(t.malla(geo(F + .1, F + .1, .08, .02), respaldo, 0, 0, .05));
    for (const s of [-1, 1]) { sec.add(t.malla(geo(F, MARCO, .17), m, 0, s * (L + MARCO) / 2, .15)); sec.add(t.malla(geo(MARCO, L, .17), m, s * (L + MARCO) / 2, 0, .15)); for (const u of [-1, 1]) sec.add(t.malla(geo(.3, .3, .05), q.sala.maestra || ganado && r === "legendaria" ? oro : t.plastico(COLOR[r]), s * (F / 2 - .1), u * (F / 2 - .1), .25)); }
    if (q.sala.maestra) for (const s of [-1, 1]) { sec.add(t.malla(geo(F + .34, .13, .12), oro, 0, s * (F / 2 + .11), .08)); sec.add(t.malla(geo(.13, F + .1, .12), oro, s * (F / 2 + .11), 0, .08)); }
    const puntos: [number, number, number][] = []; for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { puntos.push([i * .29, 0, s * (L + MARCO) / 2], [s * (L + MARCO) / 2, 0, i * .29]); } for (const s of [-1, 1]) for (const u of [-1, 1]) puntos.push([s * (F / 2 - .1), .045, u * (F / 2 - .1)]);
    const st = puntosDe(puntos, m); st.rotation.x = Math.PI / 2; st.position.z = .25; sec.add(st);
    // El lienzo.
    const lado = chico ? 384 : 512, [c, x] = t.lienzo(lado, lado), tx = t.deLienzo(c), ml = new T.MeshStandardMaterial({ map: tx, roughness: .55, envMapIntensity: .35, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: ganado ? .2 : .05 }), tela = new T.Mesh(plano, ml); tela.scale.set(L, L, 1); tela.position.z = .115; tela.receiveShadow = true; sec.add(tela); q.suelta.push(() => { tx.dispose(); ml.dispose(); });
    void Promise.resolve(pintarCuadro(x, lado, p)).then(() => { tx.needsUpdate = true; mueve(); });
    tela.userData = { k }; 
    // La placa.
    const pw = 1.72, ph = .46, [c2, x2] = t.lienzo(516, 138), tp = t.deLienzo(c2), mp = new T.MeshStandardMaterial({ map: tp, roughness: .42, metalness: ganado ? .25 : 0, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: .22 }), placa = new T.Mesh(plano, mp); pintarPlaca(x2, 516, 138, p, tapado); placa.scale.set(pw, ph, 1); placa.position.set(0, -F / 2 - .46, .1); placa.userData = { k }; q.suelta.push(() => { tp.dispose(); mp.dispose(); });
    g.add(t.malla(geo(pw + .08, ph + .08, .08, .02), ganado ? laton : respaldo, 0, -F / 2 - .46, .05), placa);
    // Lámpara de cuadro y su luz en la pared.
    const la = new T.Group(); la.position.set(0, F / 2 + .3, .34); const tubo = new T.Mesh(t.stud, ganado ? laton : apagado); tubo.scale.set(.72, 11, .72); tubo.rotation.z = Math.PI / 2; const brazo = new T.Mesh(t.unidad, ganado ? laton : apagado); brazo.scale.set(.06, .06, .34); brazo.position.z = -.17; la.add(tubo, brazo); g.add(la);
    const luz = new T.MeshBasicMaterial({ map: halo, color: t.color(q.sala.maestra ? "#ffd070" : "#ffdf9e"), transparent: true, opacity: q.sala.maestra ? .62 : .42, blending: T.AdditiveBlending, depthWrite: false }); q.suelta.push(() => luz.dispose());
    const brillo: T3[] = []; if (ganado) { const foquito = new T.Mesh(t.unidad, bombilla); foquito.scale.set(.8, .025, .05); foquito.position.y = -.07; la.add(foquito); const b = new T.Mesh(plano, luz); b.scale.set(3.3, 3.7, 1); b.position.set(0, .12, .012); g.add(b); brillo.push(foquito, b); brillo.forEach(m => { m.visible = !tapado; }); }
    const o: Colgado = { g: sec, z: 0, zq: 0, pieza: p, ganado, descubre: () => { brillo.forEach(m => { m.visible = true; }); x2.clearRect(0, 0, 516, 138); pintarPlaca(x2, 516, 138, p, false); tp.needsUpdate = true; } };
    if (tapado || p.tipo === "logro" && !p.l.nombre) o.manta = manta(q, g, F, tapado ? "#a3202f" : "#4a3474", tapado);
    return o;
  }
  /** Tela con pliegues colgada del marco. */
  function manta(q: Cuarto, g: T3, F: number, color: string, nueva: boolean) {
    const w = F + .22, h = F + .3, gm = new T.PlaneGeometry(w, h, 34, 20), a = gm.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), baja = .5 - y / h, arriba = Math.max(0, 1 - baja * 9); a.setZ(i, .5 + Math.sin(x * 11 + Math.sin(y * 2) * .8) * (.012 + baja * .055) + Math.sin(x * 4.3 + 1) * .03 - arriba * .04); a.setY(i, y + Math.sin(x * 5.1) * .05 * baja + arriba * .04); a.setX(i, x * (1 - .05 * Math.sin(baja * 3))); }
    gm.computeVertexNormals();
    const [c, x] = t.lienzo(256, 256); x.fillStyle = color; x.fillRect(0, 0, 256, 256); x.fillStyle = "#e9b94a"; x.fillRect(0, 232, 256, 9); x.textAlign = "center"; x.textBaseline = "middle"; x.font = LETRA(150); x.fillText(nueva ? "!" : "?", 124, 122);
    const tx = t.deLienzo(c), m = new T.MeshStandardMaterial({ map: tx, roughness: .85, side: T.DoubleSide, envMapIntensity: .5, transparent: nueva }), o = new T.Mesh(gm, m); o.castShadow = true; g.add(o); q.suelta.push(() => { gm.dispose(); tx.dispose(); m.dispose(); }); return o;
  }

  const lugar = (q: Cuarto, k: number) => (k - (q.sala.piezas.length - 1) / 2) * PASO;
  function construye(q: Cuarto, tapados: ReadonlySet<string>) {
    const g = q.g = new T.Group(), w = q.ancho, maestra = q.sala.maestra; g.position.x = q.x; E.add(g);
    const pa = copia(ladrillos, w / 1.6, ALTO / 1.2), mp = new T.MeshStandardMaterial({ map: pa, color: t.color(maestra ? VINO : PAREDES[q.i % PAREDES.length]!), roughness: .6, envMapIntensity: .5 }), pared = new T.Mesh(plano, mp); pared.scale.set(w, ALTO, 1); pared.position.y = ALTO / 2; pared.receiveShadow = true;
    const su = copia(duela, (w + PILAR) / 2.4, 4), ms = new T.MeshStandardMaterial({ map: su, roughness: .32, envMapIntensity: .7 }), piso = new T.Mesh(plano, ms); piso.scale.set(w + PILAR, 9, 1); piso.rotation.x = -Math.PI / 2; piso.position.z = 4.5; piso.receiveShadow = true; g.add(pared, piso); q.suelta.push(() => { pa.dispose(); mp.dispose(); su.dispose(); ms.dispose(); });
    const caja3 = (m: T3, W: number, H: number, D: number, x: number, y: number, z: number) => { const o = t.malla(t.unidad, m, x, y, z); o.scale.set(W, H, D); g.add(o); return o; };
    caja3(maestra ? oro : zocalo, w, .26, .12, 0, .13, .06); caja3(maestra ? oro : crema, w, .1, .1, 0, 4.28, .05); caja3(crema, w, .5, .5, 0, ALTO - .25, .25);
    // Pilar entre salas, con su hilera de puntos.
    for (const s of q.i ? [1] : [-1, 1]) { const x = s * (w + PILAR) / 2; caja3(crema, PILAR, ALTO, .9, x, ALTO / 2, .45); caja3(zocalo, PILAR + .12, .32, 1.02, x, .16, .5); caja3(laton, PILAR + .08, .09, .98, x, 4.28, .49); }
    // En las dos puntas del museo la pared sigue, lisa.
    for (const s of [q.i === 0 ? -1 : 0, q.i === cuartos.length - 1 ? 1 : 0]) if (s) { const x = s * (w / 2 + PILAR + 4); caja3(crema, 8, ALTO, .1, x, ALTO / 2, -.05); caja3(zocalo, 8, .26, .12, x, .13, .06); const p = new T.Mesh(plano, ms); p.scale.set(8, 9, 1); p.rotation.x = -Math.PI / 2; p.position.set(x - s * PILAR / 2, 0, 4.5); p.receiveShadow = true; g.add(p); }
    q.cuadros = q.sala.piezas.map((_, k) => colgar(q, k, tapados));
    if (maestra) {
      // Sala maestra: una placa de oro a cada lado, postes con cordón y polvo de oro.
      const lejos = (q.sala.piezas.length - 1) / 2 * PASO + 2.2;
      for (const [s, a, b] of [[-1, "SALA", "MAESTRA"], [1, q.sala.cuenta.toUpperCase(), "COMPLETADO"]] as const) {
        const le = t.placa(1.5, .92, (x, W, H) => { const gr = x.createLinearGradient(0, 0, W, H); ["#d79f35", "#ffe79a", "#c78f27"].forEach((c, i) => gr.addColorStop(i / 2, c)); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.strokeStyle = "#6d4608"; x.lineWidth = H * .03; x.strokeRect(H * .07, H * .07, W - H * .14, H - H * .14); x.fillStyle = "#3a0d14"; x.textAlign = "center"; x.textBaseline = "middle"; for (const [k, y] of [[a, .32], [b, .68]] as const) { let p = H * .36; do { x.font = LETRA(p); p -= 2; } while (x.measureText(k).width > W * .84); x.fillText(k, W / 2, H * y); } });
        const ml = new T.MeshStandardMaterial({ map: le, emissive: 0xffffff, emissiveMap: le, emissiveIntensity: .3, roughness: .4 }), l = new T.Mesh(plano, ml); l.scale.set(1.5, .92, 1); l.position.set(s * lejos, CENTRO, .15); g.add(t.malla(geo(1.66, 1.08, .13), oro, s * lejos, CENTRO, .075), l); q.suelta.push(() => { le.dispose(); ml.dispose(); });
      }
      const n = Math.max(2, Math.round((w - 1) / 1.7) + 1), ps = Array.from({ length: n }, (_, i) => -((w - 1) / 2) + i * (w - 1) / (n - 1)), cuerda = t.plastico("#b3182c", { roughness: .8 });
      ps.forEach((x, i) => { caja3(oro, .07, .58, .07, x, .29, 1.25); caja3(oro, .3, .05, .3, x, .025, 1.25); const b = t.malla(t.stud, oro, x, .61, 1.25); g.add(b); if (i) { const a = ps[i - 1]!, c = new T.QuadraticBezierCurve3(new T.Vector3(a, .54, 1.25), new T.Vector3((a + x) / 2, .2, 1.25), new T.Vector3(x, .54, 1.25)), gt = new T.TubeGeometry(c, 18, .035, 8); g.add(t.malla(gt, cuerda)); q.suelta.push(() => gt.dispose()); } });
      const np = 46, gp = new T.BufferGeometry(), a = new Float32Array(np * 3); for (let i = 0; i < np; i++) a.set([((i * .618) % 1 - .5) * w, .4 + (i * .381 % 1) * 3.4, .5 + (i * .273 % 1) * 1.6], i * 3); gp.setAttribute("position", new T.BufferAttribute(a, 3));
      const mo = new T.PointsMaterial({ map: halo, color: t.color("#ffd25a"), size: .075, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); q.polvo = new T.Points(gp, mo); g.add(q.polvo); q.suelta.push(() => { gp.dispose(); mo.dispose(); });
    }
  }
  function quita(q: Cuarto) { if (q.g) E.remove(q.g); q.g?.traverse((o: T3) => { if (o.isInstancedMesh) o.dispose?.(); }); for (const f of q.suelta) f(); q.suelta = []; q.g = undefined; q.polvo = undefined; q.cuadros = []; }
  let tapadosHoy: ReadonlySet<string> = new Set();
  /** Solo existen las salas que se alcanzan a ver; las de lejos se sueltan. */
  function vecinas() { cuartos.forEach((q, i) => { const d = Math.abs(i - sala); if (d <= 2 && !q.g) { construye(q, tapadosHoy); tocaSombra = true; } else if (d > 3 && q.g) quita(q); }); }

  const destino = () => {
    const q = cuartos[sala], r = hueco, tan = Math.tan(C.fov * Math.PI / 360); if (!q) return { ...cam };
    const e = q.sala.tipo === "obra" ? 1.16 : 1, F = (LADO + MARCO * 2) * e, abajo = CENTRO - F / 2 - .74 * e, arriba = CENTRO + F / 2 + .42 * e, h = cerca ? F + 1.1 : Math.max(arriba - abajo + .2, 3.2), w = cerca ? F + .3 : 2.5 * e, y = cerca ? CENTRO - .24 * e : (arriba + abajo) / 2;
    return { x: q.x + lugar(q, pieza), y, d: Math.max(h / (2 * tan) * H / r.h, w / (2 * tan) * H / r.w), ox: W / 2 - (r.x + r.w / 2), oy: H / 2 - (r.y + r.h / 2) };
  };
  function cuadro(ahora: number) {
    raf = 0; if (acabada) return; const dt = Math.min(.09, antes ? (ahora - antes) / 1000 : .016); antes = ahora;
    const ya = primera || quieto(), d = destino(), k = ya ? 1 : 1 - Math.exp(-dt * 4.6), ka = arrastre ? 1 : k, xPor = 2 * d.d * Math.tan(C.fov * Math.PI / 360) / H; let sigue = false;
    const acerca = (c: "x" | "y" | "d" | "ox" | "oy", a: number, f: number, e: number) => { const n = a - cam[c]; if (Math.abs(n) < e) cam[c] = a; else { cam[c] += n * f; sigue = true; } };
    const x0 = cam.x; acerca("x", d.x - arrastre * xPor, ka, .002); acerca("y", d.y, k, .002); acerca("d", d.d, k, .003); acerca("ox", d.ox, k, .3); acerca("oy", d.oy, k, .3); primera = false;
    const v = ya ? 0 : (cam.x - x0) / dt; C.position.set(cam.x, cam.y + .12 + Math.sin(cam.x * 2.3) * Math.min(.05, Math.abs(v) * .008), cam.d); C.lookAt(cam.x + Math.max(-.5, Math.min(.5, v * .05)), cam.y, 0); C.setViewOffset(W, H, cam.ox, cam.oy, W, H); C.updateProjectionMatrix();
    cuartos.forEach((q, i) => q.cuadros.forEach((c, j) => {
      const aqui = i === sala && j === pieza, z = aqui ? 1 : 0; if (c.zq !== z) { c.zq = z; }
      if (Math.abs(c.z - c.zq) > .004) { c.z += (c.zq - c.z) * (ya ? 1 : 1 - Math.exp(-dt * 9)); sigue = true; } else c.z = c.zq; c.g.position.z = c.z * .09; c.g.scale.setScalar(1 + c.z * .035);
      if (c.cae !== undefined && c.manta) { c.cae = Math.min(1, c.cae + dt / 1.05); const u = c.cae, b = Math.max(0, (u - .18) / .82); c.manta.position.y = .07 * Math.sin(Math.min(1, u / .18) * Math.PI) - b * b * 2.7; c.manta.position.z = b * .55; c.manta.rotation.x = b * .9; c.manta.scale.set(1 - b * .12, 1 - b * .45, 1 + b * 2.4); c.manta.material.opacity = b > .75 ? (1 - b) * 4 : 1; sigue = true; if (u >= 1) { c.manta.visible = false; c.cae = undefined; } }
    }));
    const q = cuartos[sala], cu = q?.cuadros[pieza]; if (q) { const px = cam.x; sol.position.set(px - 2.2, 7.4, 6.4); sol.target.position.set(px, 1.6, 0); foco.position.set(d.x, 5.2, 4.2); foco.target.position.set(d.x, CENTRO - .1, 0); foco.intensity += ((cu?.ganado ? 1 : .42) - foco.intensity) * (ya ? 1 : Math.min(1, dt * 6)); }
    if (q?.polvo && !quieto()) { const a = q.polvo.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) > 3.9 ? .4 : a.getY(i) + dt * (.08 + (i % 5) * .03)); a.needsUpdate = true; sigue = true; }
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = sigue || tocaSombra; tocaSombra = false;
    R.render(E, C); caja.dataset.quieto = sigue ? "no" : "si"; if (sigue) mueve(); else antes = 0;
  }
  const mueve = () => { if (!raf && !acabada) raf = requestAnimationFrame(cuadro); };
  const medir = () => { W = Math.max(1, caja.clientWidth); H = Math.max(1, caja.clientHeight); R.setSize(W, H); C.aspect = W / H; primera = true; mueve(); }, ro = new ResizeObserver(medir); ro.observe(caja); medir();
  const perdida = () => { if (!acabada) alPerder(); }; R.domElement.addEventListener("webglcontextlost", perdida);

  return {
    salas(v, tapados) {
      tapadosHoy = tapados; const viejos = new Map(cuartos.map(q => [q.sala.id, q])); let x = 0;
      cuartos = v.map((s, i) => {
        const ancho = Math.max(MINIMO, (s.piezas.length - 1) * PASO + LADO + (s.maestra ? 2.45 : ORILLA) * 2), firma = JSON.stringify([s.piezas, s.maestra]), q = viejos.get(s.id); viejos.delete(s.id); x += ancho / 2; const aqui = x; x += ancho / 2 + PILAR;
        if (q && q.firma === firma && q.i === i) { q.sala = s; q.x = aqui; if (q.g) q.g.position.x = aqui; return q; }
        if (q) quita(q); return { x: aqui, ancho, sala: s, firma, i, cuadros: [], suelta: [] };
      });
      viejos.forEach(quita); vecinas(); tocaSombra = true; mueve();
    },
    mira(s, p, c, r) {
      const lejos = Math.abs(s - sala) > 1, hacia = Math.sign(s - sala); sala = s; pieza = p; cerca = c; hueco = r; arrastre = 0; vecinas();
      if (lejos && !primera && cuartos[s]) cam.x = cuartos[s]!.x + lugar(cuartos[s]!, p) - hacia * 5; // de un salto a la sala de junto y de ahí caminando
      mueve();
    },
    jala(px) { arrastre = px; mueve(); },
    toca(x, y) {
      const b = caja.getBoundingClientRect(); rayo.setFromCamera({ x: (x - b.left) / b.width * 2 - 1, y: 1 - (y - b.top) / b.height * 2 }, C);
      for (let i = Math.max(0, sala - 1); i <= Math.min(cuartos.length - 1, sala + 1); i++) { const q = cuartos[i]!; if (!q.g) continue; const g = rayo.intersectObject(q.g, true).find((h: T3) => h.object.userData.k !== undefined); if (g) return { sala: i, pieza: g.object.userData.k as number }; }
      return null;
    },
    destapa(id) { tapadosHoy = new Set([...tapadosHoy].filter(c => c !== id)); for (const q of cuartos) for (const c of q.cuadros) if (c.pieza.id === id && c.manta && c.pieza.tipo === "logro" && c.pieza.l.ganado) { c.descubre(); if (quieto()) c.manta.visible = false; else c.cae = 0; } antes = 0; mueve(); },
    fin() { acabada = true; cancelAnimationFrame(raf); ro.disconnect(); R.domElement.removeEventListener("webglcontextlost", perdida); cuartos.forEach(quita); entorno.dispose(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
