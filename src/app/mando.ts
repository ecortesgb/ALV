// Manejar los menús con control, teclado o dedo (estilo aprobado por Elías, 23 dic 2026). Un botón de la pantalla dice qué
// tecla lo aprieta con data-b: ✕ confirmar, ○ regresar, △ y □ acciones, L1/R1 cambiar de sección.
//   Regla de Elías (27 dic 2026): cada botón de la pantalla tiene su botón físico y las flechas no pasean por ellos. Las flechas
//   eligen lo que no tiene botón (cartas, juegos, opciones); si no hay nada que elegir y se ve tu personaje, lo animan.
//   Teclado: Enter o espacio ✕ · Esc ○ · T △ · C □ · Q/E L1/R1 · 1/3 L2/R2 · flechas para elegir (solo donde hay data-mando).
//   Control: cruceta o palanca para elegir y sus botones, con los cambios de cada quien (mandoAjustes.ts).
//   L2/R2 pasan de pestaña del menú y L1/R1 de sección dentro de ella; donde no hay secciones, L1/R1 también pasan de
//   pestaña: el celular no tiene gatillos (Elías, 27 dic 2026).
//   Donde la pantalla dice qué hace una flecha (data-ir), la aprieta directo en vez de mover el foco.
//   Un botón con data-sostener se confirma dejándolo apretado (pantallas/azotea/sostener.ts).
//   SELECT (`sel`) abre los movimientos (o lo que la pantalla le ponga) y START (`start`) aprieta el botón principal de la pantalla.
import { aviso } from "../pantallas/comun";
import { pedirAnimar, pedirGiro } from "./giro";
import { enOrden } from "./controlFisico";
import { juegoAbierto } from "./marco";
import { ajustesMando, type BotonFisico } from "./mandoAjustes";

/** `v*`: la palanca derecha. De lado gira al personaje que se vea; de arriba abajo corre la lista sin mover lo elegido. */
export type BotonMando = "x" | "o" | "c" | "t" | "l1" | "r1" | "l2" | "r2" | "arr" | "aba" | "izq" | "der" | "varr" | "vaba" | "vizq" | "vder" | "sel" | "start"
  /** El celular lo repite mientras no sueltan el botón de aceptar. */ | "sigue";
type Flecha = "arr" | "aba" | "izq" | "der";
const FLECHAS: ReadonlySet<BotonMando> = new Set(["arr", "aba", "izq", "der"]);
const TECLA: Record<string, BotonMando> = { enter: "x", " ": "x", escape: "o", t: "t", c: "c", q: "l1", e: "r1", 1: "l2", 3: "r2", arrowup: "arr", arrowdown: "aba", arrowleft: "izq", arrowright: "der" };
/** Botones del control en orden estándar (PlayStation, Xbox o genérico). */
const DEL_CONTROL: Record<number, BotonMando> = { 0: "x", 1: "o", 2: "c", 3: "t", 4: "l1", 5: "r1", 6: "l2", 7: "r2", 8: "sel", 9: "start", 12: "arr", 13: "aba", 14: "izq", 15: "der" };

export const botonDeTecla = (tecla: string): BotonMando | null => TECLA[tecla.toLowerCase()] ?? null;

/** Respuestas que no se deshacen (data-firme): Esc no las aprieta, porque quien toca Esc quiere salir, no contestar. */
export const teclaVale = (tecla: string, firme: boolean) => !(firme && botonDeTecla(tecla) === "o");

/** Lo apretado ahora en el control: botones y palanca izquierda. */
export function apretados(g: { buttons: readonly { pressed: boolean }[]; axes: readonly number[] }): Set<BotonMando> {
  const s = new Set<BotonMando>();
  for (const [i, b] of Object.entries(DEL_CONTROL)) if (g.buttons[+i]?.pressed) s.add(b);
  const x = g.axes[0] ?? 0, y = g.axes[1] ?? 0;
  if (Math.max(Math.abs(x), Math.abs(y)) > .6) s.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? "der" : "izq") : y > 0 ? "aba" : "arr");
  const vx = g.axes[2] ?? 0, vy = g.axes[3] ?? 0;
  if (Math.max(Math.abs(vx), Math.abs(vy)) > .6) s.add(Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "vder" : "vizq") : vy > 0 ? "vaba" : "varr");
  return s;
}

export interface Caja { left: number; top: number; width: number; height: number }
/** A cuál botón moverse desde `de` con una flecha: el más cercano hacia ese lado, castigando lo que se desvía. -1 si no hay. */
export function vecino(de: Caja, otros: readonly Caja[], hacia: BotonMando): number {
  const cx = de.left + de.width / 2, cy = de.top + de.height / 2, horizontal = hacia === "izq" || hacia === "der", signo = hacia === "der" || hacia === "aba" ? 1 : -1;
  let mejor = -1, menos = Infinity;
  otros.forEach((r, i) => {
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, avance = (horizontal ? dx : dy) * signo;
    if (avance < 4) return;
    // Lo que se separa de lado se mide entre orillas: dos botones encimados a lo ancho no se castigan.
    const lado = horizontal ? Math.max(0, r.top - (de.top + de.height), de.top - (r.top + r.height)) : Math.max(0, r.left - (de.left + de.width), de.left - (r.left + r.width));
    // Uno de otra fila solo gana si en la mía ya no hay nada de ese lado.
    const costo = avance + (lado > 0 ? 600 : 0) + lado * 3 + Math.abs(horizontal ? dy : dx) * .2;
    if (costo < menos) { menos = costo; mejor = i; }
  });
  return mejor;
}

// ---------- Pantalla ----------
const TOCABLES = "button, a[href], input, select, textarea, [role=button], [tabindex='0']";
// La rueda de gestos abierta cuenta como ventana: Esc la cierra sin sacarte de la pantalla.
const DIALOGO = "[role=dialog], [role=alertdialog], [aria-modal=true], .rg[role=menu]:not(.rg-fija)";
/** Lo que recibe un menú con sus propias teclas cuando se maneja con el control. */
const COMO_TECLA: Partial<Record<BotonMando, string>> = { x: "Enter", arr: "ArrowUp", aba: "ArrowDown", izq: "ArrowLeft", der: "ArrowRight" };
const seVe = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(e).visibility !== "hidden" && !e.closest("[inert]"); };
export const dialogo = () => [...document.querySelectorAll(DIALOGO)].filter(seVe).pop() ?? null;
const conBoton = (raiz: ParentNode, b: BotonMando) => [...raiz.querySelectorAll<HTMLElement>(`[data-b="${b}"]`)].find(e => !(e as HTMLButtonElement).disabled && seVe(e));
/** Lo que se elige con flechas: ni lo que ya tiene su botón físico ni las filas que se cambian con los de arriba (data-tira). */
const esOpcion = (raiz: ParentNode, e: HTMLElement) => !(e.dataset.b && conBoton(raiz, e.dataset.b as BotonMando) === e) && !("gestos" in e.dataset) && !e.closest("[data-tira]");
/** Las pestañas del menú: en una ventana angosta no caben en la cabecera, pero el gatillo sigue sirviendo. */
const pestana = (raiz: ParentNode, b: BotonMando) => {
  const cual = b === "l1" || b === "l2" ? "l2" : b === "r1" || b === "r2" ? "r2" : null;
  if (cual && document.querySelectorAll(".sm-limpia").length) return undefined; // la colección va sin menú: el gatillo no se sale de ella
  return cual ? [...raiz.querySelectorAll<HTMLElement>(`[data-b="${cual}"]`)].filter(e => !e.closest("[inert]")).pop() : undefined;
};
const escribe = (e: Element | null) => !!e?.closest?.("input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select, [contenteditable=true]");

function apretarBoton(e: HTMLElement) {
  e.classList.add("toca"); setTimeout(() => e.classList.remove("toca"), 140);
  e.click();
}
/** Ya no hay botones a la vista hacia ese lado: corre la lista donde está el elegido, para poder seguir. */
function bajar(desde: HTMLElement, hacia: BotonMando): boolean {
  const alto = hacia === "arr" || hacia === "aba", signo = hacia === "aba" || hacia === "der" ? 1 : -1;
  for (let e: HTMLElement | null = desde.parentElement; e; e = e!.parentElement) {
    const queda = alto ? (signo > 0 ? e.scrollHeight - e.clientHeight - e.scrollTop : e.scrollTop) : signo > 0 ? e.scrollWidth - e.clientWidth - e.scrollLeft : e.scrollLeft;
    if (queda < 4 || !/auto|scroll/.test(getComputedStyle(e)[alto ? "overflowY" : "overflowX"])) continue;
    e.scrollBy({ [alto ? "top" : "left"]: signo * (alto ? e.clientHeight : e.clientWidth) * .5, behavior: "smooth" });
    return true;
  }
  return false;
}
/** Palanca derecha: corre la lista más grande que esté a la vista hacia ese lado. */
function correrLista(raiz: ParentNode, hacia: BotonMando): boolean {
  const dentro = [...raiz.querySelectorAll<HTMLElement>("button, a[href], [role=listitem], p")].filter(seVe).map(e => e.getBoundingClientRect().width * e.getBoundingClientRect().height > 0 ? e : null);
  for (const e of dentro) if (e && bajar(e, hacia)) return true;
  return false;
}
/** Una barra (volumen, tiempo) se mueve con las flechas de lado, como con el teclado. */
function correrBarra(e: HTMLInputElement, hacia: BotonMando) {
  const antes = e.value; if (hacia === "der") e.stepUp(); else e.stepDown();
  const nuevo = e.value; e.value = antes;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(e, nuevo); // React solo se entera por el valor nativo
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
}
/** Hacia dónde va la palanca derecha: varr, vaba, vizq, vder. */
const esPalanca = (b: BotonMando) => /^v(arr|aba|izq|der)$/.test(b);
/** El botón que la pantalla puso en esa flecha o en la palanca derecha, si hay. */
const enFlecha = (raiz: ParentNode, b: BotonMando) => FLECHAS.has(b) || esPalanca(b) ? [...raiz.querySelectorAll<HTMLElement>(`[data-ir~="${b}"]`)].find(seVe) : undefined;
/** Aprieta el de esa flecha y deja listo el ✕ de la pantalla: así el siguiente ✕ siempre es el que se anuncia. */
function irDirecto(raiz: ParentNode, b: BotonMando): boolean {
  const e = enFlecha(raiz, b); if (!e) return false;
  if (!(e as HTMLButtonElement).disabled) apretarBoton(e); // en la orilla no hace nada, pero tampoco se va a otro botón
  if (!esPalanca(b)) conBoton(raiz, "x")?.focus({ preventScroll: true }); // la palanca derecha cambia el selector sin mover lo elegido
  return true;
}
// ---------- Dejar apretado ----------
/** El botón data-sostener oye lo mismo con el dedo, el control o el teclado: apretar y soltar. */
const comoDedo = (e: HTMLElement, tipo: "pointerdown" | "pointerup") => e.dispatchEvent(new PointerEvent(tipo, { bubbles: true, pointerId: -1, isPrimary: true }));
let sostenido: HTMLElement | null = null, vence = 0;
function soltarSostenido() { clearTimeout(vence); const e = sostenido; sostenido = null; if (e) comoDedo(e, "pointerup"); }
function sostener(e: HTMLElement) { soltarSostenido(); sostenido = e; comoDedo(e, "pointerdown"); }
/** El celular no avisa cuando suelta (podría perderse): si deja de repetir, se suelta solo. */
const caducar = () => { clearTimeout(vence); vence = +setTimeout(soltarSostenido, 600); };
/** A cuál ✕ le toca: el enfocado, salvo que la pantalla se maneje con flechas directas. */
const sostenible = (raiz: ParentNode, /** Con teclado, Enter es del botón enfocado. */ teclado = false): HTMLElement | null => {
  const foco = document.activeElement, x = [...raiz.querySelectorAll<HTMLElement>('[data-b="x"][data-sostener]:not(:disabled)')].find(seVe);
  if (foco instanceof HTMLElement && foco.matches("[data-sostener]:not(:disabled)") && raiz.contains(foco)) return foco;
  return x && (!foco || foco === document.body || !foco.matches(TOCABLES) || !teclado && foco instanceof HTMLElement && !esOpcion(raiz, foco) || !!raiz.querySelector("[data-ir]")) ? x : null;
};
function mover(raiz: ParentNode, hacia: BotonMando): boolean {
  const propio = conBoton(raiz, "x");
  const lista = [...raiz.querySelectorAll<HTMLElement>(TOCABLES)].filter(e => !(e as HTMLButtonElement).disabled && e.tabIndex >= 0 && seVe(e) && (e === propio || esOpcion(raiz, e)));
  if (!lista.some(e => e !== propio)) return false; // nada que elegir. El ✕ de la pantalla se queda para poder salirse de las opciones
  const yo = document.activeElement as HTMLElement | null;
  const desde = yo && lista.includes(yo) ? yo : null;
  // En una lista por hojas (data-hojas) la orilla pasa de hoja; solo en la primera o la última se sale de ella.
  const hojas = desde?.closest<HTMLElement>("[data-hojas]"), orilla = hojas && [...raiz.querySelectorAll<HTMLElement>(`[data-orilla="${hacia}"]`)].find(e => !(e as HTMLButtonElement).disabled);
  if (orilla && vecino(desde!.getBoundingClientRect(), lista.filter(e => hojas.contains(e)).map(e => e.getBoundingClientRect()), hacia) < 0) { orilla.click(); return true; }
  const i = desde ? vecino(desde.getBoundingClientRect(), lista.map(e => e.getBoundingClientRect()), hacia) : -1;
  // Primer toque: lo que la pantalla marca con data-primero, lo que ya está elegido en el menú o su primera opción (nunca «Atrás»).
  const menu = lista.filter(e => e.closest("[data-mando]") && e !== propio);
  if (desde && i < 0 && bajar(desde, hacia)) return true;
  const a = desde ? lista[i] : lista.find(e => "primero" in e.dataset) ?? menu.find(e => e.matches(".on, [aria-checked=true], [aria-pressed=true]")) ?? menu[0] ?? lista.find(e => e !== propio);
  // Una fila donde solo vale una (data-una): al llegar va a la que está puesta y al recorrerla la va eligiendo; el ✕ queda para seguir.
  const fila = a?.closest<HTMLElement>(UNA_SOLA), puesta = fila && desde && !fila.contains(desde) ? lista.find(e => fila.contains(e) && elegida(e)) : undefined;
  (puesta ?? a)?.focus({ focusVisible: true } as FocusOptions);
  if (a && !puesta && fila?.contains(desde) && a.matches("[aria-checked=false], [aria-pressed=false], input[type=radio]:not(:checked)")) apretarBoton(a);
  return !!a;
}

/** Deja marcada la opción de un menú para que el primer ✕ ya la apriete. Con un ✕ propio en la pantalla no hace falta. */
export function marcarInicial(): void {
  const foco = document.activeElement; if (foco && foco !== document.body) return;
  const raiz: ParentNode = dialogo() ?? document;
  if (!conBoton(raiz, "x") && [...raiz.querySelectorAll("[data-mando]")].some(seVe)) mover(raiz, "aba");
}
/** Solo donde la pantalla lo pide: en un voto o donde tocar ya avanza, la flecha no debe elegir sola. */
const UNA_SOLA = "[data-una]";
const elegida = (e: HTMLElement) => !!e.closest(UNA_SOLA) && e.matches("[aria-checked=true], [aria-pressed=true], input[type=radio]:checked");
/** ¿El ✕ es del enfocado? No, si la pantalla tiene su ✕ y lo enfocado es otro botón o la opción que ya está elegida. */
const leTocaX = (raiz: ParentNode, e: HTMLElement) => { const x = conBoton(raiz, "x"); return !x || x === e || esOpcion(raiz, e) && !elegida(e); };
/** Cuánto gira cada toque de la palanca derecha (radianes). */
const GIRO = .5;
/** Lo que cada quien puso en ese botón para los menús; las palancas y las flechas no se cambian. */
export const traducir = (b: BotonMando): BotonMando => (ajustesMando().menus[b as BotonFisico] as BotonMando | undefined) ?? b;
/** Una pantalla que maneja sola el control (el selector de personajes, que repite al dejar apretado). Devuelven false para que siga lo de siempre. */
export interface DuenoMando { /** Lo que tiene el control ahora, ya en orden. */ control: (g: { buttons: readonly { pressed: boolean }[]; axes: readonly number[] }) => boolean; /** Un botón del celular. */ boton: (b: BotonMando) => boolean }
let dueno: DuenoMando | null = null;
export const tomarMando = (d: DuenoMando) => { dueno = d; return () => { if (dueno === d) dueno = null; }; };
/** Aprieta un botón del control en la pantalla de ahora. Devuelve si hizo algo. */
export function pulsar(b: BotonMando, /** Solo dentro de esta parte (quien no es anfitrión, en su turno). */ dentro?: ParentNode, /** Quién lo apretó: la palanca derecha gira primero a su personaje. */ de: string | null = null): boolean {
  if (!dentro && dueno?.boton(b)) return true;
  if (b === "sigue") { if (sostenido) caducar(); return !!sostenido; }
  const caja = dialogo(), raiz: ParentNode = dentro ?? caja ?? document;
  if (esPalanca(b) && !(dentro && caja) && irDirecto(raiz, b)) return true;
  if ((b === "vizq" || b === "vder") && pedirGiro(de, b === "vder" ? GIRO : -GIRO, !dentro)) return true;
  if (dentro && caja) return false;
  const enfocado = document.activeElement, tecla = COMO_TECLA[b];
  if (!dentro && tecla && enfocado?.closest(".rg[role=menu]")) { enfocado.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, bubbles: true, cancelable: true })); return true; }
  if ((b === "izq" || b === "der") && enfocado instanceof HTMLInputElement && enfocado.type === "range" && raiz.contains(enfocado)) { correrBarra(enfocado, b); return true; }
  // En un carrusel (`data-giro`) la palanca de lado pasa de vitrina, igual que L1 y R1; antes solo movía el foco (25 dic 2026).
  if (b === "izq" || b === "der") {
    const giro = [...raiz.querySelectorAll<HTMLElement>("[data-giro]")].find(seVe), lado = giro && conBoton(giro, b === "izq" ? "l1" : "r1");
    if (giro && lado && (!enfocado || enfocado === document.body || giro.contains(enfocado))) { apretarBoton(lado); return true; }
  }
  if (irDirecto(raiz, b)) return true;
  if (b === "x") { const e = sostenible(raiz); if (e) { sostener(e); caducar(); return true; } }
  if (b === "start") { const e = conBoton(raiz, "start") ?? [...raiz.querySelectorAll<HTMLElement>(".mn-b.ya")].find(e => !(e as HTMLButtonElement).disabled && seVe(e)); if (e?.matches("[data-sostener]")) return false; if (e) apretarBoton(e); return !!e; }
  if (b === "sel" && !conBoton(raiz, "sel")) { if (caja?.matches(".rg")) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true; } const e = [...raiz.querySelectorAll<HTMLElement>("[data-gestos]")].find(seVe); if (e) apretarBoton(e); return !!e; }
  if (esPalanca(b)) {
    const hacia = b.slice(1) as BotonMando;
    if (correrLista(raiz, hacia)) return true;
    // Sin lista que correr, de lado pasa de sección o de vitrina, como L1 y R1.
    const e = hacia === "izq" ? conBoton(raiz, "l1") : hacia === "der" ? conBoton(raiz, "r1") : null;
    if (e) apretarBoton(e); return !!e;
  }
  if (FLECHAS.has(b)) return mover(raiz, b) || !dentro && !caja && pedirAnimar(b as Flecha) || correrLista(raiz, b);
  if (b === "x" && enfocado instanceof HTMLElement && enfocado !== document.body && enfocado.tabIndex >= 0 && enfocado.matches(TOCABLES) && raiz.contains(enfocado) && leTocaX(raiz, enfocado)) { apretarBoton(enfocado); return true; }
  const e = conBoton(raiz, b) ?? pestana(raiz, b);
  if (e) { apretarBoton(e); return true; }
  // Las ventanas ya se cierran con Esc: el ○ del control hace lo mismo.
  if (b === "o" && caja) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true; }
  // Nada elegido todavía: el primer ✕ elige, el siguiente ya aprieta.
  return b === "x" && mover(raiz, "aba");
}

let puesto = false;
/** Escucha teclado y control una sola vez para toda la app. */
export function instalarMando() {
  if (puesto || typeof window === "undefined") return;
  puesto = true;
  addEventListener("keydown", e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || !e.isTrusted) return;
    const b = botonDeTecla(e.key), foco = document.activeElement;
    if (!b || escribe(foco)) return;
    const ventana = dialogo();
    const mantiene = b === "x" ? sostenible(ventana ?? document, true) : null;
    if (mantiene) { e.preventDefault(); if (!e.repeat) sostener(mantiene); return; }
    if (irConTecla(e, ventana ?? document, b)) return;
    if (ventana) { // en una ventana abierta mandan sus propias teclas; aquí solo su botón de regresar
      const salir = b === "o" && !e.repeat && conBoton(ventana, "o");
      if (salir) { e.preventDefault(); apretarBoton(salir); }
      return;
    }
    if (FLECHAS.has(b)) { if (conBotonDeMenu() && (mover(document, b) || pedirAnimar(b as Flecha))) e.preventDefault(); return; }
    if (e.repeat) return;
    // Enter y espacio sobre un botón ya enfocado los resuelve el navegador.
    if (b === "x" && foco instanceof HTMLElement && foco !== document.body && foco.matches(TOCABLES)) return;
    const el = conBoton(document, b) ?? pestana(document, b);
    if (el && teclaVale(e.key, "firme" in el.dataset)) { e.preventDefault(); apretarBoton(el); }
  });
  addEventListener("keyup", e => { if (sostenido && botonDeTecla(e.key) === "x") { e.preventDefault(); soltarSostenido(); } });
  addEventListener("blur", soltarSostenido);
  let antes = new Set<BotonMando>(), reloj = 0, sosten = 0, teniaX = false;
  /** Los comodines a la mano: SELECT sostenido los abre, como en el celular; un toque, los movimientos al soltar. */
  const comodines = () => dialogo() ? undefined : [...document.querySelectorAll<HTMLElement>(".cm-flotante-btn")].find(seVe);
  const leer = () => {
    const g = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (!g) return;
    const orden = enOrden(g), ahora = apretados(orden);
    if (!document.hidden && !juegoAbierto() && dueno?.control(orden)) { antes = ahora; return; }
    const conX = [...ahora].some(b => traducir(b) === "x");
    // Con un minijuego encima, el control es del juego: aquí atrás no se aprieta nada.
    if (!document.hidden && !juegoAbierto()) for (const b of ahora) {
      if (!antes.has(b)) { if (traducir(b) === "sel" && comodines()) sosten = performance.now(); else pulsar(traducir(b)); }
      else if (traducir(b) === "x") pulsar("sigue");
      else if (b === "vizq" || b === "vder") pedirGiro(null, b === "vder" ? .09 : -.09); // sostenida, sigue girando
    }
    if (teniaX && !conX) soltarSostenido();
    teniaX = conX;
    if (sosten) {
      if (![...ahora].some(b => traducir(b) === "sel")) { sosten = 0; pulsar("sel"); }
      else if (performance.now() - sosten > 420) { sosten = 0; const c = comodines(); if (c) apretarBoton(c); }
    }
    antes = ahora;
  };
  addEventListener("gamepadconnected", () => { aviso("Control conectado"); if (!reloj) reloj = window.setInterval(leer, 33); });
  addEventListener("gamepaddisconnected", () => { aviso("Control desconectado"); if (![...(navigator.getGamepads?.() ?? [])].some(Boolean)) { clearInterval(reloj); reloj = 0; antes = new Set(); } });
}
function irConTecla(e: KeyboardEvent, raiz: ParentNode, b: BotonMando) { if (!FLECHAS.has(b) || document.activeElement?.closest("[role=menu]") || !irDirecto(raiz, b)) return false; e.preventDefault(); return true; }
const conBotonDeMenu = () => [...document.querySelectorAll("[data-mando]")].some(seVe);
