// El libro abierto sobre la mesa: en qué pliego va, cómo se pasan las hojas, meter y sacar cartas, y con qué se mueve. La mesa
// (nucleoMesa) le pasa los botones y los toques mientras está abierto; mirar una carta de cerca lo sigue haciendo ella.
import { vecino, type Caja } from "../../app/mando";
import { sonar } from "../../app/sonido";
import { movimientoReducido } from "../../app/preferencias";
import type { CartaAlbum } from "../coleccionDatos";
import type { Escena, Puesto } from "./escena";
import { Tomo, type Lado } from "./libro3d";
import { arriba, caraDeAtras, caraDeFrente, caras, hojasQueGiran, lenguetas, NOMBRE_SECCION, PAGINA, paginas, pliegoDeCara, porColocar, primeraCara, SAGA_LIBRO, sigueSola, ultimoPliego, type Cara, type Seccion } from "./libroDatos";
import { pinta, PX, zonaFigura, zonas, type Zona } from "./libroPintar";
import type { Mazo } from "./mesaDatos";
import type { Accion, Estado, Tecla } from "./nucleoMesa";

export interface EnchufesLibro { sagas: () => readonly Mazo[]; colocadas: () => ReadonlySet<string>; coloca: (claves: readonly string[]) => void; figuraEnPie: () => { id: string; color: string } | null; otraSaga: (clave: string) => void }
export interface Mesita {
  viendo: () => string | null; mira: (c: CartaAlbum, lista: CartaAlbum[]) => void; cambio: () => void; cerrado: () => void; modo: () => Estado["modo"];
  sueltas: () => ReadonlySet<string>; recoge: (clave: string) => void; franja: (arriba: number, abajo: number, lado: number) => { x0: number; x1: number; y0: number; y1: number };
}
export interface EstadoLibro { /** El contador de arriba es el de toda la colección (libro cerrado o en el índice). */ entera: boolean; seccion: Seccion; color: string; mias: number; total: number; porColocar: number; figura: { id: string; color: string; x: number; y: number; w: number; h: number } | null }
export interface Libro {
  /** Ir a un nivel de la ruta: 0 el índice, 1 Marvel, 2 el apartado. */
  nivel: (k: number) => void; acomoda: () => void; atras: () => void; haz: (k: Tecla) => void; camina: (f: "izq" | "der" | "arr" | "aba") => void; palanca: (x: number) => void; sigue: () => void; estado: () => { libro: EstadoLibro; ruta: string[]; acciones: Accion[] };
  baja: (e: { x: number; y: number; t: number }) => void; mueve: (e: { x: number; y: number; t: number }) => void; sube: (e: { x: number; y: number }, cancela: boolean) => void; cierra: (ya?: boolean) => void;
}
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
interface Sitio { lado: Lado; z: Zona; cara: number }

export function creaLibro(E: Escena, letreros: HTMLElement, d: EnchufesLibro, h: Mesita, desde: Puesto): Libro {
  const dosAhora = () => E.ancho >= E.alto;
  const tomo = new Tomo(E.T, E, { ...desde, s: desde.s * 1.5 / (PAGINA.alto + .16) });
  let dos = dosAhora(), hojas: Cara[] = paginas(d.sagas(), dos), pliego = 0, cerrado = true, saliendo = false, quieto = false, firma = "", foco = 0, focoPuesto = false, fin = false;
  tomo.dos = dos;
  const pintadas = new Set<string>(), relojes = new Set<number>(), entrando = new Set<string>(), botones: HTMLButtonElement[] = [];
  const luego = (f: () => void, ms: number) => { if (movimientoReducido()) ms = 0; const t = window.setTimeout(() => { relojes.delete(t); if (!fin) f(); }, ms); relojes.add(t); };

  // ---------- Qué cartas hay ----------
  const enLibro = () => hojas.flatMap(c => c.tipo === "bolsas" || c.tipo === "armaduras" || c.tipo === "especiales" ? c.huecos.flatMap(x => x.carta ? [x.carta] : []) : []);
  const pendientes = () => { const s = h.sueltas(), todas = enLibro(), l = porColocar(todas, d.colocadas()), ya = new Set(l.map(c => c.clave)); return [...l, ...todas.filter(c => c.mia && s.has(c.clave) && !ya.has(c.clave))].filter(c => !entrando.has(c.clave)); };
  const puesta = (c: CartaAlbum) => c.mia && d.colocadas().has(c.clave) && !h.sueltas().has(c.clave) && !E.fichas.has(c.clave);

  // ---------- Páginas ----------
  const ultimo = () => ultimoPliego(hojas.length, dos);
  const id = (i: number) => i >= 0 && i < hojas.length ? "p" + i : null;
  function pintaCara(i: number): string | null {
    const k = id(i); if (!k) return null;
    const lz = tomo.lienzo(k); if (!pintadas.has(k)) { pintadas.add(k); pinta(lz, hojas[i]!, dos && i % 2 ? "izq" : "der", puesta, () => { if (!fin) { pintadas.delete(k); ensucia(); } }); tomo.pintada(k); }
    return k;
  }
  let sucio = 0;
  function ensucia() { if (!sucio) sucio = window.setTimeout(() => { sucio = 0; if (fin) return; for (const i of visibles()) pintaCara(i); E.pide(); }, 40); }
  const visibles = () => { const c = caras(pliego, hojas.length, dos); return [c.izq, c.der].filter(i => i >= 0); };
  /** Lo quieto a cada lado: con una hoja en el aire, de un lado se ve ya lo de abajo. */
  function quietas(izq = pliego, der = pliego) {
    const a = caras(izq, hojas.length, dos).izq, b = caras(der, hojas.length, dos).der, u = Math.max(1, ultimo());
    tomo.ponHojas(pintaCara(a), pintaCara(b), entre((izq + der) / 2 / u, 0, 1));
  }
  const hojaDe = (i: number): [string, string | null] => [pintaCara(caraDeFrente(i, dos)) ?? pintaCara(hojas.length - 1)!, pintaCara(caraDeAtras(i, dos))];
  function cintas() {
    const l = lenguetas(hojas);
    tomo.ponLenguetas(l.map(x => ({ texto: NOMBRE_SECCION[x.seccion].toUpperCase(), color: x.color, lado: pliegoDeCara(x.cara, dos) <= pliego && dos && pliego > 0 ? "izq" : "der" })));
  }
  function repinta() { pintadas.clear(); tomo.conserva(new Set(visibles().flatMap(i => id(i) ?? []))); quietas(); }

  // ---------- Pasar ----------
  /** A otro pliego; `salto`: a otra sección, con varias hojas de verdad. */
  function va(a: number, salto = false, alFin?: () => void) {
    a = entre(a, 0, ultimo()); tomo.apura(); const de = pliego;
    if (a === de) { alFin?.(); return; }
    const n = hojasQueGiran(de, a, salto), adelante = a > de, primera = adelante ? de : de - 1, ultima = adelante ? a - 1 : a;
    const l = Array.from({ length: n }, (_, j) => hojaDe(n === 1 ? primera : Math.round(primera + j * (ultima - primera) / (n - 1))));
    pliego = a; foco = 0; cintas(); if (adelante) quietas(de, a); else quietas(a, de);
    sonar(adelante ? "hoja" : "hojaAtras"); if (n > 1) for (let j = 1; j < Math.min(4, n); j++) luego(() => sonar(adelante ? "hoja" : "hojaAtras"), j * 90);
    tomo.pasa(l, adelante, () => { if (fin) return; quietas(); alFin?.(); });
    actualiza();
  }
  const aSeccion = (s: Seccion, alFin?: () => void) => va(pliegoDeCara(primeraCara(hojas, s), dos), true, alFin);
  const seccion = (): Seccion => { const v = visibles(), c = caras(pliego, hojas.length, dos); return (hojas[dos && v.includes(c.der) ? c.der : v[0] ?? 0] ?? hojas[0]!).seccion; };

  function abre() { if (!cerrado) return; cerrado = false; tomo.abreMeta = 1; sonar("tapa"); quietas(); cintas(); acomoda(); actualiza(); }
  function salir() { if (saliendo) return; saliendo = true; tomo.apura(); tomo.abreMeta = 0; cerrado = true; sonar("tapa"); actualiza(); luego(() => cierra(false), 420); }
  function atras() {
    if (cerrado) return salir();
    // si la sección de arriba comparte pliego con esta, no se vería ningún cambio: sigue subiendo
    let a = arriba(seccion()); while (a && pliegoDeCara(primeraCara(hojas, a), dos) >= pliego) a = arriba(a);
    if (a) return aSeccion(a);
    if (pliego > 0) return va(0, true);
    salir();
  }

  function nivel(k: number) { const s = seccion(); if (k === 0) va(0, true); else if (k === 1) aSeccion("marvel"); else aSeccion(s === "x-men" ? "x-men" : "avengers"); }

  // ---------- Bolsas y renglones ----------
  const sitios = (): Sitio[] => { const c = caras(pliego, hojas.length, dos); return ([["izq", c.izq], ["der", c.der]] as const).flatMap(([lado, i]) => i < 0 || cerrado ? [] : zonas(hojas[i]!).map(z => ({ lado, z, cara: i }))); };
  const cajaDe = (s: Sitio): Caja => { const a = tomo.enPantalla(s.lado, s.z.x, s.z.y), b = tomo.enPantalla(s.lado, s.z.x + s.z.w, s.z.y + s.z.h); return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) }; };
  const centroDe = (s: Sitio): Puesto => { const p = tomo.enMundo(s.lado, s.z.x + s.z.w / 2, s.z.y + s.z.h / 2, .05); return { x: p.x, y: p.y, z: p.z, s: p.s * s.z.w / PX }; };
  const sitioDe = (clave: string) => sitios().find(s => s.z.hueco?.carta?.clave === clave);
  function activa(s: Sitio) {
    if (s.z.seccion) return aSeccion(s.z.seccion);
    if (s.z.saga) { if (s.z.saga === SAGA_LIBRO) aSeccion("marvel"); else d.otraSaga(s.z.saga); return; }
    const c = s.z.hueco?.carta; if (!c || !c.mia) { sonar("error"); return; }
    if (!puesta(c)) return mete(c);
    saca(c, s);
  }
  /** La carta sale de su bolsa para verla de cerca. */
  function saca(c: CartaAlbum, s: Sitio) {
    const p = centroDe(s); E.ficha(c, p); pintadas.delete("p" + s.cara); pintaCara(s.cara);
    const lista = hojas.filter(x => x.seccion === hojas[s.cara]!.seccion).flatMap(x => x.tipo === "bolsas" || x.tipo === "armaduras" || x.tipo === "especiales" ? x.huecos.flatMap(k => k.carta && (k.carta.clave === c.clave || puesta(k.carta)) ? [k.carta] : []) : []);
    h.mira(c, lista);
  }
  /** Metida: la carta va de la orilla al frente, baja a su bolsa y entra por arriba. */
  function mete(c: CartaAlbum) {
    if (entrando.has(c.clave)) return;
    const i = hojas.findIndex(x => (x.tipo === "bolsas" || x.tipo === "armaduras" || x.tipo === "especiales") && x.huecos.some(k => k.carta?.clave === c.clave)); if (i < 0) return;
    entrando.add(c.clave); const lista = () => { entrando.delete(c.clave); d.coloca([c.clave]); h.recoge(c.clave); const f = E.fichas.get(c.clave); if (f) E.quita(f); repinta(); sonar("encaje"); acomoda(); actualiza(); };
    const entra = () => {
      const s = sitioDe(c.clave); if (!s || movimientoReducido()) return lista();
      const p = centroDe(s), f = E.ficha(c, { x: p.x, y: p.y - E.campoAlto / 2, z: p.z + 1, s: p.s }); f.sale = false; f.duro = 120; f.va({ x: p.x, y: p.y + p.s * .9, z: p.z + .7, rx: -.25, s: p.s * 1.08 });
      luego(() => { sonar("cartaPon"); f.duro = 150; f.va(p); }, 430); luego(lista, 860);
    };
    if (visibles().includes(i)) entra(); else va(pliegoDeCara(i, dos), true, entra);
  }
  function colocaTodas() {
    const l = pendientes(); if (!l.length) return;
    const aqui = l.filter(c => sitioDe(c.clave)), resto = l.filter(c => !aqui.includes(c));
    if (resto.length) { d.coloca(resto.map(c => c.clave)); resto.forEach(c => { h.recoge(c.clave); const f = E.fichas.get(c.clave); if (f) E.quita(f); }); repinta(); if (!aqui.length) sonar("encaje"); }
    aqui.forEach((c, i) => luego(() => mete(c), i * 170)); acomoda(); actualiza();
  }

  // ---------- Acomodo ----------
  function acomoda() {
    if (fin) return;
    // al girar el aparato se sigue viendo la misma página: se busca antes de cambiar la cuenta de páginas
    if (dos !== dosAhora()) {
      const llenas = (l: readonly Cara[]) => l.filter(c => c.tipo !== "blanca"), ya = visibles().map(i => hojas[i]!).find(c => c.tipo !== "blanca"), k = ya ? llenas(hojas).indexOf(ya) : 0;
      tomo.apura(); dos = tomo.dos = dosAhora(); hojas = paginas(d.sagas(), dos); const nueva = llenas(hojas)[Math.max(0, k)]; pliego = pliegoDeCara(nueva ? hojas.indexOf(nueva) : 0, dos); foco = 0; repinta(); cintas();
    }
    const bajo = E.alto < 500, chico = E.ancho < 760, cab = bajo ? 50 : chico ? 106 : 84, pie = bajo ? 56 : chico ? 80 : 78, lado = chico ? 6 : 20;
    const pend = pendientes(), tira = pend.length && !cerrado ? (bajo ? 0 : chico ? 74 : 96) : 0, costado = pend.length && !cerrado && bajo ? 96 : 0;
    const a = h.franja(cab, E.alto - pie - tira, lado + costado), ancho = (dos ? PAGINA.ancho * 2 + .9 : PAGINA.ancho + .42), s = Math.min((a.x1 - a.x0) / ancho, (a.y1 - a.y0) / (PAGINA.alto + .2)) * .96;
    if (!saliendo) tomo.pose.va({ x: (a.x0 + a.x1) / 2 - (dos ? 0 : .02), y: (a.y0 + a.y1) / 2, z: .3, s });
    // la orilla: lo que falta por meter
    const v = pend.slice(0, bajo ? 4 : chico ? 6 : 10), quiere = new Set(v.map(c => c.clave));
    if (v.length && !cerrado && !saliendo) {
      const o = bajo ? h.franja(cab, E.alto - pie, 8) : h.franja(E.alto - pie - tira, E.alto - pie, lado), alto = o.y1 - o.y0, cs = bajo ? Math.min(.9 * (a.y1 - a.y0) / 3, 1.2) : alto / 1.4 * .9, paso = bajo ? (alto - cs * 1.4) / Math.max(1, v.length - 1) : Math.min(cs * 1.12, (o.x1 - o.x0 - cs) / Math.max(1, v.length - 1));
      v.forEach((c, i) => { const q: Puesto = bajo ? { x: o.x1 - cs / 2, y: o.y1 - cs * .7 - i * Math.min(cs * 1.5, paso), z: .05 + i * .03, rz: (i % 2 ? -1 : 1) * .05, s: cs } : { x: (o.x0 + o.x1) / 2 + (i - (v.length - 1) / 2) * paso, y: (o.y0 + o.y1) / 2, z: .05 + i * .03, rz: (i % 2 ? -1 : 1) * .05, s: cs }; const f = E.ficha(c, { ...q, y: q.y - 3 }); f.sale = false; f.duro = 130; f.va(q); });
    }
    const viendo = h.viendo();
    for (const [k, f] of E.fichas) { if (k === viendo || entrando.has(k) || quiere.has(k) && !cerrado) continue; const s2 = sitioDe(k); f.sale = true; f.va(s2 ? centroDe(s2) : { x: f.p[0]!, y: -E.campoAlto * .75, z: .1, s: f.p[6]! }); }
    E.pilas.clear(); quieto = false; sigue(); E.pide();
  }

  // ---------- Botones paralelos (teclado y lector de pantalla) ----------
  function rotula() {
    const l = cerrado ? [] : sitios();
    const textos: { texto: string; hace: () => void; caja: () => Caja; foco: boolean }[] = l.map((s, i) => ({ texto: s.z.hueco?.carta ? `${s.z.texto}, ${!s.z.hueco.carta.mia ? "no la tienes" : puesta(s.z.hueco.carta) ? "ver de cerca" : "meter en su bolsa"}` : s.z.texto, hace: () => activa(s), caja: () => cajaDe(s), foco: i === foco && focoPuesto }));
    if (cerrado && !saliendo) textos.push({ texto: "Abrir el libro", hace: abre, caja: () => { const a = tomo.enPantalla("der", 0, 0), b = tomo.enPantalla("der", PAGINA.ancho * PX, PAGINA.alto * PX); return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y }; }, foco: false });
    if (!cerrado) for (const x of lenguetas(hojas)) textos.push({ texto: `Sección ${NOMBRE_SECCION[x.seccion]}`, hace: () => aSeccion(x.seccion), caja: () => ({ left: -9, top: -9, width: 1, height: 1 }), foco: false });
    for (const c of pendientes()) if (!cerrado) textos.push({ texto: `Meter ${c.nombre}`, hace: () => mete(c), caja: () => { const f = E.fichas.get(c.clave), p = f ? E.enPantalla(f.p[0]!, f.p[1]!, f.p[2]!) : { x: -9, y: -9 }; return { left: p.x - 20, top: p.y - 28, width: 40, height: 56 }; }, foco: false });
    const activo = botones.indexOf(document.activeElement as HTMLButtonElement);
    while (botones.length > textos.length) botones.pop()!.remove();
    textos.forEach((t, i) => { let b = botones[i]; if (!b) { b = botones[i] = document.createElement("button"); b.type = "button"; b.className = "cmz-rotulo zona"; letreros.append(b); } b.setAttribute("aria-label", t.texto); b.onclick = t.hace; b.onfocus = () => { if (i < l.length && b!.matches(":focus-visible")) { foco = i; focoPuesto = true; sigue(); } }; (b as unknown as { caja: () => Caja }).caja = t.caja; b.toggleAttribute("data-foco", t.foco && h.modo() !== "dedo" && h.modo() !== "raton"); });
    if (activo >= 0) botones[Math.min(activo, botones.length - 1)]?.focus();
  }
  function sigue() {
    for (const b of botones) { const c = (b as unknown as { caja: () => Caja }).caja(); b.hidden = !!h.viendo(); b.style.width = c.width + "px"; b.style.height = c.height + "px"; b.style.transform = `translate(${c.left.toFixed(1)}px,${c.top.toFixed(1)}px)`; }
  }
  function actualiza() { quieto = false; rotula(); sigue(); h.cambio(); E.pide(); }

  // ---------- Estado para la pantalla ----------
  function estado() {
    const s = cerrado ? "indice" : seccion(), l = enLibro(), enPie = d.figuraEnPie(), acciones: Accion[] = [], pon = (tecla: Tecla, texto: string) => acciones.push({ tecla, texto, hace: () => haz(tecla) });
    const ahi = sitios(), f = ahi[entre(foco, 0, Math.max(0, ahi.length - 1))], especiales = ahi.find(x => hojas[x.cara]!.tipo === "especiales");
    let figura: EstadoLibro["figura"] = null;
    if (especiales && enPie && !cerrado && !saliendo && !tomo.pasando && !h.viendo()) { const z = zonaFigura(), a = tomo.enPantalla(especiales.lado, z.x, z.y), b = tomo.enPantalla(especiales.lado, z.x + z.w, z.y + z.h); figura = { ...enPie, x: Math.round(a.x), y: Math.round(a.y), w: Math.round(b.x - a.x), h: Math.round(b.y - a.y) }; }
    const n = pendientes().length;
    if (cerrado) pon("a", "Abrir");
    else {
      if (f && focoPuesto && h.modo() !== "raton" && h.modo() !== "dedo") { const c = f.z.hueco?.carta; pon("a", c ? puesta(c) ? "Ver de cerca" : c.mia ? "Meterla" : "Falta" : "Abrir"); }
      if (pliego > 0) pon("l1", "Hoja atrás"); if (pliego < ultimo()) pon("r1", "Hoja"); if (pliego > 0) pon("x", "Índice"); if (n) pon("y", `Colocar todas (${n})`);
    }
    pon("b", cerrado || pliego === 0 ? "A la mesa" : "Atrás");
    const ruta = ["Álbum", ...(cerrado || s === "indice" ? [] : s === "marvel" ? ["Marvel"] : s === "iron-man" ? ["Marvel", "Avengers", "Iron Man"] : ["Marvel", NOMBRE_SECCION[s]])];
    // en el índice la cuenta es la de toda la colección (la pone la pantalla)
    return { libro: { entera: cerrado || s === "indice", seccion: s, color: hojas[visibles().at(-1) ?? 0]?.color ?? "#2f63ff", mias: l.filter(c => c.mia).length, total: l.length, porColocar: n, figura }, ruta, acciones };
  }

  // ---------- Botones ----------
  function camina(f: "izq" | "der" | "arr" | "aba") {
    if (cerrado) { if (f === "izq") abre(); return; }
    const l = sitios(); if (!l.length) { if (f === "izq" || f === "der") va(pliego + (f === "der" ? 1 : -1)); return; }
    if (!focoPuesto) { focoPuesto = true; foco = 0; return actualiza(); }
    const ya = l[entre(foco, 0, l.length - 1)]!, otros = l.filter(x => x !== ya), i = vecino(cajaDe(ya), otros.map(cajaDe), f);
    if (i < 0) { if (f === "izq" || f === "der") va(pliego + (f === "der" ? 1 : -1)); return; }
    foco = l.indexOf(otros[i]!); sonar("roce"); actualiza();
  }
  function haz(k: Tecla) {
    if (k === "b") return atras();
    if (cerrado) { if (k === "a" || k === "r1") abre(); return; }
    if (k === "a") { const l = sitios(); if (!focoPuesto || !l.length) { if (!l.length) va(pliego + 1); else { focoPuesto = true; foco = 0; actualiza(); } return; } activa(l[entre(foco, 0, l.length - 1)]!); }
    else if (k === "l1" || k === "r1") va(pliego + (k === "l1" ? -1 : 1));
    else if (k === "l2" || k === "r2") { const l = lenguetas(hojas), aqui = visibles(), o = k === "r2" ? l.find(x => pliegoDeCara(x.cara, dos) > pliego) : [...l].reverse().find(x => pliegoDeCara(x.cara, dos) < pliego && !aqui.includes(x.cara)); if (o) aSeccion(o.seccion); }
    else if (k === "x") va(0, true);
    else if (k === "y") colocaTodas();
  }

  // ---------- Jalar la hoja ----------
  let jalada: { mueve: (p: number) => void; suelta: (pasa: boolean, alFin: () => void) => void; adelante: boolean; p: number; v: number; t: number } | null = null;
  function jala(adelante: boolean, esquina: number) {
    tomo.apura(); const q = pliego + (adelante ? 1 : -1); if (q < 0 || q > ultimo()) return;
    const [f, b] = hojaDe(adelante ? pliego : q); if (adelante) quietas(pliego, q); else quietas(q, pliego);
    jalada = { ...tomo.jala(f, b, adelante, esquina), adelante, p: adelante ? 0 : 1, v: 0, t: performance.now() };
  }
  function lleva(p: number) { const j = jalada; if (!j) return; p = entre(p, 0, 1); const t = performance.now(); j.v = j.v * .5 + (p - j.p) / Math.max(.008, (t - j.t) / 1000) * .5; j.p = p; j.t = t; j.mueve(p); }
  function sueltaHoja(cancela = false) {
    const j = jalada; if (!j) return; jalada = null;
    const avance = j.adelante ? j.p : 1 - j.p, pasa = !cancela && sigueSola(avance, performance.now() - j.t > 120 ? 0 : j.adelante ? j.v : -j.v);
    if (pasa) { pliego += j.adelante ? 1 : -1; foco = 0; cintas(); sonar(j.adelante ? "hoja" : "hojaAtras"); }
    j.suelta(pasa, () => { if (!fin) { quietas(); actualiza(); } }); actualiza();
  }
  let reposo = 0;
  function palanca(x: number) {
    if (cerrado) { if (x < -.5) abre(); return; }
    if (Math.abs(x) > .16) { clearTimeout(reposo); reposo = 0; if (!jalada) jala(x > 0, -.4); if (jalada) lleva(jalada.adelante ? Math.abs(x) : 1 - Math.abs(x)); }
    else if (jalada && !reposo) sueltaHoja();
  }

  // ---------- Dedo y ratón ----------
  let toque: { x: number; y: number; ux: number; t: number; hace: "nada" | "hoja" | "tapa" | "no"; que: string | null } | null = null;
  const anchoPagina = () => { const a = tomo.enPantalla("der", 0, PAGINA.alto * PX / 2), b = tomo.enPantalla("der", PAGINA.ancho * PX, PAGINA.alto * PX / 2); return Math.max(60, b.x - a.x); };
  function baja(e: { x: number; y: number }) { tomo.apura(); const que = E.toca(e.x, e.y); toque = { x: e.x, y: e.y, ux: e.x, t: performance.now(), hace: "nada", que: que === "libro" ? null : que }; }
  function mueve(e: { x: number; y: number }) {
    const t = toque; if (!t) return; const dx = e.x - t.x;
    if (t.hace === "nada" && Math.hypot(dx, e.y - t.y) > 9) {
      if (Math.abs(dx) < Math.abs(e.y - t.y) || t.que) t.hace = "no";
      else if (cerrado) t.hace = "tapa";
      else { const g = tomo.golpe(t.x, t.y), py = g && "py" in g ? g.py / (PAGINA.alto * PX) : .5; jala(dx < 0, (.5 - py) * .9); t.hace = jalada ? "hoja" : "no"; }
    }
    if (t.hace === "tapa") { tomo.abre = tomo.abreMeta = entre(-dx / anchoPagina(), 0, 1); E.pide(); }
    else if (t.hace === "hoja" && jalada) { const p = Math.abs(dx) / (anchoPagina() * (dos ? 1.6 : 1.1)); lleva(jalada.adelante ? (dx < 0 ? p : 0) : dx > 0 ? 1 - p : 1); }
    t.ux = e.x;
  }
  function sube(e: { x: number; y: number }, cancela: boolean) {
    const t = toque; toque = null; if (!t) return;
    if (t.hace === "hoja") return sueltaHoja(cancela);
    if (t.hace === "tapa") { if (!cancela && tomo.abre > .35) abre(); else tomo.abreMeta = 0; E.pide(); return; }
    if (t.hace !== "nada" || cancela) return;
    focoPuesto = false;
    if (t.que) { const c = pendientes().find(x => x.clave === t.que); if (c) mete(c); return; }
    const g = tomo.golpe(e.x, e.y);
    if (!g) return;
    if ("tapa" in g) return abre();
    if ("lengueta" in g) { const x = lenguetas(hojas)[g.lengueta]; if (x) aSeccion(x.seccion); return; }
    const s = sitios().find(x => x.lado === g.lado && g.px >= x.z.x && g.px <= x.z.x + x.z.w && g.py >= x.z.y && g.py <= x.z.y + x.z.h);
    if (s) activa(s); else va(pliego + (g.lado === "der" && g.px > PAGINA.ancho * PX * .8 ? 1 : g.px < PAGINA.ancho * PX * .2 && (g.lado === "izq" || !dos) ? -1 : 0));
  }

  // ---------- Animación ----------
  const anda = (t: number, ya: boolean) => {
    const vivo = tomo.anda(t, ya);
    // una carta que salió o volvió a su bolsa cambia lo impreso
    const f = enLibro().filter(c => E.fichas.has(c.clave)).map(c => c.clave).join();
    if (f !== firma) { firma = f; for (const i of visibles()) { pintadas.delete("p" + i); pintaCara(i); } queueMicrotask(() => { if (!fin) { rotula(); sigue(); h.cambio(); } }); }
    if (!vivo && !quieto) { quieto = true; queueMicrotask(() => { if (!fin) { rotula(); sigue(); h.cambio(); } }); } else if (vivo) quieto = false;
    return vivo;
  };
  E.extra.add(anda);
  function cierra(ya = true) {
    if (fin) return; fin = true; relojes.forEach(clearTimeout); clearTimeout(sucio); clearTimeout(reposo); botones.forEach(b => b.remove()); E.extra.delete(anda); tomo.cierra();
    if (!ya) h.cerrado();
  }
  void document.fonts?.load('italic 800 20px "Barlow Condensed"').then(() => { if (!fin) repinta(); }, () => {});
  acomoda(); quietas(); sonar("tapa"); actualiza();
  return { nivel, acomoda, atras, haz, camina, palanca, sigue, estado, baja, mueve, sube, cierra };
}
