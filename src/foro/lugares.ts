// La utilería del escenario largo del menú (1 ene 2027): el vestidor de Personaje y el mostrador de Tienda (Colección,
// Ranking y Logros están en galerias.ts). Llega después del inicio (motor.ts la pide cuando el menú ya se ve) y solo se dibuja el lugar que está cerca de la cámara. Son las
// secciones en chico, con lo de verdad: los sobres con su portada y su precio, y los retratos de tus figuras guardadas.
import { portadaPrivada, suscribirPortadas } from "../app/portadas";
import { SOBRES_ALV } from "../content/tienda";
import { crearGalerias } from "./galerias";
import { muestras } from "./muestras";
import { lugarX } from "./vista";

const LETRA = (px: number) => `italic 800 ${px}px "Barlow Condensed", sans-serif`;
const urlArte = (r: string) => new URL(`${import.meta.env.BASE_URL}arte/${r}`, document.baseURI).href;
/** El sobre dentro de su imagen de 512 × 768 (lo demás es transparente). */
const CORTE = { x: 53, y: 4, w: 405, h: 760 };
export interface Utileria {
  /** `camX`: dónde va la cámara. `arriba`: cuánto se asoman (0 hundidos en el piso, 1 completos). Dice si algo se ve. */
  pinta(t: number, camX: number, arriba: number): boolean;
  destruir(): void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function crearUtileria(T: any, R: any, S: any, cam: any, op: { pobre: boolean; quieto: boolean; bloque: (w: number, h: number, d: number, r: number) => unknown }): Utileria {
  const plast = (color: number, o = {}) => new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: .32, metalness: 0, envMapIntensity: .6, ...o });
  const luz = (color: number) => new T.MeshBasicMaterial({ color: new T.Color(color).convertSRGBToLinear(), toneMapped: false });
  const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), V = new T.Vector3(1, 1, 1), E = new T.Euler(), C = new T.Color(), CLARO = new T.Color(0xfff1c4).convertSRGBToLinear();
  const grupo = (x: number) => { const g = new T.Group(); g.position.x = x; g.visible = false; S.add(g); return g; };
  const vestidor = grupo(lugarX(1)), tienda = grupo(lugarX(2));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type G = any;
  const malla = (g: G, geo: unknown, m: unknown, x: number, y: number, z: number, sombra = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o; };
  /** Muchas piezas iguales en un solo dibujo: [x, y, z, color, giro en z]. */
  const piezas = (g: G, geo: unknown, lista: readonly (readonly [number, number, number, number, number?])[], m: unknown = plast(0xffffff)) => {
    const o = new T.InstancedMesh(geo, m, lista.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    lista.forEach(([x, y, z, c, gz = 0], i) => { Q.setFromEuler(E.set(0, 0, gz)); M.compose(P.set(x, y, z), Q, V); o.setMatrixAt(i, M); o.setColorAt(i, C.set(c).convertSRGBToLinear()); });
    g.add(o); return o;
  };
  const lados = op.pobre ? 10 : 16, perno = new T.CylinderGeometry(.14, .14, .1, lados);
  const texturas = new Set<G>();
  const deLienzo = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => {
    const z = document.createElement("canvas"); z.width = w; z.height = h; f(z.getContext("2d")!); const x = new T.CanvasTexture(z); x.encoding = T.sRGBEncoding; x.anisotropy = 4; texturas.add(x); return x;
  };
  const suelta = (x: G) => { if (x) { texturas.delete(x); x.dispose(); } };
  let vivo = true;
  const imagen = (url: string) => new Promise<HTMLImageElement>((ok, mal) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = mal; i.src = url; });

  // ---------- Personaje: el vestidor ----------
  const NOCHE = 0x1b1d33, CREMA = 0xfff3dc, AMAR = 0xffc61a, ROSA = 0xff3f8e, CIAN = 0x2ee6d6, AZUL = 0x2f6bff;
  const focos: G[] = [];
  {
    const g = vestidor, arco = (w: number, h: number) => { const f = new T.Shape(), r = w / 2; f.moveTo(-r, 0); f.lineTo(r, 0); f.lineTo(r, h - r); f.absarc(0, h - r, r, 0, Math.PI, false); f.lineTo(-r, 0); return f; };
    // Espejo de camerino: marco, luna con reflejo y focos alrededor.
    const marco = arco(4.5, 5.9); marco.holes.push(arco(3.7, 5.5));
    malla(g, new T.ExtrudeGeometry(marco, { depth: .34, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: op.pobre ? 14 : 26 }), plast(AMAR), 0, 0, -1.9);
    const luna = deLienzo(128, 192, c => { const d = c.createLinearGradient(0, 0, 128, 192); d.addColorStop(0, "#8fb4ff"); d.addColorStop(.45, "#4a57b8"); d.addColorStop(1, "#2a2358"); c.fillStyle = d; c.fillRect(0, 0, 128, 192); c.fillStyle = "rgba(255,255,255,.16)"; for (const [a, b] of [[22, 20], [56, 9]] as const) { c.beginPath(); c.moveTo(a, 0); c.lineTo(a + b, 0); c.lineTo(a + b - 60, 192); c.lineTo(a - 60, 192); c.fill(); } });
    const geoLuna = new T.ShapeGeometry(arco(3.72, 5.52), 24), pos = geoLuna.attributes.position, uv = geoLuna.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3.72 + .5, pos.getY(i) / 5.52);
    malla(g, geoLuna, new T.MeshBasicMaterial({ map: luna }), 0, 0, -1.72, false);
    const bola = new T.SphereGeometry(.15, lados, 10), r = 2.05, alto = 5.9 - 2.25;
    for (let i = 0; i < 15; i++) { const k = i - 7, a = Math.PI / 2 - k * .36, enArco = Math.abs(k) <= 4; focos.push(malla(g, bola, luz(0xfff1c4), enArco ? Math.cos(a) * r : Math.sign(k) * r, enArco ? alto + Math.sin(a) * r : alto - (Math.abs(k) - 4) * .95, -1.46, false)); }
    // Tapete redondo bajo la columna.
    malla(g, new T.CylinderGeometry(2.15, 2.15, .08, 40), plast(ROSA, { roughness: .6 }), 0, .04, 1.9); malla(g, new T.CylinderGeometry(1.8, 1.8, .1, 40), plast(CREMA, { roughness: .6 }), 0, .05, 1.9);
    // Percheros con ropa de minifigura.
    const f = new T.Shape(); f.moveTo(-.4, 0); f.lineTo(.4, 0); f.lineTo(.29, .82); f.lineTo(-.29, .82); f.lineTo(-.4, 0);
    const torso = new T.ExtrudeGeometry(f, { depth: .34, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 1 }).translate(0, 0, -.17).rotateY(.5), manga = new T.CylinderGeometry(.12, .13, .6, 10);
    const ropa: [number, number, number, number][] = [], mangas: [number, number, number, number, number][] = [], ganchos: [number, number, number, number][] = [], TELA = [ROSA, AZUL, 0xff7a2e, CIAN, 0x8a4dff, 0xe8242f, 0x36b24a, CREMA];
    for (const s of [-1, 1]) {
      const x = s * 4.25, z = -1.1; for (const q of [-1.25, 1.25]) { malla(g, new T.CylinderGeometry(.07, .07, 3.05, 10), plast(NOCHE), x + q, 1.52, z); malla(g, op.bloque(.5, .2, 1.1, .03), plast(NOCHE), x + q, .1, z); }
      malla(g, new T.CylinderGeometry(.07, .07, 2.6, 10).rotateZ(Math.PI / 2), plast(0xdfe4f5, { roughness: .2 }), x, 3.02, z);
      for (let i = 0; i < 4; i++) { const a = x - .9 + i * .6, c = TELA[(i + (s > 0 ? 4 : 0)) % 8]!; ropa.push([a, 1.85, z, c]); mangas.push([a - .36, 2.28, z + .2, c, -.3], [a + .36, 2.28, z - .2, c, .3]); ganchos.push([a, 2.85, z, 0xdfe4f5]); }
    }
    piezas(g, torso, ropa); piezas(g, manga, mangas); piezas(g, new T.CylinderGeometry(.03, .03, .34, 6), ganchos);
  }
  // Retratos de tus figuras guardadas, arriba de los percheros. Sin figuras guardadas no hay marcos.
  const SITIOS = [[3.35, 4.35], [4.8, 4.35], [-3.35, 4.35]] as const, FONDOS = ["#2f6bff", "#ff3f8e", "#8a4dff"];
  const cuadros = SITIOS.map(([x, y]) => { const q = new T.Group(); q.position.set(x, y, -1.9); q.visible = false; vestidor.add(q); malla(q, op.bloque(1.3, 1.3, .16, .04), plast(CREMA), 0, 0, 0); q.userData.m = new T.MeshBasicMaterial({ color: 0xffffff }); malla(q, new T.PlaneGeometry(1.08, 1.08), q.userData.m, 0, 0, .09, false); return q; });
  let colgados = -1, retratos: unknown = null;
  const colgar = () => {
    colgados = muestras.version; galerias.cuelga(); if (retratos === muestras.retratos) return; retratos = muestras.retratos;
    cuadros.forEach((q, i) => {
      const url = muestras.retratos[i]; if (!url) { q.visible = false; return; }
      imagen(url).then(im => {
        if (!vivo || muestras.retratos[i] !== url) return;
        suelta(q.userData.m.map); q.userData.m.map = deLienzo(192, 192, c => { c.fillStyle = FONDOS[i]!; c.fillRect(0, 0, 192, 192); const e = Math.max(192 / im.width, 192 / im.height); c.drawImage(im, (192 - im.width * e) / 2, 0, im.width * e, im.height * e); });
        q.userData.m.needsUpdate = true; q.visible = true;
      }).catch(() => {});
    });
  };

  // ---------- Tienda: el mostrador con los sobres ----------
  const sobres: G[] = [];
  {
    const g = tienda, ROJO = 0xe8242f, Z = 1.5, caja = op.bloque(.89, .49, .9, .025), filas: [number, number, number, number][] = [], pernos: [number, number, number, number][] = [];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) filas.push([(x - 2) * .9, .25 + y * .5, Z, (x + y) & 1 ? 0xff8a2b : 0xe8641b]);
    for (const x of [-2, -1, 0, 1, 2]) for (const q of [-.22, .22]) for (const z of [-.44, .44]) pernos.push([x * .9 + q, 1.73, Z + z, CREMA]);
    piezas(g, caja, filas); piezas(g, perno, pernos); malla(g, op.bloque(4.75, .18, 1.25, .03), plast(CREMA), 0, 1.6, Z);
    for (const s of [-1, 1]) malla(g, new T.CylinderGeometry(.09, .09, 5, 12), plast(0xdfe4f5, { roughness: .2 }), s * 2.22, 2.5, Z - .45);
    // Toldo a rayas con su fleco redondo.
    const tiras: [number, number, number, number][] = [], flecos: [number, number, number, number][] = [], N = 9, a = 4.95 / N;
    for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * a, c = i & 1 ? CREMA : ROJO; tiras.push([x, 4.86, Z + .15, c]); flecos.push([x, 4.52, Z + .99, c]); }
    piezas(g, (op.bloque(a - .01, .1, 1.85, .02) as G).rotateX(.38), tiras); piezas(g, new T.CylinderGeometry(a / 2, a / 2, .09, 18).rotateX(Math.PI / 2), flecos);
    // Letrero con focos.
    malla(g, op.bloque(3.3, .95, .22, .05), plast(NOCHE), 0, 5.72, Z - .35);
    const letrero = deLienzo(660, 190, c => { c.fillStyle = "#1b1d33"; c.fillRect(0, 0, 660, 190); c.fillStyle = "#ffc61a"; c.font = LETRA(168); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SOBRES", 330, 102); });
    malla(g, new T.PlaneGeometry(3.05, .86), new T.MeshBasicMaterial({ map: letrero, toneMapped: false }), 0, 5.72, Z - .23, false);
    for (let i = 0; i < 8; i++) focos.push(malla(g, new T.SphereGeometry(.09, 10, 8), luz(0xfff1c4), (i - 3.5) * .44, 6.28, Z - .3, false));
    // Un sobre de cada uno, con su precio en la etiqueta del mostrador.
    const w = 1.22, h = w * CORTE.h / CORTE.w, hoja = new T.PlaneGeometry(w, h, 10, 16), pos = hoja.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / w * 2, v = pos.getY(i) / h * 2; pos.setZ(i, .15 * (1 - u * u) * Math.max(0, 1 - v ** 6)); } hoja.computeVertexNormals();
    SOBRES_ALV.forEach((s, i) => {
      const x = (i - 1) * 1.42, m = new T.MeshStandardMaterial({ roughness: .34, metalness: .1, envMapIntensity: .55, side: T.DoubleSide, alphaTest: .5 }), o = malla(g, hoja, m, x, 1.82 + h / 2, Z + .18 - (i === 1 ? 0 : .1)); sobres.push(o);
      o.userData = { m, s, y: o.position.y, i };
      const precio = deLienzo(256, 128, c => { c.fillStyle = "#1b1d33"; c.beginPath(); c.moveTo(22, 0); c.lineTo(256, 0); c.lineTo(234, 128); c.lineTo(0, 128); c.fill(); c.fillStyle = s.color; c.fillRect(20, 112, 210, 10); c.fillStyle = "#ffc61a"; c.beginPath(); c.arc(66, 60, 28, 0, 7); c.fill(); c.strokeStyle = "#b97a00"; c.lineWidth = 6; c.beginPath(); c.arc(66, 60, 19, 0, 7); c.stroke(); c.fillStyle = "#fff"; c.font = LETRA(92); c.textBaseline = "middle"; c.fillText(String(s.precio), 106, 64); });
      malla(g, new T.PlaneGeometry(1.16, .58), new T.MeshBasicMaterial({ map: precio, transparent: true, toneMapped: false }), x, .92, Z + .47, false);
    });
  }
  /** La portada de cada sobre. Las privadas llegan tarde: entonces se vuelven a vestir. */
  const vestir = () => {
    for (const o of sobres) {
      const { m, s } = o.userData, d = s.disenos[0]!, publica = urlArte(`tienda/sobre-${s.id}-alv.webp`), cual = portadaPrivada(`sobres/${s.id}-${d.id}.webp`) ?? publica; if (o.userData.cual === cual) continue; o.userData.cual = cual;
      imagen(cual).catch(() => imagen(publica)).then(im => {
        if (!vivo || o.userData.cual !== cual) return; const k = im.width / 512, x = deLienzo(CORTE.w, CORTE.h, c => c.drawImage(im, CORTE.x * k, CORTE.y * k, CORTE.w * k, CORTE.h * k, 0, 0, CORTE.w, CORTE.h));
        suelta(m.map); m.map = x; m.needsUpdate = true; R.initTexture(x);
      }).catch(() => { o.userData.cual = ""; });
    }
  };
  vestir(); const fuera = suscribirPortadas(vestir);
  void document.fonts?.load(LETRA(40)).catch(() => {});

  const galerias = crearGalerias({ T, R, pobre: op.pobre, focos, perno, grupo, plast, luz, malla, piezas, bloque: op.bloque, deLienzo, suelta, imagen, urlArte, letra: LETRA, vivo: () => vivo });
  const grupos = [vestidor, tienda, ...galerias.grupos];
  // Se compila ya, para que el primer viaje no dé un tirón.
  colgar(); for (const g of grupos) g.visible = true; for (const x of texturas) R.initTexture(x); R.compile(S, cam); for (const g of grupos) g.visible = false;

  const LADO = 20;
  return {
    pinta(t, camX, arriba) {
      if (colgados !== muestras.version) colgar();
      let seVe = false; for (const g of grupos) { g.visible = arriba > .02 && Math.abs(g.position.x - camX) < LADO; g.position.y = (arriba - 1) * 7; seVe ||= g.visible; }
      if (op.quieto || !seVe) return seVe;
      galerias.anima(t);
      if (tienda.visible) for (const o of sobres) { const k = t * 1.3 + o.userData.i * 1.9; o.rotation.y = Math.sin(k) * .24; o.position.y = o.userData.y + .05 + Math.sin(k * 1.35) * .05; }
      focos.forEach((f, i) => { const b = .78 + .22 * Math.sin(t * 2.4 - i * .8); f.scale.setScalar(.85 + b * .15); f.material.color.copy(CLARO).multiplyScalar(b); });
      return true;
    },
    destruir() { vivo = false; fuera(); texturas.forEach(x => x.dispose()); texturas.clear(); },
  };
}
