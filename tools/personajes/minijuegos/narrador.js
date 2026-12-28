// Don ALVur en la TV (Elías, 24 dic 2026): sale en una esquina con su globo cuando nadie está jugando (reglas, entre rondas
// y al final) y se va antes de que siga el juego. No detiene nada: si su figura no baja, queda solo el globo.
// Se dibuja con el mismo renderer de la escena, en un pedacito del lienzo que se copia al suyo antes del cuadro del juego:
// así no hace falta otro contexto 3D. Las frases viven en src/content/narrador.ts y el tono en src/app/narrador.ts.
import { leerNarrador } from "/src/app/narrador.ts";
import { callarVoz, decirVoz, explicando, suenaVozNarrador, vozBloqueada } from "/src/app/vozNarrador.ts";
import { sonar } from "/src/app/sonido.ts";
import { CLAVE_MEMORIA_NARRADOR, deTu, FRASES, leerMemoriaNarrador, momentoDeRonda, momentosDelFin, momentoVivo, sacarFraseJuego, sacarFrasePersistente } from "/src/content/narrador.ts";
import { EXPLICACIONES, GRABADAS } from "/src/content/narradorVoz.ts";
import { MINIJUEGOS } from "/src/content/party.ts";
import "./narrador.css";

const CLAVE = "alv-narrador-dichas", SALUDO = "alv-narrador-saludo", EXPLICADOS = "alv-narrador-explicados";
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** En celular no cabe sin tapar el juego: ahí su frase va dentro de las tarjetas de jugar solo. */
const chica = matchMedia("(max-width: 700px), (max-height: 480px)");
const GESTO = { gana: "festejo", copa: "festejo", remontada: "especial", punta: "especial", empate: "derrota", parejos: "derrota", ultimo: "saludo", nadieDigno: "derrota", todosCaen: "derrota", nadieDispara: "derrota", "vivo-canto": "festejo", "vivo-cae": "derrota", trampa: "derrota", adelantado: "derrota", estrella: "derrota" };
const el = (tag, clase) => { const e = document.createElement(tag); e.className = clase; return e; };

/** Una frase suya: { texto, v } (v: su audio), o null si está apagado. `ms`: cuánto puede durar la voz. */
function dichoDe(momento, datos = {}, ms = Infinity, juegoId = "") {
  const tono = leerNarrador(); if (tono === "apagado" || !FRASES[momento]) return null;
  const propioMomento = momento === "saludo" || momento.startsWith("regla-") ? "arranque" : ["gana", "ultimo", "empate", "copa", "nadieDigno"].includes(momento) ? "cierre" : "relleno";
  // Las de cada juego no están grabadas: con la voz encendida casi siempre habla, y de vez en cuando sale una escrita.
  const habla = suenaVozNarrador() && !vozBloqueada();
  if (Math.random() < (habla ? 0.2 : 0.6)) {
    let memoria; try { memoria = leerMemoriaNarrador(localStorage.getItem(CLAVE_MEMORIA_NARRADOR)); } catch { memoria = leerMemoriaNarrador(null); }
    for (const id of [`catalogo:${juegoId}`, `party:${juegoId}`, `fiesta:${juegoId}`]) {
      const propia = sacarFraseJuego(id, propioMomento, tono, memoria); if (!propia) continue;
      try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(propia.memoria)); } catch { /* sin almacenamiento */ }
      return { texto: propia.texto };
    }
  }
  let memoria; try { memoria = leerMemoriaNarrador(localStorage.getItem(CLAVE_MEMORIA_NARRADOR)); } catch { memoria = leerMemoriaNarrador(null); }
  const r = sacarFrasePersistente(momento, tono, datos, memoria, habla ? ms : undefined); if (!r) return null;
  try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(r.memoria)); } catch { /* sin almacenamiento */ }
  return r;
}
const faltaExplicar = clave => {
  if (!EXPLICACIONES[clave] || leerNarrador() === "apagado" || !suenaVozNarrador()) return false;
  try { return !(sessionStorage.getItem(EXPLICADOS) || "").split(",").includes(clave); } catch { return false; }
};
/** Explica un juego («copa» = la Copa) con su audio, una vez por sesión de este aparato. Devuelve los segundos que dura, o 0 si no toca. */
export function explicar(clave) {
  const e = EXPLICACIONES[clave]; if (!faltaExplicar(clave)) return 0;
  try {
    const ya = (sessionStorage.getItem(EXPLICADOS) || "").split(",");
    sessionStorage.setItem(EXPLICADOS, [...ya, clave].filter(Boolean).join(","));
  } catch { return 0; }
  decirVoz("explica-" + clave, e.d); return e.d;
}
export { callarVoz, explicando };
const conNombre = t => { const p = el("p", "na-renglon"), b = document.createElement("b"); b.textContent = "Don ALVur"; p.append(b, " ", t); return p; };
/** En pantalla, mientras explica, va la descripción corta del juego. */
const enCorto = juego => MINIJUEGOS.find(m => m.id === (juego === "cuarto" ? "plataforma" : juego))?.descripcion || "";
/** Para el velo de jugar solo: la primera vez explica; después, una de sus reglas. */
export const renglonRegla = juego => (explicar(juego) ? conNombre(enCorto(juego)) : renglon("regla-" + juego));
/** Renglón con su nombre para esas pantallas, o null si está apagado. */
export function renglon(momento, datos) {
  const t = dichoDe(momento, datos); if (!t) return null; if (t.v) decirVoz(t.v); return conNombre(t.texto);
}

/** Fondo de feria: rayos guinda y oro detrás de él. */
function fondo() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? "#7d1230" : "#9c1a3c"; g.beginPath(); g.moveTo(128, 150); g.arc(128, 150, 260, (i / 20) * Math.PI * 2, ((i + 1.03) / 20) * Math.PI * 2); g.fill(); }
  const luz = g.createRadialGradient(128, 130, 10, 128, 130, 170); luz.addColorStop(0, "#ffd21acc"); luz.addColorStop(0.55, "#ffb02033"); luz.addColorStop(1, "#ffb02000"); g.fillStyle = luz; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}

/** @param {{ juego: string, escena: any, catalogo: Promise<any>, nombreDe: (id: string) => string, explicado?: boolean, yo?: string | null }} o */
export function crearNarrador({ juego, escena, catalogo, nombreDe, explicado = false, yo = null }) {
  const caja = el("aside", "narrador oculto"), marco = el("div", "na-marco"), lienzo = document.createElement("canvas"), globo = el("div", "na-globo"), quien = el("b", ""), texto = el("p", ""), activar = el("button", "na-activar");
  caja.setAttribute("role", "status"); lienzo.setAttribute("aria-hidden", "true"); quien.textContent = "Don ALVur";
  activar.type = "button"; activar.textContent = "Activar sonido"; activar.setAttribute("aria-label", "Activar sonido"); activar.hidden = true;
  marco.append(lienzo); globo.append(quien, texto); caja.append(marco, globo); document.body.append(caja, activar);

  // ---------- Su figura ----------
  let f = null, pidiendo = false, mini = null, cam = null, diente = null, brillo = -1, listo = false;
  async function preparar() {
    if (pidiendo || chica.matches || leerNarrador() === "apagado") return; pidiendo = true;
    try {
      const suyo = (await catalogo).narrador; if (!suyo) return;
      const fig = await FigurasMJ.crear(suyo.ficha, { base: suyo.base, idFigura: "narrador" });
      mini = new THREE.Scene(); mini.background = fondo(); cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
      mini.add(new THREE.HemisphereLight(0xffffff, 0x8a5a60, 0.75));
      const d = new THREE.DirectionalLight(0xfff2dd, 1.25); d.position.set(2, 4, 5); mini.add(d);
      const b = new THREE.DirectionalLight(0xffc860, 0.8); b.position.set(-4, 3, -3); mini.add(b);
      mini.add(fig.obj); fig.obj.rotation.y = 0.18;
      const alto = fig.alto(); cam.position.set(0, alto * 0.74, alto * 2.05); cam.lookAt(0, alto * 0.69, 0);
      // El diente de oro: lo único dorado de su cabeza.
      const v = new THREE.Vector3(), cab = fig.obj.getObjectByName("Head"); fig.obj.updateMatrixWorld(true);
      const yCab = cab ? cab.getWorldPosition(v).y : 0;
      fig.obj.traverse(m => {
        if (diente || !m.isSkinnedMesh || Array.isArray(m.material) || !/297/.test(m.material.name || "")) return;
        const w = new THREE.Vector3(), pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count && !diente; i++) { m.boneTransform(i, w.fromBufferAttribute(pos, i)); m.localToWorld(w); if (w.y > yCab && w.z > 0) diente = { m, i }; }
      });
      f = fig; listo = true; if (hablando) { caja.classList.add("con-figura"); acomodar(); }
    } catch (e) { console.warn("Don ALVur sin figura", e); }
  }
  const v3 = new THREE.Vector3();
  function pintar(dt) {
    if (!hablando || !listo || chica.matches) return;
    f.update(dt);
    const R = escena.renderer, dpr = R.getPixelRatio(), w = marco.clientWidth, h = marco.clientHeight; if (!w || !h) return;
    const pw = Math.floor(w * dpr), ph = Math.floor(h * dpr); if (lienzo.width !== pw || lienzo.height !== ph) { lienzo.width = pw; lienzo.height = ph; }
    cam.aspect = w / h; cam.updateProjectionMatrix();
    R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true);
    const tono = R.toneMapping; R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 1); R.render(mini, cam); R.toneMapping = tono; // con escenario, el tono de cine va al final y aquí no pasa
    const g = lienzo.getContext("2d"), L = R.domElement;
    g.drawImage(L, 0, L.height - ph, pw, ph, 0, 0, pw, ph);
    R.setScissorTest(false); R.setViewport(0, 0, L.width / dpr, L.height / dpr);
    if (brillo >= 0 && diente) { // destello del diente
      brillo += dt; const k = Math.sin(Math.min(1, brillo / 0.7) * Math.PI);
      if (brillo > 0.7) brillo = -1;
      else {
        diente.m.boneTransform(diente.i, v3.fromBufferAttribute(diente.m.geometry.attributes.position, diente.i)); diente.m.localToWorld(v3).project(cam);
        const x = ((v3.x + 1) / 2) * pw, y = ((1 - v3.y) / 2) * ph, r = pw * 0.2 * k;
        g.save(); g.translate(x, y); g.rotate(brillo * 0.9); g.fillStyle = "#fffbe0"; g.shadowColor = "#ffd21a"; g.shadowBlur = r * 0.5; g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, q = i % 2 ? r * 0.12 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        g.closePath(); g.fill(); g.restore();
      }
    }
  }
  escena.alCuadro(pintar);

  // ---------- Hablar ----------
  // La voz puede acabar después del globo, ya en la ronda que sigue. En Desenfunda no: taparía el ¡YA!
  const COLA = juego === "desenfunda" ? 900 : 2200;
  let hablando = false, irse = 0, plazos = [], turno = 0;
  const luego = (ms, fn) => plazos.push(setTimeout(fn, ms));
  function callar() { plazos.forEach(clearTimeout); plazos = []; clearTimeout(irse); if (!hablando) return; hablando = false; caja.classList.remove("dentro"); const mio = ++turno; setTimeout(() => { if (turno === mio) caja.classList.add("oculto"); }, 220); }
  /** Lo mismo, hablando de un jugador: si es quien juega solo, de tú. */
  const decirDe = (momento, id, ms, otro) => decir(id && id === yo ? deTu(momento) : momento, { nombre: id && id !== yo ? nombreDe(id) : undefined, otro: otro && otro !== yo ? nombreDe(otro) : undefined }, ms);
  /** Primera esquina sin nada debajo. En la TV prefiere arriba (abajo están las figuras); jugando solo, abajo a la izquierda. */
  const ESQUINAS = document.body.classList.contains("solo") ? ["abajo", "", "abajo derecha", "derecha"] : ["", "columna", "derecha", "columna derecha", "abajo derecha", "abajo"];
  function acomodar() {
    const cosas = [...document.querySelectorAll(".titulo,.sub,.centro,.marcador,.podio,.podio div,.boton-tv,.sala,.barra-tv,.so-fin,.etiqueta,.ficha")].filter(x => !caja.contains(x) && (x.textContent.trim() || x.className.includes("etiqueta")) && getComputedStyle(x).visibility !== "hidden").map(x => x.getBoundingClientRect()).filter(r => r.width && r.height);
    let mejor = "", menos = Infinity;
    // Al final, abajo va el resultado y al centro el podio: él felicita desde arriba a la derecha.
    for (const e of fase === "fin" ? ["derecha", "", "columna derecha"] : ESQUINAS) {
      caja.classList.remove("abajo", "derecha", "columna"); if (e) caja.classList.add(...e.split(" "));
      // Se mide sin el desplazamiento de entrada: offset* no lo cuenta.
      const x = caja.offsetLeft, y = caja.offsetTop, w = caja.offsetWidth, h = caja.offsetHeight;
      const tapa = cosas.reduce((s, r) => s + Math.max(0, Math.min(x + w, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + h, r.bottom) - Math.max(y, r.top)), 0);
      if (tapa < menos) { menos = tapa; mejor = e; } if (!tapa) break;
    }
    caja.classList.remove("abajo", "derecha", "columna"); if (mejor) caja.classList.add(...mejor.split(" "));
  }
  /** Dice algo. ms: cuánto tiempo hay antes de que siga el juego. Devuelve si lo dijo. */
  function decir(momento, datos = {}, ms = 4600) {
    if (chica.matches || document.querySelector(".co-tabla")) return false;
    const t = dichoDe(momento, datos, ms + COLA, juego); if (!t) return false;
    if (t.v) decirVoz(t.v); mostrar(momento, t.texto, ms); return true;
  }
  // Mientras se juega habla en chiquito, en su esquina de abajo; en celular solo se oye. En Desenfunda no: taparía el ¡YA!
  let calladoDesde = 0;
  function vivo(hecho) {
    if (fase !== "juego" || juego === "desenfunda" || explicando() || document.querySelector(".co-tabla")) return;
    const m = momentoVivo(hecho, performance.now() - calladoDesde); if (!m) return;
    const t = dichoDe(m, {}, Infinity, juego); if (!t) return;
    const ms = 1000 * (GRABADAS.find(x => x.v === t.v)?.d || 4) + 300;
    calladoDesde = performance.now() + ms; if (t.v) decirVoz(t.v);
    if (!chica.matches) mostrar(m, t.texto, ms, true);
  }
  setInterval(() => { activar.hidden = !vozBloqueada(); vivo(null); }, 1000);
  function mostrar(momento, dice, ms, chiquito = false) {
    preparar(); clearTimeout(irse); turno++; hablando = true; caja.classList.toggle("vivo", chiquito);
    texto.textContent = dice; caja.classList.remove("oculto"); caja.classList.toggle("con-figura", listo); if (chiquito) caja.classList.remove("abajo", "derecha", "columna"); else acomodar(); void caja.offsetWidth; caja.classList.add("dentro");
    if (listo) { f.anim(GESTO[momento.replace("-tu", "")] || "saludo", { mezcla: 0.15, luego: () => f.anim("reposo", { mezcla: 0.3 }) }); if (!QUIETO) setTimeout(() => { if (hablando) brillo = 0; }, 650); }
    if (!chiquito) sonar("narrador"); irse = setTimeout(callar, ms);
  }

  let marcador = [], dijoRegla = explicado, saludando = false, explico = false, fase = "lobby";
  return {
    preparar, callar, decir: decirDe, vivo,
    /** Está saludando o explicando, o le falta explicar (con la figura en pantalla y voz). */
    ocupado: () => explicando() || (saludando && !explico) || (!chica.matches && faltaExplicar(juego)),
    /** En el lobby, cuando ya hay alguien con su personaje cargado. */
    regla(ms = 8000) {
      if (saludando) return;
      let saludo = false; try { saludo = fase === "lobby" && !sessionStorage.getItem(SALUDO); sessionStorage.setItem(SALUDO, "1"); } catch { /* sin almacenamiento */ }
      const ocupar = seg => { saludando = true; setTimeout(() => { saludando = false; }, seg * 1000 + 400); }; // el lobby vuelve a preguntar solo
      if (saludo && decir("saludo", {}, 7800)) return ocupar(7.8);
      const seg = fase === "lobby" && !chica.matches ? explicar(juego) : 0;
      if (seg) { preparar(); mostrar("saludo", enCorto(juego), seg * 1000); explico = dijoRegla = true; return ocupar(seg); }
      if (!dijoRegla && fase !== "fin") dijoRegla = decir("regla-" + juego, {}, ms);
    },
    /** Entre rondas. `hecho`: algo que pasó en la ronda y vale más que el marcador ({ momento, id }). */
    ronda(ranking, hecho, ms) {
      const m = hecho || momentoDeRonda(marcador, ranking); marcador = ranking.map(r => ({ id: r.id, puntos: r.puntos }));
      if (m) decirDe(m.momento, m.id, ms, m.otro);
    },
    /** `ranking`: función con el resultado; `antes`: momento que manda sobre «gana» (nadie fue digno). */
    fase(f2, ranking) {
      if (f2 === "juego" && fase !== "juego") calladoDesde = performance.now() - 4000;
      fase = f2; if (f2 === "juego" || f2 === "lobby") { callar(); if (f2 === "lobby" || juego === "desenfunda") callarVoz(); }
      if (f2 !== "lobby") { saludando = false; if (explicando()) callarVoz(); }
      if (f2 === "cuenta") { marcador = []; if (!dijoRegla) this.regla(2800); else callar(); }
      if (f2 !== "fin") return;
      callar();
      luego(1300, () => {
        const r = ranking(); if (fase !== "fin" || !Array.isArray(r)) return;
        const lista = this.nadie ? [{ momento: "nadieDigno" }] : momentosDelFin(r); this.nadie = false;
        lista.forEach((m, i) => luego(i * 6600, () => { if (fase === "fin") decirDe(m.momento, m.id, 6300); }));
      });
    },
    nadie: false,
  };
}
