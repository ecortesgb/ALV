// Lo que pasa en la mesa: en qué mazo se está, qué abanico está abierto, qué carta se trae en la mano o se mira de cerca, y con qué se
// mueve (ratón, dedo, teclado y control). Va fuera de React porque todo se anima a la vez; Mesa.tsx pone los botones y los textos.
import { dialogo, tomarMando, traducir, vecino, type BotonMando, type Caja } from "../../app/mando";
import { juegoAbierto } from "../../app/marco";
import { sonar } from "../../app/sonido";
import type { CartaAlbum } from "../coleccionDatos";
import { COPIA, Escena, Pila, sinCopia, type Ficha, type Puesto } from "./escena";
import { creaLibro, type EnchufesLibro, type EstadoLibro, type Libro } from "./libroNucleo";
import { acomodaMazos, ALTO, camino, dejar, enAbanico, FAVORITAS, guardaDe, LADO, sacar, type Agrupa, type Area, type Guarda, type Mazo, type Monton } from "./mesaDatos";

export type Tecla = "a" | "b" | "x" | "y" | "l1" | "r1" | "l2" | "r2" | "v" | "arr" | "aba";
type Flecha = "izq" | "der" | "arr" | "aba";
export interface Accion { tecla: Tecla; texto: string; hace: () => void }
/** Lo que la pantalla necesita saber para pintar sus letreros. */
export interface Estado { ruta: string[]; mazo: Mazo | null; nivel: "mazos" | "abanico" | "carta" | "libro"; /** El libro abierto sobre la mesa. */ libro?: EstadoLibro; carta: CartaAlbum | null; lugar: [number, number] | null; mano: CartaAlbum | null; sueltas: number; acciones: Accion[]; modo: "mando" | "teclado" | "raton" | "dedo"; vuelta: boolean; /** La carta que se mira tiene su figura al lado. */ figura: boolean }
export interface Recuerdo { agrupa: Agrupa; ruta: string[]; abanico: string | null; carta: string | null }
export interface Enchufes {
  mazos: () => readonly Mazo[]; agrupa: () => Agrupa; cambiaAgrupa: (d: number) => void; montones: Monton[]; guarda: (l: readonly Monton[]) => void; recuerda: (r: Recuerdo) => void; inicio: Recuerdo | null;
  alEstado: (e: Estado) => void; salir: () => void; libro: EnchufesLibro; ficha: (c: CartaAlbum) => void; buscar: () => void; guardaDe: (clave: string) => Guarda | null; esFavorita: (clave: string) => boolean; cuida: (clave: string, que: "guardadas" | "favoritas") => void; tieneFigura: (c: CartaAlbum) => boolean; tapete: (lugar: string, color: string) => void;
}
export interface NucleoMesa { refresca: (deNuevo?: boolean) => void; haz: (t: Tecla) => void; subeA: (n: number) => void; ordena: () => void; ver: (clave: string) => void; /** La figura de la carta que se mira no se pudo armar. */ figuraFalla: () => void; quita: () => void }

const TECLAS: Readonly<Record<string, Tecla | Flecha>> = { arrowleft: "izq", arrowright: "der", arrowup: "arr", arrowdown: "aba", enter: "a", " ": "a", escape: "b", backspace: "b", x: "x", c: "x", y: "y", t: "y", q: "l1", e: "r1", a: "l2", d: "r2", 1: "l2", 3: "r2", v: "v" };
const EN_CONTROL: readonly (readonly [number, BotonMando])[] = [[0, "x"], [1, "o"], [2, "c"], [3, "t"], [4, "l1"], [5, "r1"], [6, "l2"], [7, "r2"], [8, "sel"], [9, "start"], [12, "arr"], [13, "aba"], [14, "izq"], [15, "der"]];
const DE_MANDO: Readonly<Partial<Record<BotonMando, Tecla | Flecha>>> = { x: "a", start: "a", o: "b", c: "x", t: "y", l1: "l1", r1: "r1", l2: "l2", r2: "r2", sel: "v", arr: "arr", aba: "aba", izq: "izq", der: "der", vizq: "izq", vder: "der" };
const DIR: Readonly<Record<Flecha, BotonMando>> = { izq: "izq", der: "der", arr: "arr", aba: "aba" };
const esFlecha = (k: string): k is Flecha => k in DIR;
const mod = (i: number, n: number) => ((i % n) + n) % n, entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const azar = (t: string) => { let h = 7; for (const l of t) h = (h * 31 + l.charCodeAt(0)) % 9973; return h / 9973 - .5; };

/** Algo que se puede elegir en la mesa. */
interface Blanco { id: string; x: number; y: number; s: number; tipo: "mazo" | "orilla" | "monton" | "libro"; mazo?: Mazo; monton?: Monton; cartas: ReadonlySet<string>; /** Las fichas que se ven encima. */ arriba?: string[] }
interface Abanico { de: string; titulo: Mazo | null; cartas: CartaAlbum[]; pos: number; meta: number }

export function creaNucleo(E: Escena, toca: HTMLElement, letreros: HTMLElement, d: Enchufes): NucleoMesa {
  const corte = new AbortController(), { signal } = corte, relojes = new Set<number>(), luego = (f: () => void, ms: number) => { const t = window.setTimeout(() => { relojes.delete(t); f(); }, ms); relojes.add(t); return t; };
  let ruta: Mazo[] = [], abanico: Abanico | null = null, viendo: { f: Ficha; lista: CartaAlbum[]; i: number; giro: number; inclina: number; figura: boolean; de: string | null } | null = null, mano: { f: Ficha; x: number; y: number; de: string | null; pad: boolean } | null = null;
  let montones = d.montones, aqui = new Set<string>(), blancos: Blanco[] = [], foco: string | null = null, modo: Estado["modo"] = matchMedia("(pointer: coarse)").matches ? "dedo" : "raton", corrido = 0, correMax = 0, primera = true, area: Area = { x0: -1, x1: 1, y0: -1, y1: 1 }, escalaMazo = 1, escalaAbanico = 2;
  const todas = () => new Map(d.mazos().flatMap(m => m.cartas).map(c => [c.clave, c] as const));
  let porClave = todas();
  const nivel = () => ruta.at(-1)?.hijos ?? d.mazos(), sueltas = () => new Set(montones.flatMap(m => m.cartas)), chico = () => E.ancho < 760;
  const quedan = (l: readonly CartaAlbum[], fuera = sueltas()) => l.filter(c => !fuera.has(c.clave) && mano?.f.c.clave !== c.clave);

  /** La carta de una clave, también si es la copia. */
  const ficha = (k: string): CartaAlbum | undefined => { const c = porClave.get(sinCopia(k)); return c && k.endsWith(COPIA) ? { ...c, clave: k } : c; };
  /** Lo que sobresale una carta en su acrílico. */
  const gordo = (clave: string, s: number) => d.guardaDe(clave) === "acrilico" ? .05 * s : 0;
  /** A qué altura van las dos cartas de arriba de un mazo. */
  const alturas = (l: readonly CartaAlbum[], s: number): [number, number] => { const a = Math.min(.34, Math.max(0, l.length - 2) * .0135) * s + .01; return [a + .025 + (l[1] ? gordo(l[1].clave, s) : 0), a]; };
  /** La carta sale del lugar donde se tocó, aunque la de verdad esté en el otro mazo. */
  const intercambia = (c: CartaAlbum, b: Blanco | undefined) => { const k = c.clave + COPIA, o = E.fichas.get(k), f = E.fichas.get(c.clave); if (!b?.arriba?.includes(k) || !o || !f) return; [f.p, o.p] = [o.p, f.p]; [f.v, o.v] = [o.v, f.v]; E.pide(); };
  // ---------- Acomodo ----------
  /** Lo que se ve de la mesa entre dos alturas de la pantalla, sin salirse por abajo, donde es más angosta. */
  function franja(arriba: number, abajo: number, lado: number): Area {
    const a = E.enMesa(lado, abajo), b = E.enMesa(E.ancho - lado, abajo), c = E.enMesa(E.ancho / 2, arriba), i = E.enMesa(lado, arriba);
    return { x0: Math.max(a.x, i.x), x1: -Math.max(a.x, i.x) || b.x, y0: a.y, y1: c.y };
  }
  /** Cada montón se queda donde se soltó si ahí hay lugar; si no, va a la franja de abajo, sin encimarse con los demás. */
  function sitiosMontones(o: Area): Map<string, Puesto> {
    const r = new Map<string, Puesto>(), s = (o.y1 - o.y0) / ALTO * .92, abajo: { id: string; x: number }[] = [];
    for (const m of montones) {
      const p = E.enMesa(m.x * E.ancho, m.y * E.alto), k = escalaMazo * .92, libre = aqui.has(m.id) && !abanico && p.y - .7 * k > o.y1 && p.y + .7 * k < area.y1 + .1 && p.x - k / 2 > area.x0 && p.x + k / 2 < area.x1 && !blancos.some(b => Math.abs(b.x - p.x) < (b.s + k) * .5 && Math.abs(b.y - .18 * b.s - p.y) < (b.s * 1.8 + k * 1.4) * .5);
      if (libre) r.set(m.id, { ...p, z: .03, rz: azar(m.id) * .16, s: k }); else abajo.push({ id: m.id, x: entre(o.x0 + (o.x1 - o.x0) * m.x, o.x0 + s / 2, o.x1 - s / 2) });
    }
    abajo.sort((a, b) => a.x - b.x); const paso = Math.min(s * 1.2, (o.x1 - o.x0 - s) / Math.max(1, abajo.length - 1));
    abajo.forEach((a, i) => { if (i) a.x = Math.max(a.x, abajo[i - 1]!.x + paso); }); for (let i = abajo.length - 1, tope = o.x1 - s / 2; i >= 0; i--, tope -= paso) abajo[i]!.x = Math.min(abajo[i]!.x, tope);
    for (const a of abajo) r.set(a.id, { x: a.x, y: (o.y0 + o.y1) / 2, z: .03, rz: azar(a.id) * .1, s });
    return r;
  }
  function acomoda(reparte = false) {
    if (libro) { libro.acomoda(); return; }
    const cab = chico() ? 104 : 84, pie = chico() ? 74 : 78, lado = chico() ? 10 : 26, hayOrilla = ruta.length > 0 || !!abanico, tira = hayOrilla ? (chico() ? 62 : 84) : 0, hayAbajo = montones.length > 0, bajo = hayAbajo ? (chico() ? 84 : 104) : 0;
    const antes = blancos, quiere = new Map<string, { q: Puesto; espera: number }>(), fuera = sueltas(); blancos = []; const pilas = new Set<string>();
    const deDonde = (k: string): Puesto | null => { const clave = sinCopia(k); const b = antes.find(x => x.cartas.has(clave) && x.tipo !== "orilla") ?? antes.find(x => x.cartas.has(clave)); return b ? { x: b.x, y: b.y, z: .12, s: b.s } : null; };
    const pila = (id: string, x: number, y: number, s: number, cuantas: number, rz: number, espera: number, nace: Puesto | null) => {
      let p = E.pilas.get(id); if (!p) { p = new Pila(nace ?? { x, y: E.campoAlto * .8, z: 3, s }); p.semilla = Math.abs(azar(id)) * 999; E.pilas.set(id, p); }
      p.n = Math.max(0, cuantas); p.alto = Math.min(.34, cuantas * .0135); p.va({ x, y, z: 0, rz, s }, espera); pilas.add(id);
    };
    /** Una carta puede ir en dos lugares (su saga y Favoritas): la última que la pide se queda con la de verdad; la otra es una copia. */
    const pon = (clave: string, v: { q: Puesto; espera: number }) => {
      const ya = quiere.get(clave); if (ya) { quiere.set(clave + COPIA, ya); for (const b of blancos) if (b.arriba) b.arriba = b.arriba.map(k => k === clave ? clave + COPIA : k); }
      quiere.set(clave, v);
    };
    /** Un mazo con sus dos cartas de arriba. */
    const mazo = (m: Mazo, tipo: "mazo" | "orilla", x: number, y: number, s: number, espera: number) => {
      const l = quedan(m.cartas, fuera), id = (tipo === "orilla" ? "o:" : "m:") + m.clave, rz = azar(m.clave) * .05, ven = l.slice(0, tipo === "orilla" ? 1 : 2), z = alturas(l, s);
      if (l.length > 2) pila(id, x, y, s, l.length - 2, rz, espera, l[0] ? deDonde(l[0].clave) : null);
      ven.forEach((c, k) => pon(c.clave, { q: { x: x + k * azar(c.clave) * .07 * s, y: y - k * .012, z: z[k]!, rz: rz + k * azar(c.clave) * .13, s }, espera }));
      blancos.push({ id, x, y, s, tipo, mazo: m, cartas: new Set(m.cartas.map(c => c.clave)), arriba: ven.map(c => c.clave) });
    };
    if (hayAbajo) orillaBaja = franja(E.alto - pie - bajo + 8, E.alto - pie, lado);
    if (hayOrilla) {
      const todos = abanico && !abanico.de.startsWith("n:") ? nivel() : ruta.length ? ruta.at(-2)?.hijos ?? d.mazos() : nivel(), activo = abanico?.de ?? "m:" + ruta.at(-1)?.clave, a = franja(cab, cab + tira, lado), caben = Math.max(5, Math.floor(E.ancho / (chico() ? 52 : 74)) - 1), en = Math.max(0, todos.findIndex(m => "m:" + m.clave === activo)), de = entre(en - Math.floor(caben / 2), 0, Math.max(0, todos.length - caben)), l = todos.slice(de, de + caben), s = (a.y1 - a.y0) / ALTO * .94, paso = Math.min(s * 1.16, (a.x1 - a.x0 - s) / Math.max(1, l.length - 1));
      l.forEach((m, k) => { if ("m:" + m.clave !== activo) mazo(m, "orilla", (a.x0 + a.x1) / 2 + (k - (l.length - 1) / 2) * paso, (a.y0 + a.y1) / 2, s, reparte ? k * .008 : 0); });
    }
    area = franja(cab + tira + (hayOrilla ? 36 : 0), E.alto - pie - bajo - (abanico ? 30 : 0), lado);
    if (abanico) {
      const libre = quedan(abanico.cartas, fuera), n = libre.length, W = area.x1 - area.x0, H = area.y1 - area.y0 - .5, s = escalaAbanico = Math.min(chico() ? 2.3 : 2.9, H / 1.78, W / 1.65), cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2 - .06; // la del centro va más cerca de quien mira y se ve más arriba
      abanico.meta = entre(abanico.meta, 0, Math.max(0, n - 1)); abanico.pos = entre(abanico.pos, -.4, Math.max(0, n - 1) + .4);
      libre.forEach((c, i) => { const e = i - abanico!.pos; if (Math.abs(e) > LADO + .5) return; const q = enAbanico(e, n, W, s); pon(c.clave, { q: { x: cx + q.x, y: cy + q.y, z: q.z, rz: q.giro, ry: q.vuelta, rx: E.tilt * .5, s: q.escala }, espera: reparte ? Math.min(.3, Math.abs(e) * .03) : 0 }); });
      correMax = 0;
    } else {
      const l = nivel(), conLibro = !ruta.length && d.agrupa() === "sagas", n = l.length + (conLibro ? 1 : 0), r = acomodaMazos(n, area, chico() ? .74 : .8, chico() ? 1.5 : 1.55, (chico() ? 44 : 50) / E.alto * E.campoAlto); correMax = r.corre; corrido = entre(corrido, -correMax, 0); escalaMazo = r.escala;
      // El álbum abre la fila: es lo primero que se ve junto a los mazos.
      r.lugares.forEach((p, k) => { const i = conLibro ? k - 1 : k; if (i < 0) { E.libro.va({ x: p.x + corrido, y: p.y, z: 0, rz: -.05, s: r.escala }, primera ? .1 : 0); blancos.push({ id: "libro", x: p.x + corrido, y: p.y, s: r.escala * 1.1, tipo: "libro", cartas: new Set() }); } else mazo(l[i]!, "mazo", p.x + corrido, p.y, r.escala, reparte ? (primera ? .15 : 0) + i * .035 : 0); });
      E.hayLibro = conLibro;
    }
    if (abanico || ruta.length || d.agrupa() !== "sagas") { E.hayLibro = false; E.libro.va({ x: -E.campoAncho, y: 0, z: .5, s: 1 }); }
    const sitios = sitiosMontones(orillaBaja);
    for (const m of montones) {
      const q = sitios.get(m.id)!; blancos.push({ id: "n:" + m.id, x: q.x, y: q.y, s: q.s, tipo: "monton", monton: m, cartas: new Set() });
      if (abanico?.de === "n:" + m.id) continue;
      const v = m.cartas.slice(-5); let z = .02; v.forEach((c, k) => { pon(c, { q: { ...q, x: q.x + (k - (v.length - 1) / 2) * .13 * q.s, z, rz: q.rz! + (k - (v.length - 1) / 2) * .07 }, espera: 0 }); z += .026 + gordo(c, q.s); });
      if (m.cartas.length > 5) pila("n:" + m.id, q.x, q.y, q.s, m.cartas.length - 5, q.rz!, 0, null);
    }
    // Las que se quedan, las que llegan (desde el mazo donde estaban) y las que se van (al mazo que las guarda).
    for (const [k, { q, espera }] of quiere) { const c = ficha(k); if (!c || mano?.f.c.clave === k || viendo?.f.c.clave === k) continue; const habia = E.fichas.has(k), f = E.ficha(c, deDonde(k) ?? (primera ? { x: q.x, y: E.campoAlto * .8, z: 4, rz: azar(k) * 2, s: q.s } : { x: q.x > 0 ? area.x1 + 2 : area.x0 - 2, y: q.y, z: .3, s: q.s })); f.duro = abanico ? 190 : 130; f.va(q, habia && !reparte ? 0 : espera); }
    for (const [k, f] of E.fichas) if (!quiere.has(k) && mano?.f !== f && viendo?.f !== f) { const b = blancos.find(x => x.cartas.has(sinCopia(k))); f.sale = true; f.va(b ? { x: b.x, y: b.y, z: .01, rz: 0, s: b.s } : { x: f.p[0]! > 0 ? area.x1 + 2.4 : area.x0 - 2.4, y: f.p[1]!, z: .05, s: f.p[6]! }); }
    for (const k of [...E.pilas.keys()]) if (!pilas.has(k)) E.pilas.delete(k);
    if (foco && !blancos.some(b => b.id === foco)) foco = null;
    alza(); rotula(); E.pide();
  }
  let orillaBaja: Area = { x0: -1, x1: 1, y0: -1, y1: 0 };
  /** El mazo elegido se levanta un poco. */
  function alza() { for (const b of blancos) { const arriba = b.id === foco && !abanico && !viendo && !mano && b.tipo === "mazo", p = E.pilas.get(b.id), z = b.tipo === "mazo" ? alturas(quedan(b.mazo!.cartas), b.s) : []; if (p) p.d[2] = arriba ? .22 : 0; if (z.length) b.arriba?.forEach((c, k) => { const f = E.fichas.get(c); if (f && f !== viendo?.f && f !== mano?.f) f.d[2] = z[k]! + (arriba ? .22 : 0); }); } E.pide(); }

  // ---------- Letreros ----------
  const rotulos = new Map<string, HTMLButtonElement>();
  function rotula() {
    const van = new Set<string>();
    if (!viendo) for (const b of blancos) {
      if (b.tipo === "mazo" && abanico) continue; van.add(b.id); let e = rotulos.get(b.id);
      if (!e) { e = document.createElement("button"); e.type = "button"; e.addEventListener("click", () => abre(b.id)); e.addEventListener("focus", () => { if (e!.matches(":focus-visible")) enfoca(b.id, true); }); rotulos.set(b.id, e); letreros.append(e); }
      e.className = "cmz-rotulo " + b.tipo; e.replaceChildren(); const pon = (t: string, c: string, x = "") => { const q = document.createElement(t); q.className = c; q.textContent = x; e!.append(q); return q; };
      if (b.mazo) {
        const m = b.mazo, tengo = m.cartas.length, n = m.total ?? tengo; e.style.setProperty("--c", m.color); e.dataset.completo = tengo === n ? "" : undefined; if (tengo !== n) delete e.dataset.completo; e.setAttribute("aria-label", m.clave === FAVORITAS ? `Favoritas, ${tengo} ${tengo === 1 ? "carta" : "cartas"}` : `${m.nombre}, ${tengo} de ${n} cartas`);
        if (b.tipo === "mazo") { if (m.logo && !m.logo.endsWith("/lego.webp")) { const i = pon("img", "logo") as HTMLImageElement; i.src = m.logo; i.alt = ""; i.draggable = false; } else pon("b", "nombre", m.nombre); const q = pon("span", "cuenta"); const i = document.createElement("i"), u = document.createElement("u"); u.style.width = Math.round(tengo / n * 100) + "%"; i.append(u); if (m.clave === FAVORITAS) q.append(`★ ${tengo}`); else q.append(i, `${tengo}/${n}`); } else pon("b", "nombre", m.nombre);
      } else if (b.tipo === "libro") { e.setAttribute("aria-label", "Abrir el álbum"); pon("b", "nombre", "Álbum"); }
      else { const n = b.monton!.cartas.length; e.setAttribute("aria-label", `Cartas sueltas: ${n}`); if (n > 1) pon("b", "nombre", String(n)); }
    }
    for (const [k, e] of rotulos) if (!van.has(k)) { e.remove(); rotulos.delete(k); }
    sigue();
  }
  function sigue() {
    for (const b of blancos) {
      const e = rotulos.get(b.id); if (!e) continue; const p = E.pilas.get(b.id), f = E.fichas.get(b.arriba?.[0] ?? ""), o = b.tipo === "libro" ? E.libro : f && !f.sale ? f : p, x = o?.p[0] ?? b.x, y = o?.p[1] ?? b.y, s = b.s;
      const a = E.enPantalla(x, y - .7 * s, 0), i = E.enPantalla(x - s / 2, y, 0), j = E.enPantalla(x + s / 2, y, 0), w = Math.round((j.x - i.x) * (b.tipo === "mazo" ? 1.24 : 1));
      e.style.width = w + "px"; e.style.transform = `translate(${(a.x - w / 2).toFixed(1)}px,${a.y.toFixed(1)}px)`; e.toggleAttribute("data-foco", b.id === foco && modo !== "dedo");
    }
  }
  /** El libro baja de su lugar en la mesa; lo demás se quita de en medio. */
  let libro: Libro | null = null;
  function abreLibro() {
    const b = E.libro, desde = { x: b.p[0]!, y: b.p[1]!, z: .2, s: b.p[6]! };
    blancos = []; foco = null; for (const e of rotulos.values()) e.remove(); rotulos.clear(); E.pilas.clear(); E.hayLibro = false;
    libro = creaLibro(E, letreros, d.libro, {
      viendo: () => viendo?.f.c.clave ?? null, mira: (c, l) => mira(c, l), cambio: () => avisa(), modo: () => modo, franja,
      sueltas, recoge: k => { if (montones.some(m => m.cartas.includes(k))) { montones = sacar(montones, k); d.guarda(montones); } },
      cerrado: () => { libro = null; cambia(false); E.libro.p = [...E.libro.d]; },
    }, desde);
  }
  E.alMover = () => { sigue(); libro?.sigue(); }; E.alMedir = () => { acomoda(); sitio(); };

  // ---------- Estado para la pantalla ----------
  function avisa() {
    if (libro && !viendo) { const l = libro.estado(); d.alEstado({ ruta: l.ruta, mazo: null, nivel: "libro", libro: l.libro, carta: null, lugar: null, mano: null, sueltas: montones.length, acciones: l.acciones, modo, vuelta: false, figura: false }); return; }
    const libre = abanico ? quedan(abanico.cartas) : [], i = abanico ? entre(Math.round(abanico.meta), 0, Math.max(0, libre.length - 1)) : 0, carta = viendo?.f.c ?? libre[i] ?? null, b = blancos.find(x => x.id === foco);
    const acciones: Accion[] = [], pon = (tecla: Tecla, texto: string) => acciones.push({ tecla, texto, hace: () => haz(tecla) });
    if (mano) { pon("a", "Soltar"); pon("b", "Regresarla"); }
    else if (viendo) {
      const k = viendo.f.c, g = guardaDe(k.edicion); pon("y", "Voltear"); pon("arr", d.esFavorita(k.clave) ? "Quitar de favoritas" : "Favorita"); if (!d.esFavorita(k.clave)) pon("aba", d.guardaDe(k.clave) ? g === "acrilico" ? "Sacar del acrílico" : "Sacar de la funda" : g === "acrilico" ? "Poner en acrílico" : "Poner funda");
      if (conFigura(k)) pon("v", viendo.figura ? "Quitar 3D" : "Ver en 3D"); if (k.tipo === "personaje") pon("x", "Ver su ficha"); pon("b", "Regresarla");
    }
    else if (abanico) { pon("a", "Ver de cerca"); pon("b", "Juntar"); }
    else { if (b || modo === "mando" || modo === "teclado") pon("a", b?.tipo === "libro" ? "Abrir álbum" : "Abrir mazo"); if (b?.mazo?.hijos.length) pon("y", "Hojear"); if (!ruta.length) pon("x", "Acomodar"); pon("v", "Buscar"); }
    d.alEstado({ ruta: libro ? libro.estado().ruta : ruta.map(m => m.nombre), libro: libro ? libro.estado().libro : undefined, mazo: abanico ? abanico.titulo : ruta.at(-1) ?? null, nivel: viendo ? "carta" : abanico ? "abanico" : "mazos", carta, lugar: viendo ? [viendo.i + 1, viendo.lista.length] : abanico && libre.length ? [i + 1, libre.length] : null, mano: mano?.f.c ?? null, sueltas: montones.length, acciones, modo, vuelta: !!viendo && Math.cos(viendo.giro) < 0, figura: !!viendo?.figura });
    d.recuerda({ agrupa: d.agrupa(), ruta: ruta.map(m => m.clave), abanico: abanico?.de ?? null, carta: abanico ? libre[i]?.clave ?? null : null });
  }
  const ponModo = (m: Estado["modo"]) => { if (modo !== m) { modo = m; avisa(); sigue(); } };
  function enfoca(id: string | null, callado = false) { if (foco === id) return; foco = id; if (id && !callado) sonar("roce"); alza(); sigue(); avisa(); }
  function fondo() { const m = abanico?.titulo ?? ruta.at(-1); const x = m ?? { lugar: "otros", color: "#2f63ff" }; d.tapete(x.lugar, x.color); }
  function cambia(reparte = true) { corrido = 0; aqui = new Set(); fondo(); acomoda(reparte); avisa(); primera = false; }

  // ---------- Abrir, cerrar y pasar ----------
  function extiende(de: string, titulo: Mazo | null, cartas: CartaAlbum[], en = 0) { if (!de.startsWith("n:")) montonAbierto = null; abanico = { de, titulo, cartas, pos: en, meta: en }; sonar("barajar"); cambia(); }
  function abre(id: string) {
    const b = blancos.find(x => x.id === id); if (!b || mano || viendo) return;
    if (b.tipo === "libro") { abreLibro(); return; }
    if (b.monton) { const l = b.monton.cartas.flatMap(c => porClave.get(c) ?? []); if (l.length === 1) return mira(l[0]!, l, b); montonAbierto = b.monton.cartas; extiende(b.id, null, l); return; }
    const m = b.mazo!; foco = null;
    if (b.tipo === "orilla" && !(abanico && !abanico.de.startsWith("n:"))) ruta = ruta.slice(0, -1);
    abanico = null;
    if (m.hijos.length) { ruta = [...ruta, m]; sonar("barajar"); cambia(); if (modo === "mando" || modo === "teclado") enfoca(blancos.find(x => x.tipo === "mazo")?.id ?? null, true); return; }
    const l = quedan(m.cartas); if (!l.length) { sonar("error"); cambia(); return; }
    if (l.length === 1 && b.tipo === "mazo") { foco = id; return mira(l[0]!, m.clave === FAVORITAS ? l : nivel().filter(x => x.clave !== FAVORITAS).flatMap(x => quedan(x.cartas)), b); } // una sola no hace abanico: se levanta
    extiende("m:" + m.clave, m, [...m.cartas]);
  }
  let montonAbierto: readonly string[] | null = null;
  function sube() {
    if (viendo) return deja(); if (mano) return suelta(true); if (libro) return libro.atras();
    if (abanico) { const de = abanico.de; abanico = null; montonAbierto = null; sonar("juntar"); foco = de; return cambia(); }
    if (ruta.length) { const m = ruta.at(-1)!; ruta = ruta.slice(0, -1); sonar("juntar"); foco = "m:" + m.clave; return cambia(); }
    d.salir();
  }
  function pasa(n: number) { if (!abanico) return; const l = quedan(abanico.cartas).length, m = entre(Math.round(abanico.meta) + n, 0, l - 1); if (m === abanico.meta) return; abanico.meta = m; E.pide(); avisa(); }
  /** Al mazo de al lado, en el mismo nivel. */
  function alLado(n: number) {
    const l = abanico && !abanico.de.startsWith("n:") ? nivel() : ruta.at(-2)?.hijos ?? d.mazos(), k = abanico ? abanico.de.slice(2) : ruta.at(-1)?.clave, i = l.findIndex(m => m.clave === k); if (i < 0) return; const m = l[mod(i + n, l.length)]!;
    if (!abanico) { ruta = [...ruta.slice(0, -1), ...(m.hijos.length ? [m] : [])]; if (m.hijos.length) { sonar("barajar"); return cambia(); } }
    extiende("m:" + m.clave, m, [...m.cartas]);
  }
  /** A otra saga (o al otro grupo del primer nivel). */
  function otraSaga(n: number) {
    const l = d.mazos(), k = ruta[0]?.clave ?? abanico?.de.slice(2), i = l.findIndex(m => m.clave === k); if (i < 0) { const f = blancos.filter(b => b.tipo === "mazo"); enfoca((n < 0 ? f[0] : f.at(-1))?.id ?? null); return; }
    const m = l[mod(i + n, l.length)]!; abanico = null; foco = null; if (m.hijos.length) { ruta = [m]; sonar("barajar"); cambia(); } else { ruta = []; extiende("m:" + m.clave, m, [...m.cartas]); }
  }

  // ---------- Mirar de cerca ----------
  const LUZ = .8;
  /** De cerca y al centro; con su figura al lado, a la izquierda (o arriba, en el celular). */
  const enfrente = () => viendo?.figura ? E.alto >= E.ancho ? E.deFrente(.32, 0, .2) : E.deFrente(E.alto < 500 ? .48 : .66, -.19, E.alto < 500 ? 0 : .02) : E.deFrente(E.alto < 500 ? .5 : chico() ? .56 : .72, 0, E.alto < 500 ? 0 : chico() ? .05 : .03);
  function sitio() { if (!viendo) return; const q = enfrente(); viendo.f.duro = 110; viendo.f.va({ ...q, rx: q.rx! + viendo.inclina, ry: viendo.giro }); E.pide(); }
  /** Desde el libro la figura sale sola; si la quitas, se queda quitada mientras ves cartas. */
  let sinFigura = false;
  /** Desde el libro, la que no se pudo armar se trata como carta sin figura. */
  const sinArmar = new Set<string>(), conFigura = (c: CartaAlbum) => d.tieneFigura(c) && !(libro && sinArmar.has(c.clave));
  function mira(c: CartaAlbum, l: CartaAlbum[], de?: Blanco) {
    intercambia(c, de);
    const q = E.fichas.get(c.clave), f = E.ficha(c, q ? { x: q.p[0]!, y: q.p[1]!, z: q.p[2]!, s: q.p[6]! } : { x: 0, y: 0, z: .5, s: 1 });
    if (viendo) { const v = viendo.f; E.aleja(v); } viendo = { f, lista: l, i: l.indexOf(c), giro: 0, inclina: 0, figura: !!libro && conFigura(c), de: de?.id ?? null }; sinFigura = false; sonar("tomar"); E.acerca(f); E.oscurece(LUZ); sitio(); rotula(); avisa();
  }
  function deja() { if (!viendo) return; const { f, de } = viendo; viendo = null; E.aleja(f); E.oscurece(0); sonar("cartaPon"); f.d[4] = 0; f.v[4] = 0; f.p[4] = Math.atan2(Math.sin(f.p[4]!), Math.cos(f.p[4]!)); acomoda(); intercambia(f.c, blancos.find(b => b.id === de)); avisa(); }
  function voltea() { if (!viendo) return; viendo.giro = (Math.round(viendo.giro / Math.PI) + 1) * Math.PI; viendo.inclina = 0; sonar("voltear"); sitio(); avisa(); }
  function otraCarta(n: number) { if (!viendo) return; const { lista: l, i, de, figura } = viendo; if (l.length < 2) return; const k = mod(i + n, l.length), c = l[k]!, v = viendo.f; E.aleja(v); if (abanico) { const j = quedan(abanico.cartas).indexOf(c); if (j >= 0) abanico.meta = abanico.pos = j; } viendo = null; v.p[4] = 0; v.d[4] = 0;
    acomoda(); const f = E.fichas.get(c.clave); viendo = { f: f ?? E.ficha(c, { x: n * E.campoAncho / 2, y: 0, z: 1, s: 1 }), lista: l, i: k, giro: 0, inclina: 0, figura: (libro ? !sinFigura : figura) && conFigura(c), de }; viendo.f.sale = false; E.acerca(viendo.f); sonar("cartaPasa", .94 + Math.abs(azar(c.clave)) * .2); sitio(); rotula(); avisa(); }

  /** Favorita, funda o acrílico: la pantalla lo guarda y avisa de vuelta con `refresca`. */
  function cuida(c: CartaAlbum, que: "guardadas" | "favoritas") {
    if (que === "favoritas") sonar(d.esFavorita(c.clave) ? "guardaQuita" : "favorita"); else sonar(d.guardaDe(c.clave) ? "guardaQuita" : guardaDe(c.edicion) === "acrilico" ? "acrilicoCierra" : "fundaPon");
    d.cuida(c.clave, que);
  }

  // ---------- Traer una carta en la mano ----------
  function toma(c: CartaAlbum, x: number, y: number, pad = false) {
    const en = montones.find(m => m.cartas.includes(c.clave)), b = blancoDe(c.clave, x, y); intercambia(c, b); const f = E.ficha(c, { ...E.enMesa(x, y), z: .5, s: escalaMazo });
    mano = { f, x, y, de: en ? "n:" + en.id : abanico?.de ?? b?.id ?? null, pad }; f.sale = false; f.duro = 320; sonar("cartaToma", .95 + Math.random() * .1); mueve(x, y); acomoda(); avisa(); toca.dataset.mano = ""; return true;
  }
  function mueve(x: number, y: number) {
    if (!mano) return; mano.x = entre(x, 0, E.ancho); mano.y = entre(y, 0, E.alto); const q = E.enMesa(mano.x, mano.y, 1.5), s = Math.min(1.35, escalaMazo * 1.06), vx = mano.f.v[0]!, vy = mano.f.v[1]!;
    mano.f.va({ x: q.x, y: q.y, z: 1.5, rx: entre(-vy * .03, -.5, .5) + E.tilt * .4, ry: entre(vx * .035, -.55, .55), rz: entre(-vx * .012, -.2, .2), s }); E.pide();
  }
  function suelta(regresa = false) {
    if (!mano) return; const { f, x, y, de } = mano, c = f.c.clave, q = E.enMesa(x, y), cerca = (b: Blanco, k: number) => Math.hypot(b.x - q.x, (b.y - q.y) * .72) < b.s * k; mano = null; f.duro = 130; delete toca.dataset.mano;
    const sobre = blancos.find(b => b.tipo === "monton" && cerca(b, .7) && b.monton!.cartas.some(k => k !== c)), suyo = blancos.find(b => (b.tipo === "mazo" && !abanico || b.tipo === "orilla") && b.cartas.has(c) && cerca(b, .62)), adentro = !!abanico && !sobre && y < E.alto * .66;
    const favorita = d.esFavorita(c), aFavoritas = !regresa && blancos.some(b => b.mazo?.clave === FAVORITAS && (b.tipo === "orilla" || !abanico) && cerca(b, .62)), fuera = favorita && !regresa && !aFavoritas && de === "m:" + FAVORITAS && !!suyo;
    if (regresa && de?.startsWith("n:")) { /* se queda en su montón */ }
    else if (regresa || suyo || adentro || aFavoritas) { montones = sacar(montones, c); if (!fuera && !(aFavoritas && !favorita)) sonar("encaje"); if (abanico && montonAbierto) abanico = null; }
    else { montones = dejar(montones, c, sobre ? { en: sobre.monton!.id } : { x: x / E.ancho, y: y / E.alto }); const m = montones.find(k => k.cartas.includes(c)); if (m && !sobre && !abanico) aqui.add(m.id); sonar("cartaPon", .95 + Math.random() * .1); }
    d.guarda(montones); acomoda(); avisa(); if (fuera || aFavoritas && !favorita) cuida(f.c, "favoritas"); // dejarla en Favoritas la marca; llevarla de ahí a su saga la quita
  }
  function ordena() { if (!montones.length) return; if (abanico?.de.startsWith("n:")) abanico = null; montones = []; montonAbierto = null; d.guarda(montones); sonar("barajar"); cambia(); }

  // ---------- Botones ----------
  const centro = () => abanico ? quedan(abanico.cartas)[Math.round(abanico.meta)] : undefined;
  function haz(k: Tecla) {
    if (k === "b") return sube();
    if (mano) { if (k === "a") suelta(); return; }
    if (viendo) { const c = viendo.f.c; if (k === "y") voltea(); else if (k === "x" && c.tipo === "personaje") d.ficha(c); else if (k === "a") voltea(); else if (k === "arr") cuida(c, "favoritas"); else if (k === "aba") { if (!d.esFavorita(c.clave)) cuida(c, "guardadas"); /* la favorita no sale de su funda */ } else if (k === "v" && conFigura(c)) { viendo.figura = !viendo.figura; viendo.giro = viendo.inclina = 0; sonar(viendo.figura ? "tomar" : "cartaPon"); sitio(); avisa(); } else if (k === "l1" || k === "l2") otraCarta(-1); else if (k === "r1" || k === "r2") otraCarta(1); return; }
    if (libro) return libro.haz(k);
    if (k === "l2" || k === "r2") return otraSaga(k === "l2" ? -1 : 1);
    if (k === "l1" || k === "r1") { const n = k === "l1" ? -1 : 1; if (abanico || ruta.length) alLado(n); else camina(n < 0 ? "izq" : "der"); return; }
    if (k === "v") { if (!abanico) d.buscar(); return; }
    if (abanico) { const c = centro(); if (k === "a" && c) mira(c, quedan(abanico.cartas)); return; }
    if (k === "x") { if (!ruta.length) { foco = null; d.cambiaAgrupa(1); } return; }
    const b = blancos.find(x => x.id === foco); if (!b) { camina("der"); return; }
    if (k === "a") abre(b.id); else if (k === "y" && b.mazo && quedan(b.mazo.cartas).length) { foco = null; extiende(b.id, b.mazo, [...b.mazo.cartas]); }
  }
  const cajaDe = (b: Blanco): Caja => { const p = E.enPantalla(b.x, b.y), a = E.enPantalla(b.x + b.s / 2, b.y + b.s * .7), w = (a.x - p.x) * 2, h = (p.y - a.y) * 2; return { left: p.x - w / 2, top: p.y - h / 2, width: w, height: h }; };
  function camina(f: Flecha) {
    if (viendo) { if (f === "izq" || f === "der") otraCarta(f === "izq" ? -1 : 1); else haz(f); return; }
    if (libro) return libro.camina(f);
    if (abanico) { if (f === "izq" || f === "der") pasa(f === "izq" ? -1 : 1); else if (f === "arr") alLado(-1); else alLado(1); return; }
    const ya = blancos.find(b => b.id === foco); if (!ya) { enfoca((blancos.find(b => b.tipo === "mazo") ?? blancos[0])?.id ?? null); return; }
    const o = blancos.filter(b => b !== ya), i = vecino(cajaDe(ya), o.map(cajaDe), DIR[f]); if (i < 0) return; enfoca(o[i]!.id);
    const p = cajaDe(o[i]!); if (correMax && (p.left < 10 || p.left + p.width > E.ancho - 10)) { corrido += (p.left < 10 ? 1 : -1) * (area.x1 - area.x0) * .5; acomoda(); }
  }
  const rep = new Map<string, number>(); let sosten = 0, tomada = false;
  function aprieta(k: Tecla | Flecha) {
    if (k === "a" && !viendo && !mano && !libro) { // un toque abre; sostenida, levanta la carta
      tomada = false; clearTimeout(sosten); sosten = luego(() => { const b = blancos.find(x => x.id === foco), c = abanico ? centro() : b?.monton ? porClave.get(b.monton.cartas.at(-1)!) : b?.tipo === "mazo" ? quedan(b.mazo!.cartas)[0] : undefined, f = c && E.fichas.get(c.clave); if (!c || !f) return; tomada = true; const p = E.enPantalla(f.p[0]!, f.p[1]!); toma(c, p.x, p.y, true); }, 330); return;
    }
    if (mano && esFlecha(k)) { mueve(mano.x + (k === "izq" ? -60 : k === "der" ? 60 : 0), mano.y + (k === "arr" ? -60 : k === "aba" ? 60 : 0)); } else if (esFlecha(k)) camina(k); else haz(k);
    if (!esFlecha(k) || viendo && (k === "arr" || k === "aba")) return; let n = 0; const otra = () => { if (ajeno()) return libera(k); if (mano) mueve(mano.x + (k === "izq" ? -26 : k === "der" ? 26 : 0), mano.y + (k === "arr" ? -26 : k === "aba" ? 26 : 0)); else camina(k); rep.set(k, window.setTimeout(otra, mano ? 33 : n++ > 5 ? 75 : 120)); };
    clearTimeout(rep.get(k)); rep.set(k, window.setTimeout(otra, 320));
  }
  function libera(k: string) { clearTimeout(rep.get(k)); rep.delete(k); if (k !== "a") return; clearTimeout(sosten); if (tomada) { tomada = false; suelta(); } else if (sosten) haz("a"); sosten = 0; }
  const libraTodo = () => { clearTimeout(sosten); sosten = 0; [...rep.keys()].forEach(libera); if (mano) suelta(true); };
  /** Otra ventana encima (Don ALVur, compra, buscador): ahí mandan los controles de siempre. */
  const ajeno = () => juegoAbierto() || !!dialogo();
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || ajeno()) return; const t = e.target as HTMLElement; if (t.matches?.("input, textarea, select")) return;
    const k = TECLAS[e.key.toLowerCase()]; if (!k) return; if (k === "a" && t.matches?.("button:focus-visible")) { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation(); ponModo("teclado"); if (e.repeat) return; aprieta(k);
  }, { capture: true, signal });
  addEventListener("keyup", e => { const k = TECLAS[e.key.toLowerCase()]; if (k && (rep.has(k) || k === "a" && (sosten || tomada))) { e.stopPropagation(); libera(k); } }, { capture: true, signal });
  addEventListener("blur", libraTodo, { signal });
  let previos = new Set<Tecla | Flecha>();
  const sueltaMando = tomarMando({
    control: g => {
      if (ajeno()) { previos.forEach(libera); previos = new Set(); return false; }
      const n = new Set<Tecla | Flecha>(), [x = 0, y = 0, rx = 0, ry = 0] = g.axes; for (const [i, b] of EN_CONTROL) if (g.buttons[i]?.pressed) { const k = DE_MANDO[traducir(b)]; if (k) n.add(k); }
      if (mano?.pad && Math.hypot(x, y) > .16) { ponModo("mando"); mueve(mano.x + x * 30, mano.y + y * 30); }
      else if (Math.max(Math.abs(x), Math.abs(y)) > ([...previos].some(esFlecha) ? .35 : .55) && ![...n].some(esFlecha)) n.add(Math.abs(x) >= Math.abs(y) ? (x > 0 ? "der" : "izq") : y > 0 ? "aba" : "arr");
      if (n.size) ponModo("mando");
      const v = previos; previos = n; for (const k of n) if (!v.has(k)) aprieta(k); for (const k of v) if (!n.has(k)) libera(k);
      if (libro && !viendo) { libro.palanca(rx, ry); if (Math.hypot(rx, ry) > .16) ponModo("mando"); }
      else if (Math.hypot(rx, ry) > .16) { ponModo("mando"); if (viendo) { viendo.giro += rx * .13; viendo.inclina = entre(ry * .6, -.7, .7); quieta = 0; sitio(); } else if (abanico) { abanico.meta = entre(abanico.meta + rx * .32, 0, quedan(abanico.cartas).length - 1); quieta = 0; E.pide(); } else if (correMax) { corrido = entre(corrido - rx * .35, -correMax, 0); acomoda(); } }
      else if (!quieta) { quieta = 1; asienta(); }
      return true;
    },
    boton: b => { if (ajeno()) return false; ponModo("mando"); if (viendo && (b === "vizq" || b === "vder")) { viendo.giro += b === "vder" ? .5 : -.5; sitio(); luego(asienta, 500); return true; } const k = DE_MANDO[b]; if (k) { aprieta(k); libera(k); } return true; },
  });
  let quieta = 1;
  function asienta() { if (viendo) { viendo.giro = Math.round(viendo.giro / Math.PI) * Math.PI; viendo.inclina = 0; sitio(); avisa(); } if (abanico) { abanico.meta = Math.round(abanico.meta); E.pide(); avisa(); } }

  // ---------- Dedo y ratón ----------
  let baja: { id: number; x: number; y: number; t: number; que: string | null; pos: number; hace: "nada" | "pasa" | "mano" | "corre" | "gira"; giro: number; ux: number; ut: number; v: number } | null = null, rueda = 0;
  const en = (e: { clientX: number; clientY: number }) => { const r = toca.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  /** El mazo o montón al que pertenece la carta que se tocó. */
  const blancoDe = (que: string | null, x: number, y: number) => { if (!que) return undefined; if (que === "libro") return blancos.find(b => b.tipo === "libro"); const m = montones.find(k => k.cartas.includes(que)); if (m) return blancos.find(b => b.id === "n:" + m.id); const q = E.enMesa(x, y); return blancos.filter(b => b.cartas.has(que)).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; };
  const delAbanico = (que: string | null) => !!abanico && !!que && abanico.cartas.some(c => c.clave === que) && !E.fichas.get(que)?.sale && (abanico.de.startsWith("n:") || !sueltas().has(que));
  toca.addEventListener("pointerdown", e => {
    if (e.button || baja) return; ponModo(e.pointerType === "touch" ? "dedo" : "raton");
    if (libro && !viendo) { (document.activeElement as HTMLElement | null)?.blur?.(); try { toca.setPointerCapture(e.pointerId); } catch { /* simulado */ } libro.baja({ ...en(e), t: e.timeStamp }); return; }
    const { x, y } = en(e), que = E.toca(x, y); (document.activeElement as HTMLElement | null)?.blur?.();
    baja = { id: e.pointerId, x, y, t: e.timeStamp, que, pos: abanico?.pos ?? corrido, hace: viendo ? "gira" : "nada", giro: viendo?.giro ?? 0, ux: x, ut: e.timeStamp, v: 0 }; try { toca.setPointerCapture(e.pointerId); } catch { /* un toque simulado no se puede tomar */ }
    const c = que && que !== "libro" ? porClave.get(que) : undefined; clearTimeout(sosten);
    if (!viendo && c && !(blancoDe(que, x, y)?.tipo === "orilla" && !delAbanico(que))) sosten = luego(() => { if (baja?.hace === "nada" && toma(c, baja.ux, baja.y)) baja.hace = "mano"; }, 260);
  }, { signal });
  toca.addEventListener("pointermove", e => {
    const { x, y } = en(e);
    if (libro && !viendo && !baja) { libro.mueve({ x, y, t: e.timeStamp }); return; }
    if (!baja) { if (e.pointerType === "mouse" && !viendo && !abanico && !mano) { const b = blancoDe(E.toca(x, y), x, y); toca.style.cursor = b ? "pointer" : correMax ? "grab" : ""; if (b?.tipo !== "orilla") enfoca(b?.id ?? null); } else if (e.pointerType === "mouse") toca.style.cursor = viendo ? "grab" : E.toca(x, y) ? "grab" : ""; return; }
    if (e.pointerId !== baja.id) return; const dx = x - baja.x, dy = y - baja.y, dt = Math.max(1, e.timeStamp - baja.ut); baja.v = baja.v * .6 + (x - baja.ux) / dt * .4; baja.ux = x; baja.ut = e.timeStamp;
    if (baja.hace === "nada" && Math.hypot(dx, dy) > 9) {
      clearTimeout(sosten); sosten = 0; const c = baja.que && baja.que !== "libro" ? porClave.get(baja.que) : undefined, b = blancoDe(baja.que, baja.x, baja.y), lado = Math.abs(dx) > Math.abs(dy) * 1.8;
      if (abanico && (lado || !c)) { baja.hace = "pasa"; baja.pos = abanico.pos; }
      else if (c && b?.tipo === "mazo" && lado && !correMax && quedan(b.mazo!.cartas).length > 1) { extiende(b.id, b.mazo!, [...b.mazo!.cartas]); baja.hace = "pasa"; baja.pos = 0; baja.x = x; } // jalar un mazo de lado lo extiende
      else if (c && b?.tipo !== "orilla" && (!lado || b?.tipo === "monton" || !correMax)) baja.hace = toma(c, x, y) ? "mano" : "corre";
      else { baja.hace = "corre"; baja.pos = corrido; }
    }
    if (baja.hace === "gira" && viendo) { if (Math.hypot(dx, dy) > 6) { viendo.giro = baja.giro + dx * .0095; viendo.inclina = entre(-dy * .004, -.6, .6) * -1; viendo.f.duro = 300; viendo.f.va({ ...enfrente(), rx: E.tilt + viendo.inclina, ry: viendo.giro }); E.pide(); } }
    else if (baja.hace === "pasa" && abanico) { const n = quedan(abanico.cartas).length; abanico.pos = abanico.meta = entre(baja.pos - (x - baja.x) / pasoPx(), -.4, n - .6); E.pide(); }
    else if (baja.hace === "mano") mueve(x, y);
    else if (baja.hace === "corre" && correMax) { corrido = entre(baja.pos + (x - baja.x) / E.ancho * E.campoAncho, -correMax - .4, .4); acomoda(); }
  }, { signal });
  const pasoPx = () => Math.max(34, escalaAbanico * .46 / E.campoAncho * E.ancho);
  const arriba = (e: PointerEvent, cancela = false) => {
    if (libro && !baja) { libro.sube(en(e), cancela); return; }
    if (!baja || e.pointerId !== baja.id) return; const b = baja, { x, y } = en(e); baja = null; clearTimeout(sosten); sosten = 0; const quieto = Math.hypot(x - b.x, y - b.y) < 9;
    if (b.hace === "mano") return suelta(cancela);
    if (b.hace === "gira" && viendo) { if (quieto) { if (E.toca(x, y) === viendo.f.c.clave) voltea(); else deja(); return; } const v = viendo.giro + b.v * 1.1; viendo.giro = Math.round(v / Math.PI) * Math.PI; viendo.inclina = 0; if (Math.round(v / Math.PI) !== Math.round(b.giro / Math.PI)) sonar("voltear"); sitio(); avisa(); return; }
    if (b.hace === "pasa" && abanico) { abanico.meta = entre(Math.round(abanico.pos - b.v * 190 / pasoPx()), 0, Math.max(0, quedan(abanico.cartas).length - 1)); E.pide(); avisa(); return; }
    if (b.hace === "corre") { corrido = entre(corrido + b.v * 1.6, -correMax, 0); acomoda(); return; }
    if (b.hace !== "nada" || cancela) return;
    if (delAbanico(b.que)) { const l = quedan(abanico!.cartas), i = l.findIndex(c => c.clave === b.que); if (i === Math.round(abanico!.meta)) mira(l[i]!, l); else if (i >= 0) { abanico!.meta = i; E.pide(); avisa(); } return; }
    const q = blancoDe(b.que, x, y); if (q) abre(q.id); else if (abanico) sube();
  };
  toca.addEventListener("pointerup", e => arriba(e), { signal }); toca.addEventListener("pointercancel", e => arriba(e, true), { signal });
  toca.addEventListener("wheel", e => {
    e.preventDefault(); ponModo("raton"); rueda += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(rueda) < 40) return; const n = Math.sign(rueda); rueda = 0;
    if (libro && !viendo) { libro.haz(n > 0 ? "r1" : "l1"); return; }
    if (viendo) otraCarta(n); else if (abanico) pasa(n); else if (correMax) { corrido = entre(corrido - n * 1.2, -correMax, 0); acomoda(); } else { const p = en(e), b = blancoDe(E.toca(p.x, p.y), p.x, p.y); if (b?.tipo === "mazo" && quedan(b.mazo!.cartas).length > 1) extiende(b.id, b.mazo!, [...b.mazo!.cartas]); }
  }, { passive: false, signal });

  // El abanico corre hacia la carta elegida; cada carta que pasa suena un poco distinto.
  let ultima = 0;
  E.alAndar = t => {
    if (!abanico) return false; const e = abanico.meta - abanico.pos, tiene = baja?.hace === "pasa"; if (Math.abs(e) > .003 && !tiene) abanico.pos += e * (1 - Math.exp(-t * 12)); else if (!tiene) abanico.pos = abanico.meta;
    const n = Math.round(abanico.pos); if (n !== ultima) { ultima = n; sonar("cartaPasa", .9 + (n % 5) * .05); } if (Math.abs(abanico.pos - puesto) > .0005) { puesto = abanico.pos; acomoda(); return true; } return false;
  };
  let puesto = -1;

  // ---------- Entrada ----------
  E.guarda = d.guardaDe; E.favorita = d.esFavorita;
  const r = d.inicio; if (r) { ruta = camino(d.mazos(), r.ruta); const m = r.abanico?.startsWith("m:") ? nivel().find(x => "m:" + x.clave === r.abanico) : undefined; if (m) { const i = Math.max(0, quedan(m.cartas).findIndex(c => c.clave === r.carta)); abanico = { de: "m:" + m.clave, titulo: m, cartas: [...m.cartas], pos: i, meta: i }; } }
  cambia();
  return {
    haz, ordena, subeA: n => { if (viendo) deja(); if (libro) { if (n) libro.nivel(n - 1); else libro.cierra(false); return; } abanico = null; ruta = ruta.slice(0, n); foco = null; sonar("juntar"); cambia(); },
    /** Cambió el inventario o la forma de repartir. */
    refresca: deNuevo => {
      porClave = todas(); if (deNuevo) { ruta = []; abanico = null; foco = null; }
      else { ruta = camino(d.mazos(), ruta.map(m => m.clave)); if (abanico) { const a = abanico, m = nivel().find(x => "m:" + x.clave === a.de); if (m) { a.titulo = m; a.cartas = [...m.cartas]; } else if (montonAbierto) a.cartas = montonAbierto.flatMap(k => porClave.get(k) ?? []); else abanico = null; } }
      const v = viendo?.f.c; for (const f of [...E.fichas.values()]) { const c = ficha(f.c.clave); if (!c) { if (viendo?.f === f) { viendo = null; E.oscurece(0); } E.quita(f); } }
      if (deNuevo) cambia(); else { fondo(); acomoda(); avisa(); } E.cuidado(); if (v && !viendo) { const c = porClave.get(v.clave); if (c) mira(c, abanico ? quedan(abanico.cartas) : [c]); }
    },
    ver: clave => { const c = porClave.get(clave); if (!c) return; if (viendo) deja(); libro?.cierra(false); // se levanta de su mazo, que queda abierto
      const baja2 = (l: readonly Mazo[], va: Mazo[]): [Mazo[], Mazo] | null => { for (const m of l) if (m.clave !== FAVORITAS && m.cartas.some(x => x.clave === clave)) return m.hijos.length ? baja2(m.hijos, [...va, m]) ?? [va, m] : [va, m]; return null; }, h = baja2(d.mazos(), []); if (!h) return;
      ruta = h[0]; foco = null; const l = quedan(h[1].cartas), i = Math.max(0, l.findIndex(x => x.clave === clave)); extiende("m:" + h[1].clave, h[1], [...h[1].cartas], i); luego(() => { if (abanico && !viendo) mira(c, l.includes(c) ? l : [c]); }, 420); },
    figuraFalla: () => { if (!libro || !viendo) return; sinArmar.add(viendo.f.c.clave); viendo.figura = false; sitio(); rotula(); avisa(); },
    quita: () => { sinArmar.clear(); libro?.cierra(); corte.abort(); sueltaMando(); relojes.forEach(clearTimeout); rep.forEach(t => clearTimeout(t)); rotulos.forEach(e => e.remove()); E.alMover = E.alMedir = undefined; E.alAndar = undefined; },
  };
}
