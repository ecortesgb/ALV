// Lo que mueve el selector por niveles: estado, pantallas, control, teclado y dedo. Va fuera de React porque todo se anima a la vez;
// SelectorNiveles.tsx pone la página y le pasa los datos. El pie, el control, el teclado y el dedo usan la misma tabla de acciones.
import { alCambiarEstilo, estiloBotones } from "../../app/estiloBotones";
import { dialogo, tomarMando, traducir, type BotonMando } from "../../app/mando";
import { juegoAbierto } from "../../app/marco";
import { sonar } from "../../app/sonido";
import { conSegmentos, figuraPara, type FiltroMazo } from "../mazoDatos";
import type { Id, Plano } from "../tipos";
import { Carrusel, type Pinta } from "./carrusel";
import { Elevador, fondoDe } from "./elevador";
import { categoria, esc, img, nombreReal, panel, reverso, urlArte } from "./plantillas";
import { buscar, claveDe, color2De, colorDe, colorSaga, columnasDe, fichaDe, filasDe, inicialDe, logoDe, logoSaga, logoSub, lugarDe, nombreSaga, pisosHasta, plano as sinAcentos, portadaSaga, SIN_FILTRO, type Columna, type Forma, type Grupo, type Persona } from "./selectorEstado";
import { Visor } from "./visor";
import { ASPECTO_SAGA } from "../galeriaDatos";

export interface Enchufes {
  todos: Persona[]; /** La forma que ya tiene puesta. */ mia: string | null;
  planoDe: (f: Forma) => Plano | null; busto: (id: Id) => string | null;
  libre: (id: Id) => boolean; comprar: ((id: Id, nombre: string) => void) | null;
  recientes: () => Id[]; anota: (id: Id) => void; favoritos: () => Id[]; guardaFavoritos: (l: readonly Id[]) => void;
  /** Pinta la carta de una figura; devuelve cómo quitarla. */ carta: (e: HTMLElement, f: Forma, grande: boolean) => () => void;
  elegir: (f: Forma) => void; salir: () => void; album: ((id: Id) => void) | null; /** Abre la ventana de filtros. */ filtros: (f: FiltroMazo, saga: Id, actual: Persona) => void;
}
export interface Nucleo { /** Cambió lo que se puede usar. */ refresca: () => void; filtra: (f: FiltroMazo, quien?: Id) => void; quita: () => void }

type Tecla = "a" | "o" | "x" | "y" | "l1" | "r1" | "l2" | "r2" | "v";
type Flecha = "izq" | "der" | "arr" | "aba";
type Boton = Tecla | Flecha | "sube" | "baja" | "acerca";
type Modo = "mando" | "teclado" | "raton" | "dedo";
type Accion = readonly [string, () => void];
const DIR: Readonly<Record<Flecha, readonly [number, number]>> = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] };
const PISO: Readonly<Record<string, number>> = { sube: -1, baja: 1 };
const esFlecha = (k: string): k is Flecha => k in DIR;
const TECLAS: Readonly<Record<string, Boton>> = { arrowleft: "izq", arrowright: "der", arrowup: "arr", arrowdown: "aba", enter: "a", " ": "a", pageup: "sube", pagedown: "baja", escape: "o", backspace: "o", x: "x", c: "x", y: "y", t: "y", q: "l1", e: "r1", a: "l2", 1: "l2", d: "r2", 3: "r2", f: "v", z: "acerca" };
/** Los nombres de siempre de mando.ts → los de aquí. */
const DE_MANDO: Readonly<Partial<Record<BotonMando, Boton>>> = { x: "a", start: "a", o: "o", c: "x", t: "y", l1: "l1", r1: "r1", l2: "l2", r2: "r2", sel: "v", arr: "arr", aba: "aba", izq: "izq", der: "der", varr: "sube", vaba: "baja" };
const EN_CONTROL: readonly (readonly [number, BotonMando])[] = [[0, "x"], [1, "o"], [2, "c"], [3, "t"], [4, "l1"], [5, "r1"], [6, "l2"], [7, "r2"], [8, "sel"], [9, "start"], [12, "arr"], [13, "aba"], [14, "izq"], [15, "der"]];
const MOVIMIENTOS = [["saludo", "Saludo"], ["victoria", "Victoria"], ["especial", "Especial"], ["entrada", "Entrada"]] as const;
const FAVORITOS = "Favoritos", SEGUIR = "Seguir con", LIBRES = "Desbloqueados";
const mod = (i: number, n: number) => ((i % n) + n) % n;

export function crearNucleo(B: HTMLElement, d: Enchufes): Nucleo {
  const $ = <T extends HTMLElement = HTMLElement>(c: string) => B.querySelector<T>(".n-" + c)!;
  const corte = new AbortController(), { signal } = corte, reduce = matchMedia("(prefers-reduced-motion: reduce)"), calma = () => reduce.matches, quieto = () => calma() || document.hidden;
  const relojes = new Set<number>(), luego = (f: () => void, ms: number) => { const t = window.setTimeout(() => { relojes.delete(t); f(); }, ms); relojes.add(t); return t; };
  const TODOS = d.todos, SAGAS = [...new Set(TODOS.map(p => p.saga))], COLS = new Map(TODOS.map(p => [p.id, columnasDe(p)] as const));
  const FORMA = new Map(TODOS.flatMap(p => [...p.formas, ...COLS.get(p.id)!.flatMap(c => c.trajes.map(t => t.f))].map(f => [f.clave, f] as const)));
  const gente = (s: Id) => TODOS.filter(p => p.saga === s), dePersona = (id: Id) => TODOS.find(p => p.id === id || p.formas.some(f => f.id === id));
  const elegida = (p: Persona): Forma => FORMA.get(vista.get(p.id) ?? "") ?? p.formas.find(f => f.id === p.principal.cara.id && d.libre(f.id)) ?? p.formas.find(f => d.libre(f.id)) ?? p.formas[0]!;
  const vista = new Map<Id, string>(), recuerdo = new Map<string, Persona>(), ultimo = new Map<Columna, number>();
  const primera = (d.mia && FORMA.get(d.mia)) || TODOS[0]!.formas[0]!;
  vista.set(primera.p.id, primera.clave); recuerdo.set(nombreSaga(primera.p.saga), primera.p);

  let niv = 1, dir = 1, lista: Persona[] = [], grupos: Grupo[] = [], todosAhora: Persona[] = [], nombre = "", saga: Id = primera.p.saga, P: Persona = primera.p, F: Forma = primera;
  let cols: Columna[] = [], col = 0, cara: "3d" | "carta" = "3d", vuelta = false, cerca = false, foco = 0, nueva = false, repite = false, nadie = false, ganando = false;
  let enRapidos = false, rap = 0, buscando = false, filtro: FiltroMazo = SIN_FILTRO, antes: { niv: number; todos: Persona[]; nombre: string; p: Persona } | null = null, modo: Modo = "mando";
  let limpiaCarta: (() => void) | null = null;

  const V = new Visor($<HTMLIFrameElement>("lienzo"), $("toca"), signal);
  const L = new Elevador(B, $("fondo"), { nivel: () => niv, suelo: () => V.suelo(), calma, alLlegar: () => { V.base(false); golpe(); } });
  V.alMedir = () => L.recoloca(); V.alFallar = () => avisa("Esa figura no cargó. Revisa tu conexión o prueba con otra.");
  const cS = new Carrusel($("cSagas"), { lados: 3, primero: .76, resto: .44, chica: .76, giro: 30 }, calma, signal), cG = new Carrusel($("cGente"), { primero: .72, resto: .36, chica: .72, fila: true }, calma, signal),
    cF = new Carrusel($("cForma"), { primero: 1.2, resto: .95, chica: .8, giro: 14, cae: .01 }, calma, signal);

  // ---------- Fondo y avisos ----------
  const ponTexto = (e: HTMLElement, html: string) => { e.innerHTML = html; e.querySelectorAll("button").forEach(b => { b.type = "button"; b.dataset.sinClic = ""; }); };
  const golpe = () => { if (!quieto()) $("lienzo").animate([{ translate: "0 0" }, { translate: "0 9px" }, { translate: "0 -3px" }, { translate: "0 0" }], { duration: 300, easing: "ease-out" }); };
  function ambiente(p: Persona | null, hacia = dir) {
    const c = p ? colorDe(p) : colorSaga(saga); B.style.setProperty("--sg", colorSaga(p?.saga ?? saga)); B.style.setProperty("--sg2", p ? color2De(p) : c); B.style.setProperty("--amb", c);
    L.va(p && niv > 1 ? lugarDe(p) : portadaSaga(saga), hacia || 1);
  }
  /** El texto acompaña el sentido del cambio. */
  const lleva = (e: HTMLElement, h: number) => { if (!quieto()) e.animate([{ translate: `0 ${h * 22}px`, opacity: .2 }, { translate: "0 0", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); };
  let ta = 0; const avisa = (t: string) => { const a = $("aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(ta); ta = luego(() => a.classList.remove("on"), 2200); };
  /** La tarjeta elegida crece y se vuelve el lugar siguiente. */
  function vuela(x: HTMLElement | undefined, gira = false) {
    if (!x || quieto()) return;
    const r = x.getBoundingClientRect(), v = document.createElement("div"), X = innerWidth / 2 - r.left - r.width / 2, Y = innerHeight * .44 - r.top - r.height / 2; v.className = "vuela";
    v.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--w:${r.width}px`; v.append(x.querySelector(".dentro")!.cloneNode(true)); B.append(v);
    v.animate(gira ? [{ transform: "none" }, { transform: `translate(${X}px,${Y}px) scale(1.12) rotateY(70deg)`, opacity: 1, offset: .6 }, { transform: `translate(${X}px,${Y}px) scale(1.2) rotateY(90deg)`, opacity: 0 }]
      : [{ transform: "none", opacity: 1 }, { transform: `translate(${X}px,${Y}px) scale(2.6)`, opacity: 0 }], { duration: gira ? 360 : 420, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => v.remove();
  }

  // ---------- Niveles ----------
  function encuadre() {
    const g = innerWidth > 820, z = cerca ? .5 : 1;
    V.encuadra(niv === 3 && cara === "carta" && g ? { x: -.12, y: -.075, z: 1.12 } : niv === 4 ? (g ? { x: -.17, y: -.02, z: .94 } : { x: 0, y: -.07, z: 1.45 }) : g ? { x: .02, y: -.075, z: 1.12 * z } : { x: 0, y: -.015, z: 1.42 * z });
  }
  function nivel(n: number) {
    const de = niv;
    if (de !== n) {
      dir = n > de ? 1 : -1; if (n !== 3) cerca = false;
      if (!quieto()) {
        const y = Math.max(de, n) > 3 ? 12 : 46, o = { duration: 340, easing: "cubic-bezier(.3,.7,.2,1)" };
        $("n" + de).animate([{ translate: "0 0" }, { translate: `0 ${-dir * y}%` }], o); $("n" + n).animate([{ translate: `0 ${dir * y}%` }, { translate: "0 0" }], { ...o, duration: 460 });
      }
    }
    niv = n; B.dataset.niv = String(n); for (const k of [1, 2, 3, 4]) $("n" + k).inert = k !== n;
    V.activo(n > 2); encuadre(); $("fav").hidden = n === 1; pie(); ruta(); L.recoloca();
  }
  const esFavorito = (p: Persona) => d.favoritos().some(id => dePersona(id) === p);
  function ruta() {
    const l: [string, number][] = [["Sagas", 1]]; if (niv > 1) l.push([nombre, 2]); if (niv > 2) l.push([P.nombre, 3]); if (niv > 3) l.push(["Personalizar", 4]);
    ponTexto($("ruta"), l.map(([t, n], i) => `<button data-n="${n}"${i === l.length - 1 ? ' aria-current="step"' : ""}>${esc(t)}</button>`).join("")); $("fav").setAttribute("aria-pressed", String(niv > 1 && esFavorito(P)));
  }
  const pintaSaga: Pinta = (e, i) => {
    const s = SAGAS[i]!, g = gente(s), mandada = ASPECTO_SAGA[s]?.cara, principal = g.find(p => p.formas.some(f => f.id === mandada)) ?? g[0]!, foto = principal.formas.find(f => f.id === mandada)?.t.foto ?? principal.principal.cara.foto;
    const otros = g.filter(p => p !== principal), dos = [otros[Math.floor(otros.length * .25)], otros[Math.floor(otros.length * .7)]].filter((p): p is Persona => !!p);
    e.innerHTML = `<div class="saga" style="--c:${colorSaga(s)}"><span class="pernos"><i></i><i></i><i></i><i></i></span><span class="esc" style="background-image:url('${fondoDe(portadaSaga(s), true)}')"></span>${dos.map((p, j) => img(p.principal.cara.foto, `q q${j}`)).join("")}${img(foto, "cara")}<span class="pie">${img(urlArte(logoSaga(s)), "", nombreSaga(s))}</span></div>`;
  };
  cS.alCambiar = (i, callado) => {
    const s = SAGAS[i]!, g = gente(s), de = SAGAS.indexOf(saga); let h = Math.sign(i - de) || 1; if (Math.abs(i - de) > SAGAS.length / 2) h = -h;
    if (!callado) { sonar("tic"); dir = h; lleva($("dSaga"), h); }
    saga = s; ambiente(null);
    const subs = [...new Map(g.flatMap(p => (p.sub ? [[p.sub.id, p.sub] as const] : []))).values()];
    ponTexto($("dSaga"), `<h1>${esc(nombreSaga(s))}</h1><p>${g.length === 1 ? "1 personaje" : `${g.length} personajes`}</p><div class="subs">${subs.map(x => { const l = logoSub(x); return l ? img(urlArte(l), "", x.nombre) : ""; }).join("")}</div>`);
  };
  cS.alTocar = () => entraSaga();

  // ---------- Accesos rápidos ----------
  const recientes = () => d.recientes().filter(x => FORMA.has(x)), favoritas = () => [...new Set(d.favoritos().flatMap(id => dePersona(id) ?? []))];
  const caraDe = (id: Id) => img(d.busto(id));
  function rapidos() {
    const r = recientes().slice(0, 3), f = favoritas().slice(0, 3);
    ponTexto($("rapidos"), (r.length ? `<span class="rot"><b class="bt l1"></b>Seguir con</span>${r.map(x => `<button class="cara" data-r="f:${x}" aria-label="${esc(FORMA.get(x)!.p.nombre)}">${caraDe(x)}</button>`).join("")}` : "")
      + `<span class="rot"><b class="bt r1"></b>Favoritos</span>${f.map(p => `<button class="cara" data-r="v:${p.id}" aria-label="${esc(p.nombre)}, favorito">${caraDe(elegida(p).id)}</button>`).join("") || '<button data-r="fav">Ninguno aún</button>'}`
      + '<button data-r="mios"><b class="bt l2"></b>Desbloqueados</button><button data-r="azar"><b class="bt x"></b>Al azar</button>');
    marcaRapido();
  }
  const botonesRapidos = () => [...$("rapidos").querySelectorAll("button")];
  const marcaRapido = () => botonesRapidos().forEach((b, i) => b.classList.toggle("foco", enRapidos && i === rap));
  /** Muestra a uno sin elegirlo todavía. LB y RB pasan entre los de esa misma fila; B regresa a ella. */
  function muestraDe(l: Persona[], n: string, f: Forma) {
    sonar("encaje"); vista.set(f.p.id, f.clave); nombre = n; enRapidos = false; marcaRapido(); saga = f.p.saga; filas(l, true); lista = l; pintaGrupos();
    const sale = viaja(f.p); ponFila(l.indexOf(f.p)); verForma(f.p, true); sale();
  }
  function ultimoUsado(id?: Id) {
    const r = recientes(); if (!r.length) { avisa("Aún no has jugado con nadie."); return; }
    for (const x of [...r].reverse()) vista.set(FORMA.get(x)!.p.id, x);
    muestraDe([...new Set(r.map(x => FORMA.get(x)!.p))], SEGUIR, FORMA.get(id ?? r[0]!)!);
  }
  function verFavoritos(id?: Id) {
    const l = favoritas(); if (!l.length) { avisa("Aún no tienes favoritos. Márcalos con la estrella."); return; }
    muestraDe(l, FAVORITOS, elegida(l.find(p => p.id === id) ?? l[0]!));
  }
  function rapido(q: string) {
    if (q.startsWith("f:")) return ultimoUsado(q.slice(2));
    if (q.startsWith("v:")) return verFavoritos(q.slice(2));
    if (q === "azar") return azar();
    if (q === "fav") return verFavoritos();
    const l = TODOS.filter(p => p.formas.some(f => d.libre(f.id))); if (!l.length) return;
    for (const p of l) if (!d.libre(elegida(p).id)) vista.set(p.id, p.formas.find(f => d.libre(f.id))!.clave);
    sonar("encaje"); abre(l, LIBRES);
  }
  function azar() { const l = TODOS.flatMap(p => p.formas).filter(f => d.libre(f.id)); if (l.length) directo(l[Math.floor(Math.random() * l.length)]!); }
  const viaja = (p: Persona) => L.prepara(lugarDe(p), pisosHasta(p, gente(p.saga), L.ahora));
  /** Va directo a una figura, dejando listo el camino de regreso. */
  function directo(f: Forma) {
    sonar("encaje"); const de = niv; if (buscando) finBusca();
    vista.set(f.p.id, f.clave); nombre = nombreSaga(f.p.saga); saga = f.p.saga; enRapidos = false; marcaRapido(); cS.salta(SAGAS.indexOf(f.p.saga)); filas(gente(f.p.saga)); lista = grupoDe(f.p).lista; pintaGrupos();
    const sale = de === 1 ? viaja(f.p) : () => {}; ponFila(lista.indexOf(f.p)); verForma(f.p, true); sale();
  }

  // ---------- Personajes ----------
  const pintaPersona = (l: Persona[]): Pinta => (e, i) => d.carta(e, elegida(l[i]!), true);
  const grupoDe = (p: Persona) => grupos.find(g => g.lista.includes(p)) ?? grupos[0]!;
  const enGrupo = () => grupos.findIndex(g => g.lista === lista);
  function filas(l: Persona[], una = false) { todosAhora = l; grupos = filasDe(l, una); if (una && grupos[0]) grupos[0].lista = l; }
  const ponFila = (i: number, entra = 0) => cG.pon(lista.length, pintaPersona(lista), Math.max(0, i), entra);
  function entraSaga() { sonar("encaje"); vuela(cS.centro); abre(gente(saga), nombreSaga(saga)); }
  function abre(l: Persona[], n: string, p?: Persona) {
    nombre = n; enRapidos = false; marcaRapido(); filas(l, n === FAVORITOS || n === SEGUIR); const r = p ?? recuerdo.get(n), q = r && l.includes(r) ? r : l[0]!;
    lista = grupoDe(q).lista; precargaLugares(l); nivel(2); pintaGrupos(); ponFila(lista.indexOf(q), 1); marcaGrupo(); pie();
  }
  const bajados = new Set<string>(), baja = (id: string) => { if (!bajados.has(id)) { bajados.add(id); new Image().src = fondoDe(id); } };
  const precargaLugares = (l: Persona[]) => { for (const id of new Set(l.map(lugarDe))) baja(id); };
  let tp = 0;
  cG.alCambiar = (i, callado) => {
    const p = lista[i]; if (!p) return;
    if (!callado) { sonar("tic"); const k = (q: Persona) => grupos.findIndex(g => g.clave === claveDe(q)); dir = Math.sign(k(p) - k(P)) || dir; }
    P = p; if (!buscando) { recuerdo.set(nombre, p); const g = grupos.find(x => x.lista.includes(p)); if (g) g.i = i; }
    ambiente(p); const f = elegida(p), c = categoria(f.id), n = p.formas.length, texto = fichaDe(f.id)?.descripcion;
    ponTexto($("dGente"), `<h1>${esc(p.nombre)}</h1><p>${img(c.icono)} ${esc(c.nombre)}${c.nombre ? " · " : ""}${n === 1 ? "1 traje" : n + " trajes"} · <span class="cuenta">${i + 1} de ${lista.length}</span></p>${texto ? `<p class="desc">${esc(texto)}</p>` : ""}`); lleva($("dGente"), dir);
    if (niv === 2) { ruta(); marcaGrupo(); }
    clearTimeout(tp); tp = luego(() => V.precarga(planos([f])), 350);
  };
  cG.alTocar = () => { sonar("encaje"); vuela(cG.centro, true); verForma(P, true); };
  function pintaGrupos() {
    const g = $("grupos");
    if (buscando) { g.classList.add("letras"); ponTexto(g, [...new Set(TODOS.map(inicialDe))].sort().map(x => `<button data-l="${x}">${x}</button>`).join("")); return; }
    g.classList.remove("letras");
    ponTexto(g, grupos.length < 2 ? "" : grupos.map((x, i) => {
      const p = x.lista[0]!, l = logoSub(p.sub) ?? (p.sub ? null : logoSaga(p.saga)), n = p.sub?.nombre ?? nombreSaga(p.saga); return `<button data-i="${i}" aria-label="${esc(n)}">${l ? img(urlArte(l)) : esc(n)}</button>`;
    }).join("")); marcaGrupo();
  }
  function marcaGrupo() {
    if (buscando) return;
    const g = $("grupos"), a = enGrupo();
    g.querySelectorAll<HTMLElement>("button").forEach(b => { const si = Number(b.dataset.i) === a; if (si && b.getAttribute("aria-pressed") !== "true" && niv === 2) g.scrollTo({ left: b.offsetLeft - g.clientWidth / 2 + b.offsetWidth / 2, top: b.offsetTop - g.clientHeight / 2 + b.offsetHeight / 2, behavior: quieto() ? "auto" : "smooth" }); b.setAttribute("aria-pressed", String(si)); });
  }
  /** Cambiar de subsección sube o baja toda la fila, como pasar de piso. */
  function aGrupo(i: number, hacia?: number, donde?: "ini" | "fin") {
    const g = grupos[i], a = enGrupo(); if (!g || i === a) return;
    dir = hacia ?? (Math.sign(i - a) || 1); sonar("carta"); lista = g.lista; const l = lista;
    cG.sube(donde === "ini" ? 0 : donde === "fin" ? l.length - 1 : Math.min(g.i, l.length - 1), dir, l.length, pintaPersona(l));
  }
  function otroGrupo(h: number) { if (buscando) return otraLetra(h); if (grupos.length < 2) { if (nombre !== FAVORITOS && nombre !== SEGUIR) otraSaga(h); return; } aGrupo(mod(enGrupo() + h, grupos.length), h); }
  // Al terminar la fila baja a la siguiente; antes de la primera carta, sube a la anterior. Con la flecha apretada espera a que la sueltes.
  cG.alAcabar = h => { if (buscando || repite) return false; const i = enGrupo() + h; if (!grupos[i]) return false; aGrupo(i, h, h > 0 ? "ini" : "fin"); return true; };
  function otraSaga(h: number) {
    if (buscando) return otraLetra(h);
    const i = mod(SAGAS.indexOf(saga) + h, SAGAS.length), s = SAGAS[i]!, l = gente(s); saga = s; cS.salta(i); saga = s; nombre = nombreSaga(s); dir = h; precargaLugares(l); filas(l);
    const r = recuerdo.get(nombre), p = r && l.includes(r) ? r : l[0]!; P = p; lista = grupoDe(p).lista; pintaGrupos(); sonar("carta"); cG.sube(lista.indexOf(p), h, lista.length, pintaPersona(lista)); ruta(); pie();
  }

  // ---------- Búsqueda: filtra el mismo carrusel mientras escribes ----------
  const texto = $<HTMLInputElement>("texto");
  function abreBusca() {
    if (niv > 2 || buscando) { texto.focus(); return; }
    antes = { niv, todos: todosAhora, nombre, p: P }; buscando = true; filtro = SIN_FILTRO; B.classList.add("buscando"); nombre = "Buscar"; texto.value = ""; nivel(2); filtra(filtro); pintaGrupos(); if (modo !== "mando") texto.focus();
  }
  function finBusca() { buscando = nadie = false; antes = null; filtro = SIN_FILTRO; B.classList.remove("buscando"); $("cGente").classList.remove("vacio"); texto.value = ""; texto.blur(); }
  function cierraBusca() { const a = antes!; finBusca(); if (a.niv === 1) { nivel(1); cS.alCambiar?.(cS.i, true); } else abre(a.todos, a.nombre, a.p); }
  function filtra(f: FiltroMazo, quien?: Id) {
    filtro = f; const l = buscar(TODOS, f); nadie = !l.length; $("cGente").classList.toggle("vacio", nadie);
    if (nadie) { ponTexto($("dGente"), "<h1>Nadie coincide</h1><p>Prueba con otro nombre, con su saga o con su grupo.</p>"); pie(); return; }
    if (conSegmentos(f)) for (const p of l) { const t = figuraPara(p.principal, f, d.libre); if (sinAcentos(f.texto) !== sinAcentos(p.nombre) && FORMA.has(t.id)) vista.set(p.id, t.id); }
    lista = l; ponFila(quien ? l.findIndex(p => p.id === quien) : 0); pie();
  }
  texto.addEventListener("focus", () => { if (modo === "mando") ponModo("teclado"); if (!buscando) abreBusca(); }, { signal });
  texto.addEventListener("input", () => filtra({ ...filtro, texto: texto.value.slice(0, 60) }), { signal });
  function aLetra(x: string) { const i = lista.findIndex(p => inicialDe(p) === x); if (i >= 0) { sonar("tic"); cG.salta(i); } }
  function otraLetra(h: number) { const l = [...new Set(lista.map(inicialDe))]; if (l.length) aLetra(l[mod(l.indexOf(inicialDe(P)) + h, l.length)]!); }

  // ---------- Versiones ----------
  const trajes = () => cols[col]!.trajes, traje = () => Math.max(0, trajes().findIndex(e => e.f.clave === F.clave));
  /** Cada variante recuerda el último traje que viste en ella. */
  const muestra = (i: number) => { const c = cols[i]!; return (c.trajes.find(e => e.f.clave === F.clave) ?? c.trajes[ultimo.get(c) ?? 0]!).f; };
  function verForma(p: Persona, nuevo: boolean, h?: number) {
    P = p; F = elegida(p); cols = COLS.get(p.id)!; if (niv < 3) ponCara("3d", true); desvoltea();
    col = Math.max(0, cols.findIndex(c => c.trajes.some(e => e.f.clave === F.clave))); nivel(3); dir = h ?? dir; B.classList.toggle("sola", cols.length < 2); nueva = true;
    cF.pon(cols.length, (e, i) => d.carta(e, muestra(i), false), col, nuevo ? 1 : 0);
  }
  cF.alCambiar = (i, callado) => {
    if (!callado) { sonar("tic"); let h = Math.sign(i - col) || 1; if (cF.ronda && Math.abs(i - col) > cols.length / 2) h = -h; dir = h; }
    col = i; if (!trajes().some(e => e.f.clave === F.clave)) F = trajes()[ultimo.get(cols[col]!) ?? 0]!.f; cambiaFigura(!!callado);
  };
  cF.alTocar = () => elegir();
  const planos = (l: readonly (Forma | undefined)[]) => l.flatMap(f => (f && d.planoDe(f)) ?? []);
  let tf = 0;
  function cambiaFigura(callado: boolean) {
    vista.set(P.id, F.clave); desvoltea(); cF.refresca(); ficha(true); if (cara === "carta") { lleva($("cartaG"), dir * 3); lleva($("datos"), dir); }
    clearTimeout(tf); const pon = () => { ponFigura(nueva); nueva = false; const j = lista.indexOf(P), v = [...trajes().map(e => e.f), ...[1, -1].map(h => muestra(mod(col + h, cols.length))), ...(lista.length > 1 ? [1, -1].map(h => elegida(lista[mod(j + h, lista.length)]!)) : [])].filter(x => x.id !== F.id); luego(() => V.precarga(planos([...new Map(v.map(x => [x.id, x])).values()].slice(0, 5))), 500); };
    if (callado) pon(); else tf = luego(pon, 120);
    if (niv === 4) taller();
  }
  /** Sube o baja entre los trajes de la variante: con máscara, sin ella, su otra identidad. */
  function ponTraje(j: number, h: number) {
    const e = trajes()[j]; if (!e) return; const misma = e.f.id === F.id; ultimo.set(cols[col]!, j); dir = h; F = e.f;
    if (misma) { sonar("encaje"); vista.set(P.id, F.clave); ponFigura(false, true); ficha(true); if (niv === 4) taller(); return; }
    sonar("carta"); cambiaFigura(false);
  }
  function otroTraje(h: number) { const n = trajes().length; if (n > 1) ponTraje(mod(traje() + h, n), h); }
  const bustoDe = (f: Forma) => d.busto(f.cambio && P.id === "iron-man" ? "tony-stark" : f.id);
  function pintaTrajes() { const l = trajes(), j = traje(), x = $("estilos"); x.hidden = l.length < 2; ponTexto(x, l.map((e, i) => `<button data-j="${i}" aria-pressed="${i === j}" aria-label="${esc(e.nombre)}">${img(bustoDe(e.f))}<span>${esc(e.nombre)}</span></button>`).join("")); }
  const desvoltea = () => { vuelta = false; B.classList.remove("vuelta"); };
  /** Arriba o abajo cambia entre la figura y su carta. Lo elegido se queda al pasar de variante o de personaje. */
  function ponCara(v: "3d" | "carta", callado = false, h = v === "carta" ? 1 : -1) {
    const de = cara; cara = v; if (v === "carta") cerca = false; desvoltea(); B.classList.toggle("encarta", v === "carta"); marcaVista(); if (callado || de === v) return;
    sonar("carta"); nivel(3); pintaCarta(); if (quieto()) return;
    const l = $("lienzo"), c = $("cartaG"), [sale, entra] = v === "carta" ? [l, c] : [c, l], o = { duration: 460, easing: "cubic-bezier(.3,.7,.2,1)" }, k = (e: HTMLElement, y: number) => (e === l ? `0 ${y}vh` : `-50% calc(-50% + ${y}vh)`);
    sale.animate([{ translate: k(sale, 0), opacity: 1 }, { translate: k(sale, -h * 70), opacity: 0 }], o); entra.animate([{ translate: k(entra, h * 70), opacity: .3 }, { translate: k(entra, 0), opacity: 1 }], o); lleva($("datos"), h);
  }
  const otraCara = (h: number) => { if (niv === 3) ponCara(cara === "3d" ? "carta" : "3d", false, h); };
  function marcaVista() { $("vista").querySelectorAll<HTMLElement>("button").forEach(b => { const v = b.dataset.v; if (v === "cerca") { b.hidden = cara === "carta"; b.textContent = cerca ? "Alejar" : "Acercar"; } if (v !== "album") b.setAttribute("aria-pressed", String(v === "cerca" ? cerca : v === cara)); }); }
  function acerca() { if (niv !== 3 || cara === "carta") return; cerca = !cerca; sonar("tic"); marcaVista(); encuadre(); L.recoloca(); }
  function pintaCarta() {
    limpiaCarta?.(); const c = $("cartaG"); c.innerHTML = `<span class="giro3"><span class="lado"></span><span class="lado atras">${reverso(F)}</span></span>`; limpiaCarta = d.carta(c.querySelector<HTMLElement>(".lado")!, F, true); $("datos").innerHTML = panel(F);
  }
  function voltea() { vuelta = !vuelta; sonar("voltear"); B.classList.toggle("vuelta", vuelta); pie(); }
  V.alSubir = h => otraCara(h);
  { let y0: number | null = null, mov = false; const c = $("cartaG");
    c.addEventListener("pointerdown", e => { y0 = e.clientY; mov = false; try { c.setPointerCapture(e.pointerId); } catch { /* puntero que ya no existe */ } }, { signal });
    c.addEventListener("pointermove", e => { if (y0 !== null && Math.abs(e.clientY - y0) > 60) { mov = true; const h = e.clientY < y0 ? 1 : -1; y0 = null; otraCara(h); } }, { signal });
    c.addEventListener("pointerup", () => { y0 = null; }, { signal }); c.addEventListener("click", () => { if (!mov) voltea(); }, { signal }); }
  const tieneCareta = (f: Forma) => trajes().some(e => e.f.id === f.id && e.f.cambio === "careta");
  function ponFigura(saluda: boolean, misma = false) {
    const f = F, p = d.planoDe(f); if (!p) { avisa("Esa figura no está disponible."); return; }
    void V.pon(p, { dir: L.viajando ? -1 : dir, pedestal: !L.viajando && lugarDe(f.p) !== portadaSaga(f.p.saga), color: colorDe(f.p), gesto: saluda ? (p.clips.saludo ? "saludo" : p.clips.entrada ? "entrada" : null) : null, quieto: misma, careta: tieneCareta(f) ? f.cambio === "careta" : undefined });
  }
  function ficha(mueve = false) {
    const cv = cols[col]!, c = categoria(F.id), real = nombreReal(F.id), desc = fichaDe(F.id)?.descripcion, varios = cv.trajes.length > 1; ambiente(P); pintaTrajes(); pintaCarta();
    ponTexto($("ficha"), `${img(urlArte(logoDe(F.t)), "lg")}<h1>${esc(P.nombre)}</h1>${cols.length > 1 || varios ? `<h2>${esc(cols.length > 1 && cv.nombre !== P.nombre ? cv.nombre : "")}${varios ? `<small>${esc(trajes()[traje()]!.nombre)}</small>` : ""}</h2>` : ""}<p class="tipo">${img(c.icono)}${esc([c.nombre, real].filter(Boolean).join(" · "))}</p>${desc ? `<p class="desc">${esc(desc)}</p>` : ""}${d.libre(F.id) ? "" : `<p class="falta-t">Por conseguir.${d.comprar ? "" : " Puedes verla, pero no elegirla."}</p>`}`);
    if (mueve) lleva($("ficha"), dir); ruta(); pie();
  }

  // ---------- Personalizar ----------
  type Opcion = { j: number } | { gesto: string } | { poder: string };
  function opciones(): { o: Opcion; n: string }[] {
    const p = d.planoDe(F), t = trajes();
    return [...(t.length > 1 ? t.map((e, j) => ({ o: { j }, n: e.nombre })) : []), ...MOVIMIENTOS.filter(([k]) => p?.clips[k]).map(([gesto, n]) => ({ o: { gesto }, n })), ...(p?.poderes ?? []).slice(0, 4).map(x => ({ o: { poder: x.id }, n: x.nombre }))];
  }
  const cuantosTrajes = () => (trajes().length > 1 ? trajes().length : 0);
  function taller() {
    const l = opciones(), n = cuantosTrajes(), a = traje(), cv = cols[col]!; foco = Math.max(0, Math.min(foco, l.length - 1)); const f = (i: number) => (i === foco ? "foco" : "");
    ponTexto($("taller"), `<h1>${esc(cols.length > 1 && cv.nombre !== P.nombre ? P.nombre + " · " + cv.nombre : P.nombre)}</h1>${n ? `<h3>Traje</h3><div class="trj">${l.slice(0, n).map((x, i) => `<button data-o="${i}" aria-pressed="${i === a}" class="${f(i)}">${img(bustoDe(trajes()[i]!.f))}<span>${esc(x.n)}</span></button>`).join("")}</div>` : ""}${l.length > n ? `<h3>Movimientos</h3><div class="mv">${l.slice(n).map((x, j) => `<button data-o="${n + j}" class="${f(n + j)}">${esc(x.n)}</button>`).join("")}</div>` : ""}`);
    $("taller").querySelector<HTMLElement>(".mv .foco")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function usar() {
    const x = opciones()[foco]?.o; if (!x) return;
    if ("j" in x) { if (x.j !== traje()) ponTraje(x.j, Math.sign(x.j - traje())); return; }
    if ("gesto" in x) { sonar("poder"); V.gesto(x.gesto); } else V.poder(x.poder);
    taller();
  }
  function mueveFoco(x: number, y: number) {
    const l = opciones(), n = cuantosTrajes(), i = foco; let j = i;
    if (i < n) { j = x ? i + x : i + 2 * y; if (y > 0 && j >= n) j = i % 2 === 0 && i + 1 < n && Math.floor(i / 2) < Math.floor((n - 1) / 2) ? n - 1 : n; if (x && (j < 0 || j >= n)) j = i; }
    else j = x ? Math.max(n, Math.min(l.length - 1, i + x)) : y < 0 && n ? n - 1 : i;
    if (j >= 0 && j < l.length && j !== i) { foco = j; sonar("tic"); taller(); }
  }
  function abreTaller() { if (nadie) return; if (niv === 3 && cara === "carta") ponCara("3d", true); if (niv === 2) verForma(P, true); if (niv !== 3) return; sonar("encaje"); foco = 0; nivel(4); taller(); }

  // ---------- Elegir ----------
  function elegir() {
    if (ganando) return; const f = F;
    if (!d.libre(f.id)) { if (d.comprar) d.comprar(f.id, f.t.nombre); else { sonar("error"); avisa("Esta versión es por conseguir."); } return; }
    L.corta(); sonar("exito"); d.anota(f.id); if (cara === "carta") ponCara("3d", true); cerca = false; V.frente(); V.gesto("victoria"); nivel(3); ganando = true; B.classList.add("ganaste"); confeti();
    const x = $("listo"); x.hidden = false; const s = f.p.formas.length > 1 || trajes().length > 1 ? trajes()[traje()]!.nombre : "";
    ponTexto(x, `<p>Juegas con</p><h1>${esc(f.p.nombre)}</h1>${s ? `<h2>${esc(s)}</h2>` : ""}${f.cambio === "careta" ? "<p>Entra con la careta puesta; la subes con Transformar.</p>" : ""}<button><b class="bt a"></b>Listo</button>`);
    const b = x.querySelector("button")!; b.onclick = cierra; b.focus({ preventScroll: true });
  }
  function cierra() { if (!ganando) return; ganando = false; soltarTodo(); d.elegir(F); }
  function confeti() {
    if (quieto()) return; const c = ["#ffd23f", colorSaga(P.saga), "#fff", "#4fc3ff"];
    for (let i = 0; i < 44; i++) {
      const e = document.createElement("i"), a = Math.random() * 6.28, r = 180 + Math.random() * 420, x = Math.cos(a) * r, y = Math.sin(a) * r * .6; e.style.cssText = `left:50%;top:46%;background:${c[i % 4]}`; $("chispas").append(e);
      e.animate([{ transform: "scale(.4)", opacity: 1 }, { transform: `translate(${x}px,${y - 120}px) rotate(${Math.random() * 700}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${x * 1.1}px,${y + 260}px) rotate(900deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.15,.8,.4,1)" }).onfinish = () => e.remove();
    }
  }
  function favorito() {
    if (niv < 2 || nadie) return; const p = P, ya = esFavorito(p), resto = d.favoritos().filter(id => dePersona(id) !== p);
    d.guardaFavoritos(ya ? resto : [elegida(p).id, ...resto]); sonar(ya ? "paso" : "logro"); rapidos(); ruta(); avisa(ya ? `${p.nombre} salió de favoritos` : `${p.nombre} ya es favorito`);
  }
  function atras() {
    if (ganando) return cierra(); sonar("paso"); L.corta();
    if (niv === 4) { nivel(3); ficha(); return; }
    if (niv === 3) { nivel(2); const i = Math.max(0, lista.indexOf(P)); cG.fija(i); cG.alCambiar?.(i, true); return; }
    if (buscando) return cierraBusca();
    if (niv === 2) { nivel(1); rapidos(); const i = SAGAS.indexOf(P.saga); saga = P.saga; if (cS.i !== i) cS.salta(i); cS.alCambiar?.(cS.i, true); return; }
    d.salir();
  }
  /** El personaje de al lado, sin salir de Versiones ni de Personalizar. */
  function vecino(h: number) { if (lista.length < 2) return; const i = mod(lista.indexOf(P) + h, lista.length), n = niv; sonar("carta"); L.corta(); P = lista[i]!; cG.fija(i); dir = h; verForma(P, true, h); if (n === 4) { nivel(4); taller(); } }

  // ---------- Acciones por pantalla ----------
  function acciones(): Partial<Record<Tecla, Accion>> {
    if (ganando) return { a: ["Listo", cierra], o: ["", cierra] };
    if (niv === 1) return { a: ["Entrar", () => (enRapidos ? botonesRapidos()[rap]?.click() : entraSaga())], o: ["Salir", atras], y: ["Buscar", abreBusca], x: ["Al azar", azar], l1: ["", () => ultimoUsado()], r1: ["", () => verFavoritos()], l2: ["", () => rapido("mios")] };
    const una = nombre === FAVORITOS || nombre === SEGUIR;
    if (niv === 2) return { a: ["Ver", () => { if (!nadie) cG.alTocar?.(); }], o: ["Sagas", atras], x: buscando ? ["Filtros", () => d.filtros(filtro, saga, P)] : ["Personalizar", abreTaller], y: ["Buscar", abreBusca], l1: ["", () => otroGrupo(-1)], r1: [buscando ? "Letra" : grupos.length > 1 ? "Grupo" : "", () => otroGrupo(1)],
      l2: ["", () => otraSaga(-1)], r2: [buscando || una ? "" : "Saga", () => otraSaga(1)], v: ["Favorito", favorito] };
    const base: Partial<Record<Tecla, Accion>> = { o: [niv === 4 ? "Listo" : "Personajes", atras], l1: ["", () => vecino(-1)], r1: [lista.length > 1 ? "Personaje" : "", () => vecino(1)], l2: ["", () => { cF.paso(-1); }], r2: [cols.length > 1 ? "Variante" : "", () => { cF.paso(1); }], v: ["Favorito", favorito] }, t = trajes();
    if (niv === 3 && cara === "carta") base.y = [vuelta ? "Ver el frente" : "Voltear", voltea]; else if (t.length > 1) base.y = [t[mod(traje() + 1, t.length)]!.nombre, () => otroTraje(1)];
    const pone: Accion = [d.libre(F.id) ? "Elegir" : d.comprar ? "Comprar" : "Por conseguir", elegir];
    return niv === 3 ? { ...base, a: pone, x: ["Personalizar", abreTaller] } : { ...base, a: ["Usar", usar], x: pone };
  }
  function pie() {
    const A = acciones(), pareja = (i: Tecla, k: Tecla) => { const t = A[k]?.[0]; return t ? `<span class="par"><button data-a="${i}" aria-label="${t} anterior"><b class="bt ${i}"></b></button><button data-a="${k}" aria-label="${t} siguiente"><b class="bt ${k}"></b></button><em>${t}</em></span>` : ""; };
    const uno = (k: Tecla) => { const t = A[k]?.[0]; return t ? `<button class="acc ${k}" data-a="${k}"><b class="bt ${k}"></b>${esc(t)}</button>` : ""; }, pista = (c: string, t: string, mas = "") => `<span class="par gira${mas}"><b class="bt ${c}"></b><em>${t}</em></span>`;
    ponTexto($("botones"), `<span class="izq">${pareja("l1", "r1")}${pareja("l2", "r2")}${niv === 2 && !buscando && grupos.length > 1 ? pista("rs", "Subir o bajar", " pisos") : ""}${niv > 2 && cara === "3d" ? pista("rs", "Girar") : ""}${niv === 3 ? pista("cr", cara === "3d" ? "Carta" : "Figura", " pisos") : ""}</span><span class="der">${uno("y")}${uno("x")}${uno("a")}</span>`);
  }
  function haz(k: Tecla) { const f = acciones()[k]; if (f) { f[1](); if (!ganando) pie(); } }
  function mueve(x: number, y: number) {
    if (ganando) return;
    if (niv === 1) {
      if (y < 0 && !enRapidos) { enRapidos = true; rap = 0; sonar("tic"); return marcaRapido(); }
      if (y > 0 && enRapidos) { enRapidos = false; sonar("tic"); return marcaRapido(); }
      if (!x) return; if (enRapidos) { rap = Math.max(0, Math.min(botonesRapidos().length - 1, rap + x)); sonar("tic"); return marcaRapido(); }
      cS.paso(x); return;
    }
    if (niv === 2) { if (x) cG.paso(x); else otroGrupo(y); return; }
    if (niv === 3) { if (x) cF.paso(x); else otraCara(y); return; }
    mueveFoco(x, y);
  }

  // ---------- Entradas ----------
  function ponModo(m: Modo) { if (modo !== m) { modo = m; B.dataset.modo = m; } }
  /** Otra ventana encima (Don ALVur, filtros, compra): ahí mandan los controles de siempre. */
  const ajeno = () => { const v = dialogo(); return juegoAbierto() || !!v && !v.contains(B) && !B.contains(v); };
  // Dejar apretado: espera 320 ms, luego repite y acelera.
  const rep = new Map<Boton, number>(); let sosten = 0;
  function aprieta(k: Boton) {
    const f = PISO[k] ? () => (niv === 2 ? otroGrupo(PISO[k]!) : otraCara(PISO[k]!)) : esFlecha(k) ? () => mueve(...DIR[k]) : k === "acerca" ? acerca : () => haz(k as Tecla);
    const piso = (niv === 2 || niv === 3) && !!(PISO[k] || esFlecha(k) && DIR[k][1] || /^[lr][12]$/.test(k)), n0 = niv, cambia = !!PISO[k] || esFlecha(k) || /^[lr][12]$/.test(k);
    f();
    // A apretado en Personajes: entra y, si no lo sueltas, lo elige.
    if (k === "a" && n0 === 2 && niv === 3) { clearTimeout(sosten); sosten = luego(() => { if (niv === 3 && !ganando) elegir(); }, 900); }
    if (niv !== n0 || !cambia || niv === 3 && (PISO[k] || esFlecha(k) && DIR[k][1])) return;
    let n = 0; const sigue = () => { if (ajeno()) return suelta(k); repite = true; f(); repite = false; n++; rep.set(k, window.setTimeout(sigue, piso ? 300 : n > 7 ? 62 : n > 2 ? 95 : 130)); };
    clearTimeout(rep.get(k)); rep.set(k, window.setTimeout(sigue, piso ? 420 : 320));
  }
  function suelta(k: Boton) { if (k === "a") clearTimeout(sosten); clearTimeout(rep.get(k)); rep.delete(k); }
  const soltarTodo = () => { clearTimeout(sosten); [...rep.keys()].forEach(suelta); };
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || ajeno()) return;
    const en = e.target === texto, k = TECLAS[e.key.toLowerCase()], ya = () => { e.preventDefault(); e.stopPropagation(); }; ponModo("teclado");
    if (en) {
      if (e.key === "Enter") { ya(); texto.blur(); if (!nadie) cG.alTocar?.(); return; }
      if (e.key !== "Escape" && e.key !== "ArrowLeft" && e.key !== "ArrowRight") { e.stopPropagation(); return; }
    } else if (e.key === "/") { ya(); if (niv < 3) abreBusca(); return; }
    if (!en && (e.key === "," || e.key === ".")) { ya(); if (niv > 2) V.gira(e.key === "," ? -.12 : .12); return; }
    if (!k) return;
    const t = e.target as Element;
    if (k === "a" && t.matches?.("button:focus-visible") && B.contains(t) && !t.closest(".n-listo")) { e.stopPropagation(); return; } // el botón enfocado lo resuelve el navegador
    ya(); if (!e.repeat) aprieta(k);
  }, { capture: true, signal });
  addEventListener("keyup", e => { const k = TECLAS[e.key.toLowerCase()]; if (k) suelta(k); }, { capture: true, signal });
  addEventListener("blur", soltarTodo, { signal });
  B.addEventListener("pointerdown", e => ponModo(e.pointerType === "touch" ? "dedo" : "raton"), { capture: true, signal });
  // Control: la palanca izquierda y la cruceta mueven; la derecha gira la figura y, de arriba abajo, cambia de piso.
  let previos = new Set<Boton>();
  const suelta3 = tomarMando({
    control: g => {
      if (ajeno()) { previos.forEach(suelta); previos = new Set(); return false; }
      const n = new Set<Boton>(), x = g.axes[0] ?? 0, y = g.axes[1] ?? 0, rx = g.axes[2] ?? 0, ry = g.axes[3] ?? 0, hay = (s: Set<Boton>) => [...s].some(esFlecha);
      for (const [i, b] of EN_CONTROL) if (g.buttons[i]?.pressed) { const k = DE_MANDO[traducir(b)]; if (k) n.add(k); }
      if (g.buttons[11]?.pressed) n.add("acerca");
      if (Math.max(Math.abs(x), Math.abs(y)) > (hay(previos) ? .35 : .55) && !hay(n)) n.add(Math.abs(x) >= Math.abs(y) ? (x > 0 ? "der" : "izq") : y > 0 ? "aba" : "arr");
      if ((niv === 2 || niv === 3) && Math.abs(ry) > (previos.has("sube") || previos.has("baja") ? .35 : .55) && Math.abs(ry) > Math.abs(rx)) n.add(ry > 0 ? "baja" : "sube");
      if (n.size) ponModo("mando");
      const viejos = previos; previos = n; for (const k of n) if (!viejos.has(k)) aprieta(k); for (const k of viejos) if (!n.has(k)) suelta(k);
      if (Math.abs(rx) > .15 && niv > 2 && !n.has("sube") && !n.has("baja")) { ponModo("mando"); V.giraFijo(rx * .15); }
      return true;
    },
    boton: b => {
      if (ajeno()) return false; ponModo("mando"); if (b === "vizq" || b === "vder") { V.giraFijo(b === "vder" ? .5 : -.5); return true; }
      const k = DE_MANDO[b]; if (k) { aprieta(k); suelta(k); } return true;
    },
  });

  // ---------- Toques ----------
  const al = (c: string, f: (b: HTMLElement) => void) => $(c).addEventListener("click", e => { const b = (e.target as Element).closest<HTMLElement>("button"); if (b) f(b); }, { signal });
  al("ruta", b => { const n = Number(b.dataset.n); if (n && n < niv) while (niv > n && !(buscando && niv === 2)) atras(); });
  al("rapidos", b => rapido(b.dataset.r ?? "")); al("grupos", b => { if (b.dataset.l) aLetra(b.dataset.l); else aGrupo(Number(b.dataset.i)); });
  al("estilos", b => { const j = Number(b.dataset.j); if (j !== traje()) ponTraje(j, Math.sign(j - traje())); });
  al("vista", b => { const v = b.dataset.v; if (v === "3d" || v === "carta") ponCara(v); else if (v === "cerca") acerca(); else if (v === "album") d.album?.(F.id); });
  al("taller", b => { foco = Number(b.dataset.o); usar(); }); al("botones", b => { if (b.dataset.a) haz(b.dataset.a as Tecla); });
  $("fav").addEventListener("click", favorito, { signal }); $("atras").addEventListener("click", atras, { signal });
  cG.alSubir = h => otroGrupo(h);
  // Con el dedo: dejar apretada la carta del centro la elige.
  $("cGente").addEventListener("pointerdown", e => {
    if (!(e.target as Element).closest(".centro") || nadie) return; const x = e.clientX, y = e.clientY; clearTimeout(sosten);
    const fuera = new AbortController(), para = () => { clearTimeout(sosten); fuera.abort(); };
    sosten = luego(() => { fuera.abort(); if (niv === 2 && !ganando) { verForma(P, true); elegir(); } }, 700);
    addEventListener("pointerup", para, { signal: fuera.signal }); addEventListener("pointercancel", para, { signal: fuera.signal }); addEventListener("pointermove", m => { if (Math.hypot(m.clientX - x, m.clientY - y) > 8) para(); }, { signal: fuera.signal });
  }, { signal });
  let ru = 0; $("grupos").addEventListener("wheel", e => { if (buscando) return; e.preventDefault(); if (performance.now() < ru || Math.abs(e.deltaY) < 8) return; ru = performance.now() + 260; otroGrupo(Math.sign(e.deltaY)); }, { passive: false, signal });
  addEventListener("resize", () => nivel(niv), { signal });
  const estilo = () => { B.dataset.estilo = estiloBotones(); }; estilo(); const sueltaEstilo = alCambiarEstilo(estilo);

  // ---------- Empezar ----------
  B.dataset.modo = modo; rapidos(); cS.pon(SAGAS.length, pintaSaga, Math.max(0, SAGAS.indexOf(saga)), 1); nivel(1);
  luego(() => { baja(lugarDe(primera.p)); V.precarga(planos([...recientes().slice(0, 3).map(x => FORMA.get(x)), ...favoritas().slice(0, 3).map(elegida)].slice(0, 6))); }, 900);
  return {
    refresca: () => { rapidos(); if (niv === 2 && !nadie) cG.refresca(); if (niv > 2) { cF.refresca(); ficha(); } else pie(); },
    filtra: (f, quien) => { if (!buscando) return; texto.value = f.texto; filtra(f, quien); if (quien && !nadie) { sonar("encaje"); verForma(P, true); } },
    quita: () => { soltarTodo(); suelta3(); sueltaEstilo(); corte.abort(); L.quita(); relojes.forEach(clearTimeout); limpiaCarta?.(); },
  };
}
