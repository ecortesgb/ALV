// El libro abierto sobre la mesa: en qué pliego va, cómo se pasan las hojas, meter y sacar cartas, y con qué se mueve. La mesa
// (nucleoMesa) le pasa los botones y los toques mientras está abierto; mirar una carta de cerca lo sigue haciendo ella.
import { vecino, type Caja } from "../../app/mando";
import { sonar } from "../../app/sonido";
import { movimientoReducido } from "../../app/preferencias";
import type { CartaAlbum } from "../coleccionDatos";
import type { Escena, Puesto } from "./escena";
import { FILAS_LIBRO, Tomo, type Fila, type Lado } from "./libro3d";
import { arriba, caraDeAtras, caraDeFrente, caras, hojasQueGiran, leePalanca, madreDe, PAGINA, paginas, personajeDe, personajesDe, pliegoDeCara, porColocar, primeraCara, puntos, SAGA_LIBRO, separadores, sigueSola, subsecciones, ultimoPliego, vecinoDe, type Cara, type Eje, type Seccion, type Separador } from "./libroDatos";
import { pinta, pintaLamina, pintaMetal, PX, zonas, type Zona } from "./libroPintar";
import type { Mazo } from "./mesaDatos";
import type { Accion, Estado, Tecla } from "./nucleoMesa";

export interface EnchufesLibro { sagas: () => readonly Mazo[]; colocadas: () => ReadonlySet<string>; coloca: (claves: readonly string[]) => void; otraSaga: (clave: string) => void }
export interface Mesita {
  viendo: () => string | null; mira: (c: CartaAlbum, lista: CartaAlbum[]) => void; cambio: () => void; cerrado: () => void; modo: () => Estado["modo"];
  sueltas: () => ReadonlySet<string>; recoge: (clave: string) => void; franja: (arriba: number, abajo: number, lado: number) => { x0: number; x1: number; y0: number; y1: number };
}
export interface EstadoLibro { /** El contador de arriba es el de toda la colección (libro cerrado). */ entera: boolean; seccion: Seccion; nombre: string; color: string; mias: number; total: number; porColocar: number; /** Los puntos del pie: las vistas de la sección abierta. */ puntos: { titulo: string; aqui: boolean; hace: () => void }[] }
export interface Libro {
  /** Ir a un nivel de la ruta: 0 el principio, 1 la saga, 2 y 3 sus apartados. */
  nivel: (k: number) => void; acomoda: () => void; atras: () => void; haz: (k: Tecla) => void; camina: (f: "izq" | "der" | "arr" | "aba") => void; palanca: (x: number, y: number) => void; sigue: () => void; estado: () => { libro: EstadoLibro; ruta: string[]; acciones: Accion[] };
  baja: (e: { x: number; y: number; t: number }) => void; mueve: (e: { x: number; y: number; t: number }) => void; sube: (e: { x: number; y: number }, cancela: boolean) => void; cierra: (ya?: boolean) => void;
}
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Dónde se quedó el libro: vale mientras no se recargue la página. */
let marca: { seccion: Seccion; i: number } | null = null;
interface Sitio { lado: Lado; z: Zona; cara: number }

export function creaLibro(E: Escena, letreros: HTMLElement, d: EnchufesLibro, h: Mesita, desde: Puesto): Libro {
  const dosAhora = () => E.ancho >= E.alto;
  const tomo = new Tomo(E.T, E, { ...desde, s: desde.s * 1.5 / (PAGINA.alto + .16) });
  let dos = dosAhora(), hojas: Cara[] = paginas(d.sagas(), dos), pliego = 0, cerrado = true, saliendo = false, quieto = false, firma = "", foco = 0, focoPuesto = false, zona: "paginas" | Fila = "paginas", fin = false;
  tomo.dos = dos;
  { const suyas = marca && hojas.some(c => c.seccion === marca!.seccion) ? marca : { seccion: "marvel", i: 0 }, base = primeraCara(hojas, suyas.seccion); pliego = pliegoDeCara(hojas[base + suyas.i]?.seccion === suyas.seccion ? base + suyas.i : base, dos); }
  const pintadas = new Set<string>(), relojes = new Set<number>(), entrando = new Set<string>(), botones: HTMLButtonElement[] = [];
  const luego = (f: () => void, ms: number) => { if (movimientoReducido()) ms = 0; const t = window.setTimeout(() => { relojes.delete(t); if (!fin) f(); }, ms); relojes.add(t); };

  // ---------- Qué cartas hay ----------
  const enLibro = () => hojas.flatMap(c => c.tipo === "bolsas" ? c.huecos.flatMap(x => x.carta ? [x.carta] : []) : []);
  const pendientes = () => { const s = h.sueltas(), todas = enLibro(), l = porColocar(todas, d.colocadas()), ya = new Set(l.map(c => c.clave)); return [...l, ...todas.filter(c => c.mia && s.has(c.clave) && !ya.has(c.clave))].filter(c => !entrando.has(c.clave)); };
  const puesta = (c: CartaAlbum) => c.mia && d.colocadas().has(c.clave) && !h.sueltas().has(c.clave) && !E.fichas.has(c.clave);

  // ---------- Páginas ----------
  const ultimo = () => ultimoPliego(hojas.length, dos);
  const id = (i: number) => i >= 0 && i < hojas.length ? "p" + i : null;
  function pintaCara(i: number): string | null {
    const k = id(i); if (!k) return null;
    const lz = tomo.lienzo(k); tomo.ponMetal(k, () => pintaMetal(hojas[i]!)); if (!pintadas.has(k)) { pintadas.add(k); pinta(lz, hojas[i]!, dos && i % 2 ? "izq" : "der", puesta, () => { if (!fin) { pintadas.delete(k); ensucia(); } }); tomo.pintada(k); }
    return k;
  }
  /** La tapa por dentro: el papel de la primera sección. */
  function forro() { const lz = tomo.lienzo("tapa"); pintaLamina(lz, hojas[0]!, "izq", () => { if (!fin) { forro(); } }); tomo.pintada("tapa"); tomo.ponTapa("tapa"); }
  let sucio = 0;
  function ensucia() { if (!sucio) sucio = window.setTimeout(() => { sucio = 0; if (fin) return; for (const i of visibles()) pintaCara(i); E.pide(); }, 40); }
  const visibles = () => { const c = caras(pliego, hojas.length, dos); return [c.izq, c.der].filter(i => i >= 0); };
  /** Lo quieto a cada lado: con una hoja en el aire, de un lado se ve ya lo de abajo. */
  function quietas(izq = pliego, der = pliego) {
    const a = caras(izq, hojas.length, dos).izq, b = caras(der, hojas.length, dos).der, u = Math.max(1, ultimo());
    tomo.ponHojas(pintaCara(a), pintaCara(b), entre((izq + der) / 2 / u, 0, 1));
  }
  const hojaDe = (i: number): [string, string | null] => [pintaCara(caraDeFrente(i, dos)) ?? pintaCara(hojas.length - 1)!, pintaCara(caraDeAtras(i, dos))];
  // ---------- Separadores ----------
  let filas: Record<Fila, Separador[]> = { sagas: separadores(hojas), subs: [], pers: [] }, medida = { asoma: { sagas: .5, subs: .6 }, paso: .9, pasoSub: 1, largo: 7, estiraPers: 1 };
  const saga = () => hojas[visibles().at(-1) ?? 0]!.saga;
  const elegida = (f: Fila) => f === "sagas" ? saga() : f === "subs" ? madreDe(seccion()) : seccion();
  function cintas() {
    filas = { sagas: separadores(hojas), subs: subsecciones(hojas, saga()), pers: personajesDe(hojas, seccion()) };
    tomo.ponFila("sagas", filas.sagas, { asoma: medida.asoma.sagas, paso: medida.paso, largo: medida.largo });
    for (const f of ["subs", "pers"] as const) { const n = Math.max(1, filas[f].length), paso = Math.min(medida.pasoSub, PAGINA.alto * (f === "pers" ? medida.estiraPers : 1) / n); tomo.ponFila(f, filas[f], { asoma: medida.asoma.subs, paso, largo: paso * n }); }
    for (const f of FILAS_LIBRO) tomo.activa(f, Math.max(0, filas[f].findIndex(x => x.clave === elegida(f))));
  }
  /** Al separador elegido: su primera página. Suena a cartón y giran varias hojas. */
  function aSeparador(x: Separador | undefined) { if (!x) return sonar("roce"); const a = pliegoDeCara(x.cara, dos); if (a !== pliego) sonar("separador"); va(a, true); }
  const pasaSeparador = (f: Fila, d: 1 | -1) => aSeparador(vecinoDe(filas[f], elegida(f), d));
  /** Guarda en memoria solo las hojas cercanas: con todas las sagas serían muchas. */
  function aligera() {
    const cerca = new Set<string>(["tapa"]); for (let q = pliego - 1; q <= pliego + 1; q++) { const c = caras(q, hojas.length, dos); for (const i of [c.izq, c.der]) if (i >= 0) cerca.add("p" + i); }
    for (const k of [...pintadas]) if (!cerca.has(k)) pintadas.delete(k); tomo.conserva(cerca);
  }
  function repinta() { pintadas.clear(); tomo.conserva(new Set(["tapa", ...visibles().map(i => "p" + i)])); quietas(); }

  // ---------- Pasar ----------
  /** A otro pliego; `salto`: a otra sección, con varias hojas de verdad. */
  function va(a: number, salto = false, alFin?: () => void) {
    a = entre(a, 0, ultimo()); tomo.apura(); const de = pliego;
    if (a === de) { alFin?.(); return; }
    const n = hojasQueGiran(de, a, salto), adelante = a > de, primera = adelante ? de : de - 1, ultima = adelante ? a - 1 : a;
    const l = Array.from({ length: n }, (_, j) => hojaDe(n === 1 ? primera : Math.round(primera + j * (ultima - primera) / (n - 1))));
    pliego = a; foco = 0; apunta(); cintas(); if (adelante) quietas(de, a); else quietas(a, de);
    sonar(adelante ? "hoja" : "hojaAtras"); if (n > 1) for (let j = 1; j < Math.min(4, n); j++) luego(() => sonar(adelante ? "hoja" : "hojaAtras"), j * 90);
    tomo.pasa(l, adelante, () => { if (fin) return; quietas(); aligera(); alFin?.(); });
    actualiza();
  }
  const apunta = () => { const i = visibles()[0] ?? 0, s = seccion(); marca = { seccion: s, i: Math.max(0, i - primeraCara(hojas, s)) }; };
  const aSeccion = (s: Seccion, alFin?: () => void) => va(pliegoDeCara(primeraCara(hojas, s), dos), true, alFin);
  const seccion = (): Seccion => { const v = visibles(), c = caras(pliego, hojas.length, dos); return (hojas[dos && v.includes(c.der) ? c.der : v[0] ?? 0] ?? hojas[0]!).seccion; };

  function abre() { if (!cerrado) return; cerrado = false; tomo.abreMeta = 1; sonar("tapa"); quietas(); cintas(); acomoda(); actualiza(); }
  function salir() { if (saliendo) return; saliendo = true; tomo.apura(); tomo.abreMeta = 0; cerrado = true; sonar("tapa"); actualiza(); luego(() => cierra(false), 420); }
  const enMapa = () => visibles().includes(primeraCara(hojas, seccion()));
  /** «Mapa»: al de esta sección; si ya está en él, al de arriba. */
  function alMapa() { const s = seccion(), a = enMapa() ? arriba(s) : s; if (a) { sonar("separador"); aSeccion(a); } }
  function nivel(k: number) { const s = seccion(); if (k === 0) aSeparador(filas.sagas[0]); else if (k === 1) aSeparador(filas.sagas.find(x => x.clave === saga())); else aSeccion(k === 2 ? madreDe(s) : s); }

  // ---------- Bolsas y renglones ----------
  const sitios = (): Sitio[] => { const c = caras(pliego, hojas.length, dos); return ([["izq", c.izq], ["der", c.der]] as const).flatMap(([lado, i]) => i < 0 || cerrado ? [] : zonas(hojas[i]!).map(z => ({ lado, z, cara: i }))); };
  const cajaDe = (s: Sitio): Caja => { const a = tomo.enPantalla(s.lado, s.z.x, s.z.y), b = tomo.enPantalla(s.lado, s.z.x + s.z.w, s.z.y + s.z.h); return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) }; };
  const centroDe = (s: Sitio): Puesto => { const p = tomo.enMundo(s.lado, s.z.x + s.z.w / 2, s.z.y + s.z.h / 2, .05); return { x: p.x, y: p.y, z: p.z, s: p.s * s.z.w / PX }; };
  const sitioDe = (clave: string) => sitios().find(s => s.z.hueco?.carta?.clave === clave);
  function activa(s: Sitio) {
    if (s.z.seccion) { sonar("separador"); return aSeccion(s.z.seccion); }
    if (s.z.saga) { if (s.z.saga !== SAGA_LIBRO) d.otraSaga(s.z.saga); return; }
    if (s.z.cara !== undefined) return va(pliegoDeCara(s.z.cara, dos), true);
    if (s.z.quien) return conoce(s.z.quien.carta, s.z.quien.cara);
    const c = s.z.hueco?.carta; if (!c || !c.mia) { sonar("error"); return; }
    if (!puesta(c)) return mete(c);
    saca(c, s);
  }
  /** Del mapa a la página de alguien; si su carta es tuya, sale sola para verla de cerca. */
  function conoce(c: CartaAlbum, cara: number) {
    if (cara < 0) return sonar("error");
    va(pliegoDeCara(cara, dos), true, () => { const l = sitios(), i = l.findIndex(x => x.z.hueco?.carta?.clave === c.clave); if (i < 0) return; foco = i; zona = "paginas"; actualiza(); if (puesta(c)) luego(() => { if (!h.viendo() && !cerrado && sitioDe(c.clave)) saca(c, sitioDe(c.clave)!); }, 120); });
  }
  /** La carta sale de su bolsa para verla de cerca. */
  function saca(c: CartaAlbum, s: Sitio) {
    const p = centroDe(s); E.ficha(c, p); pintadas.delete("p" + s.cara); pintaCara(s.cara);
    const lista = hojas.filter(x => x.seccion === hojas[s.cara]!.seccion).flatMap(x => x.tipo === "bolsas" ? x.huecos.flatMap(k => k.carta && (k.carta.clave === c.clave || puesta(k.carta)) ? [k.carta] : []) : []);
    h.mira(c, lista);
  }
  /** Metida: la carta va de la orilla al frente, baja a su bolsa y entra por arriba. */
  function mete(c: CartaAlbum) {
    if (entrando.has(c.clave)) return;
    const i = hojas.findIndex(x => x.tipo === "bolsas" && x.huecos.some(k => k.carta?.clave === c.clave)); if (i < 0) return;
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
      const llenas = (l: readonly Cara[]) => l.filter(c => c.tipo !== "lamina"), ya = visibles().map(i => hojas[i]!).find(c => c.tipo !== "lamina"), k = ya ? llenas(hojas).indexOf(ya) : 0;
      tomo.apura(); dos = tomo.dos = dosAhora(); hojas = paginas(d.sagas(), dos); const nueva = llenas(hojas)[Math.max(0, k)]; pliego = pliegoDeCara(nueva ? hojas.indexOf(nueva) : 0, dos); foco = 0; repinta(); forro();
    }
    const bajo = E.alto < 500, chico = E.ancho < 760, cab = bajo ? 54 : chico ? 106 : 84, pie = bajo ? 56 : chico ? 80 : 78, lado = chico ? 6 : 20;
    const pend = pendientes(), tira = pend.length && !cerrado ? (bajo ? 0 : chico ? 74 : 96) : 0, costado = pend.length && !cerrado && bajo ? 96 : 0;
    // Arriba y a los dos lados siempre queda lugar para los separadores: el libro no brinca al cambiar de saga ni de sección.
    const saca1 = bajo ? 36 : chico ? 46 : 54, saca2 = bajo ? 64 : chico ? 46 : E.ancho < 1000 ? 76 : 96, a = h.franja(cab, E.alto - pie - tira, lado + costado), u = E.campoAlto / E.alto;
    const ancho = dos ? PAGINA.ancho * 2 + .16 : PAGINA.ancho + .12, s = Math.min((a.x1 - a.x0 - 2 * saca2 * u) / ancho, (a.y1 - a.y0 - saca1 * u) / (PAGINA.alto + .14)) * .97, k = u / s;
    if (!saliendo) tomo.pose.va({ x: (a.x0 + a.x1) / 2, y: (a.y0 + a.y1 - saca1 * u) / 2, z: .3, s });
    const largo = (dos ? PAGINA.ancho * 2 : PAGINA.ancho) - .1 + (chico ? saca2 * k * 1.8 : 0);
    medida = { asoma: { sagas: saca1 * k, subs: saca2 * k }, paso: Math.max((bajo ? 72 : chico || !dos ? 88 : 54) * k, Math.min(132 * k, largo / filas.sagas.length)), pasoSub: 118 * k, largo, estiraPers: bajo ? 1.15 : 1 /* acostado, cada personaje necesita su alto para el dedo */ }; cintas();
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
    const textos: { texto: string; hace: () => void; caja: () => Caja; foco: boolean }[] = l.map((s, i) => ({ texto: s.z.hueco?.carta ? `${s.z.texto}, ${!s.z.hueco.carta.mia ? "no la tienes" : puesta(s.z.hueco.carta) ? "ver de cerca" : "meter en su bolsa"}` : s.z.texto, hace: () => activa(s), caja: () => cajaDe(s), foco: i === foco && focoPuesto && zona === "paginas" }));
    if (cerrado && !saliendo) textos.push({ texto: "Abrir el libro", hace: abre, caja: () => { const a = tomo.enPantalla("der", 0, 0), b = tomo.enPantalla("der", PAGINA.ancho * PX, PAGINA.alto * PX); return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y }; }, foco: false });
    if (!cerrado) for (const f of FILAS_LIBRO) filas[f].forEach((x, i) => textos.push({ texto: `${f === "sagas" ? "Saga" : f === "subs" ? "Sección" : "Personaje"} ${x.nombre}${x.clave === elegida(f) ? ", abierta" : ""}`, hace: () => aSeparador(x), caja: () => tomo.cajaCinta(f, i) ?? { left: -9, top: -9, width: 1, height: 1 }, foco: zona === f && focoPuesto && x.clave === elegida(f) }));
    for (const c of pendientes()) if (!cerrado) textos.push({ texto: `Meter ${c.nombre}`, hace: () => mete(c), caja: () => { const f = E.fichas.get(c.clave), p = f ? E.enPantalla(f.p[0]!, f.p[1]!, f.p[2]!) : { x: -9, y: -9 }; return { left: p.x - 20, top: p.y - 28, width: 40, height: 56 }; }, foco: false });
    const activo = botones.indexOf(document.activeElement as HTMLButtonElement);
    while (botones.length > textos.length) botones.pop()!.remove();
    textos.forEach((t, i) => { let b = botones[i]; if (!b) { b = botones[i] = document.createElement("button"); b.type = "button"; b.className = "cmz-rotulo zona"; letreros.append(b); } b.setAttribute("aria-label", t.texto); b.onclick = t.hace; b.onfocus = () => { if (i < l.length && b!.matches(":focus-visible")) { foco = i; focoPuesto = true; zona = "paginas"; sigue(); } }; (b as unknown as { caja: () => Caja }).caja = t.caja; b.toggleAttribute("data-foco", t.foco && h.modo() !== "dedo" && h.modo() !== "raton"); });
    if (activo >= 0) botones[Math.min(activo, botones.length - 1)]?.focus();
  }
  function sigue() {
    for (const b of botones) { const c = (b as unknown as { caja: () => Caja }).caja(); b.hidden = !!h.viendo(); b.style.width = c.width + "px"; b.style.height = c.height + "px"; b.style.transform = `translate(${c.left.toFixed(1)}px,${c.top.toFixed(1)}px)`; }
  }
  function actualiza() { quieto = false; rotula(); sigue(); h.cambio(); E.pide(); }

  // ---------- Estado para la pantalla ----------
  function estado() {
    const s = seccion(), primera = hojas[primeraCara(hojas, s)]!, total = "cuenta" in primera ? primera.cuenta : { mias: 0, total: 0 }, acciones: Accion[] = [], pon = (tecla: Tecla, texto: string) => acciones.push({ tecla, texto, hace: () => haz(tecla) });
    const ahi = sitios(), f = ahi[entre(foco, 0, Math.max(0, ahi.length - 1))];
    const n = pendientes().length;
    if (cerrado) pon("a", "Abrir");
    else {
      if (f && focoPuesto && zona === "paginas" && h.modo() !== "raton" && h.modo() !== "dedo") { const c = f.z.hueco?.carta; pon("a", c ? puesta(c) ? "Ver de cerca" : c.mia ? "Meterla" : "Falta" : f.z.hueco ? "Próximamente" : f.z.saga ? "Ver cartas" : "Ir"); }
      if (pliego > 0) pon("l1", "Hoja atrás"); if (pliego < ultimo()) pon("r1", "Hoja adelante"); if (!enMapa() || arriba(s)) pon("x", "Mapa"); if (n) pon("y", `Colocar todas (${n})`);
    }
    pon("b", "A la mesa");
    const suyo = personajeDe(s), madre = suyo && hojas[primeraCara(hojas, suyo.madre)]!.nombre;
    const ruta = cerrado ? ["Álbum"] : ["Álbum", ...(madre ? ["Marvel", madre, suyo!.nombre] : primera.saga === SAGA_LIBRO && s !== "marvel" ? ["Marvel", primera.nombre] : [primera.nombre])];
    return { libro: { entera: cerrado, seccion: s, nombre: primera.nombre, color: primera.color, ...total, porColocar: n, puntos: cerrado ? [] : puntos(hojas, s, dos).map(p => ({ titulo: p.titulo, aqui: p.pliego === pliego, hace: () => va(p.pliego, Math.abs(p.pliego - pliego) > 1) })) }, ruta, acciones };
  }

  // ---------- Botones ----------
  function camina(f: "izq" | "der" | "arr" | "aba") {
    if (cerrado) { if (f === "izq") abre(); return; }
    const aPaginas = () => { zona = "paginas"; sonar("roce"); actualiza(); }, aFila = (q: Fila) => { zona = q; focoPuesto = true; sonar("roce"); actualiza(); };
    if (zona === "sagas") { if (f === "izq" || f === "der") pasaSeparador("sagas", f === "der" ? 1 : -1); else if (f === "aba") aPaginas(); return; }
    // en una columna: arriba y abajo la recorren y hacia el libro se vuelve a las cartas
    if (zona !== "paginas") { if (!filas[zona].length || f === (zona === "subs" ? "izq" : "der")) return aPaginas(); if (f === "arr" && filas[zona][0]!.clave === elegida(zona)) return aFila("sagas"); if (f === "arr" || f === "aba") pasaSeparador(zona, f === "aba" ? 1 : -1); return; }
    const l = sitios(), orilla = () => { if (f === "arr") aFila("sagas"); else if (f === "der" && filas.subs.length) aFila("subs"); else if (f === "izq" && filas.pers.length) aFila("pers"); else if (f !== "aba") va(pliego + (f === "der" ? 1 : -1)); };
    if (!l.length) return orilla();
    if (!focoPuesto) { focoPuesto = true; foco = 0; return actualiza(); }
    const ya = l[entre(foco, 0, l.length - 1)]!, aqui = cajaDe(ya), cy = (c: Caja) => c.top + c.height / 2, lados = f === "izq" || f === "der";
    // a los lados solo cuenta el mismo renglón: al terminarse se sale a los separadores o se pasa la hoja
    const otros = l.filter(x => x !== ya && (!lados || Math.abs(cy(cajaDe(x)) - cy(aqui)) < Math.max(aqui.height, cajaDe(x).height) * .55)), i = vecino(cajaDe(ya), otros.map(cajaDe), f);
    if (i < 0) return orilla();
    foco = l.indexOf(otros[i]!); sonar("roce"); actualiza();
  }
  function haz(k: Tecla) {
    if (k === "b") return salir();
    if (cerrado) { if (k === "a" || k === "r1") abre(); return; }
    if (k === "a") { if (zona !== "paginas") { zona = "paginas"; foco = 0; sonar("clic"); return actualiza(); } const l = sitios(); if (!focoPuesto || !l.length) { if (!l.length) va(pliego + 1); else { focoPuesto = true; foco = 0; actualiza(); } return; } activa(l[entre(foco, 0, l.length - 1)]!); }
    else if (k === "l1" || k === "r1") va(pliego + (k === "l1" ? -1 : 1));
    else if (k === "l2" || k === "r2") pasaSeparador("sagas", k === "r2" ? 1 : -1);
    else if (k === "x") alMapa();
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
    if (pasa) { pliego += j.adelante ? 1 : -1; foco = 0; apunta(); cintas(); sonar(j.adelante ? "hoja" : "hojaAtras"); }
    j.suelta(pasa, () => { if (!fin) { quietas(); aligera(); actualiza(); } }); actualiza();
  }
  let eje: Eje = { eje: null, dado: false };
  /** Palanca derecha: a los lados jala la hoja; arriba y abajo, otro personaje si hay, y si no, otra subsección. Un solo eje a la vez, hasta que vuelve al centro. */
  function palanca(x: number, y: number) {
    if (cerrado) { if (x < -.5) abre(); return; }
    const p = leePalanca(eje, x, y); eje = p.eje; if (p.paso) pasaSeparador(filas.pers.length ? "pers" : "subs", p.paso);
    if (p.hoja) { if (!jalada) jala(x > 0, -.4); if (jalada) lleva(jalada.adelante ? Math.max(0, x) : 1 - Math.max(0, -x)); } else if (jalada) sueltaHoja();
  }

  // ---------- Dedo y ratón ----------
  let toque: { x: number; y: number; ux: number; t: number; hace: "nada" | "hoja" | "tapa" | "fila" | "no"; fila: number | null; que: string | null } | null = null;
  const anchoPagina = () => { const a = tomo.enPantalla("der", 0, PAGINA.alto * PX / 2), b = tomo.enPantalla("der", PAGINA.ancho * PX, PAGINA.alto * PX / 2); return Math.max(60, b.x - a.x); };
  function baja(e: { x: number; y: number }) { tomo.apura(); const que = E.toca(e.x, e.y), g = cerrado ? null : tomo.golpe(e.x, e.y); toque = { fila: g && "fila" in g && g.fila === "sagas" ? tomo.inicioSagas : null, x: e.x, y: e.y, ux: e.x, t: performance.now(), hace: "nada", que: que === "libro" ? null : que }; }
  function mueve(e: { x: number; y: number }) {
    const t = toque; if (!t) return; const dx = e.x - t.x;
    if (t.hace === "nada" && Math.hypot(dx, e.y - t.y) > 9) {
      if (t.fila !== null) t.hace = "fila";
      else if (Math.abs(dx) < Math.abs(e.y - t.y) || t.que) t.hace = "no";
      else if (cerrado) t.hace = "tapa";
      else { const g = tomo.golpe(t.x, t.y), py = g && "py" in g ? g.py / (PAGINA.alto * PX) : .5; jala(dx < 0, (.5 - py) * .9); t.hace = jalada ? "hoja" : "no"; }
    }
    if (t.hace === "fila") { tomo.correSagas(dx * E.campoAlto / E.alto / tomo.pose.p[6]!, t.fila!); sigue(); }
    else if (t.hace === "tapa") { tomo.abre = tomo.abreMeta = entre(-dx / anchoPagina(), 0, 1); E.pide(); }
    else if (t.hace === "hoja" && jalada) { const p = Math.abs(dx) / (anchoPagina() * (dos ? 1.6 : 1.1)); lleva(jalada.adelante ? (dx < 0 ? p : 0) : dx > 0 ? 1 - p : 1); }
    t.ux = e.x;
  }
  function sube(e: { x: number; y: number }, cancela: boolean) {
    const t = toque; toque = null; if (!t) return;
    if (t.hace === "hoja") return sueltaHoja(cancela);
    if (t.hace === "tapa") { if (!cancela && tomo.abre > .35) abre(); else tomo.abreMeta = 0; E.pide(); return; }
    if (t.hace !== "nada" || cancela) return;
    focoPuesto = false; zona = "paginas";
    if (t.que) { const c = pendientes().find(x => x.clave === t.que); if (c) mete(c); return; }
    const g = tomo.golpe(e.x, e.y);
    if (!g) return;
    if ("tapa" in g) return abre();
    if ("fila" in g) return aSeparador(filas[g.fila][g.i]);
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
    if (fin) return; fin = true; relojes.forEach(clearTimeout); clearTimeout(sucio); botones.forEach(b => b.remove()); E.extra.delete(anda); tomo.cierra();
    if (!ya) h.cerrado();
  }
  void document.fonts?.load('italic 800 20px "Barlow Condensed"').then(() => { if (!fin) { repinta(); forro(); tomo.repintaFilas(); } }, () => {});
  forro(); acomoda(); quietas(); sonar("tapa"); actualiza();
  return { nivel, acomoda, atras: salir, haz, camina, palanca, sigue, estado, baja, mueve, sube, cierra };
}
