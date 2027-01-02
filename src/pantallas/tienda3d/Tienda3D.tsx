// La Tienda como local 3D (Elías, 1 ene 2027: «rediseño integral»): una rotonda con cuatro zonas y el libro de la Colección, y la mesa donde
// se abren los sobres. Aquí van los datos, la compra y los mandos; lo que se mueve está en showroom.ts y apertura.ts.
// La compra la decide el servidor antes de que el sobre se pueda rasgar: la animación solo enseña lo que ya contestó.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { juegoAbierto } from "../../app/marco";
import { dialogo, tomarMando, type BotonMando as Boton } from "../../app/mando";
import { portadaPrivada } from "../../app/portadas";
import { vibrar } from "../../app/preferencias";
import { atras, ir } from "../../app/rutas";
import { sonar } from "../../app/sonido";
import { NOMBRE_EDICION } from "../../content/cartasV2";
import { CARTAS_ESPECIALES } from "../../content/cartasEspeciales";
import { esLibre, rarezaPersonaje } from "../../content/personajesTienda";
import { NOMBRE_RAREZA } from "../../content/rarezas";
import { COMODINES, DORSO_SOBRE, MONEDAS_SI_TOPE, PAGO_REPETIDA, PRECIO_CARTA, SOBRES_ALV, TOPE_COMODIN, type SobreAlv } from "../../content/tienda";
import { claveCarta, RAREZAS, type Apertura, type Carta, type Pozo } from "../../engine/sobresTienda";
import { deCatalogo, nombreSaga, resolverFigura, tarjetas, useEstadoCatalogoV3 } from "../../personajes/integracion";
import { COLOR_EDICION } from "../../personajes/niveles/paraAlbum";
import { abrirAlv, cargarTienda, comprarCartaDemo, reponerComodin, useTienda } from "../../servicios/tienda";
import { anotar } from "../albumMotion";
import { arteHub } from "../azotea/Cabecera";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { useSostener } from "../azotea/sostener";
import { armarAlbum, mejorNueva, type CartaAlbum } from "../coleccionDatos";
import { aviso, confirmar, Marco } from "../comun";
import { frente } from "../mesa/frente";
import { srcArte, Tienda } from "../Tienda";
import { Apertura3D, type CartaNueva } from "./apertura";
import { LUGARES, type Lugar } from "./local";
import { abreShowroom, type Showroom } from "./showroom";
import "../mesa/mesa.css";
import "./tienda3d.css";

const NOMBRE: Readonly<Record<Lugar, string>> = { album: "Mi libro", personajes: "Personajes", sobres: "Sobres", artes: "Artes", tacticas: "Tácticas" };
const vuelta = (n: number, de: number) => de ? (n % de + de) % de : 0;
const disenosDe = (s: SobreAlv) => { const l = s.disenos.flatMap(d => { const src = portadaPrivada(`sobres/${s.id}-${d.id}.webp`); return src ? [{ nombre: d.nombre, src }] : []; }); return l.length ? l : [{ nombre: "ALV", src: srcArte(`tienda/sobre-${s.id}-alv.webp`) }]; };
const monedas = (n: number) => n.toLocaleString("es-MX");
const Moneda = () => <img src={arteHub("moneda")} width={160} height={160} alt="" />;
const claveDe = (c: Carta) => c.tipo === "comodin" ? "comodin:" + c.id : c.tipo === "monedas" ? "comodin:" + c.comodin : c.tipo === "personaje" || c.tipo === "coleccionable" ? claveCarta(c.tipo, c.id) : "";
const NIVEL: Readonly<Record<string, number>> = { rara: 1, epica: 2, legendaria: 3, unica: 3 };
const dibuja = (a: CartaAlbum, grande: boolean) => async () => (await frente(a, grande)).lz;
/** compra: habla el servidor · sobre: se inspecciona y se rasga · sale: caen las cartas · mesa: se revelan y se miran · va: viajan al libro. */
type Fase = "compra" | "sobre" | "sale" | "mesa" | "va";
interface Abierta { fase: Fase; cartas: { c: Carta; a: CartaAlbum }[]; res: Apertura | null; vistas: number[]; foco: number; quieta: boolean; arriba: number }

export function Tienda3D() {
  const t = useTienda(), { catalogo, estado: carga, reintentar } = useEstadoCatalogoV3();
  const lienzo = useRef<HTMLDivElement>(null), toca = useRef<HTMLDivElement>(null), cabeza = useRef<HTMLElement>(null), pie = useRef<HTMLElement | null>(null), E = useRef<Showroom | null>(null), A = useRef<Apertura3D | null>(null);
  const [listo, setListo] = useState(false), [sin3d, setSin3d] = useState(false), [lugar, setLugar] = useState<Lugar>("sobres"), [i, setI] = useState(1), [dis, setDis] = useState([0, 0, 0]), [per, setPer] = useState(0), [art, setArt] = useState(0), [tac, setTac] = useState(0), [info, setInfo] = useState(false), [ocupado, setOcupado] = useState(false), [ab, setAb] = useState<Abierta | null>(null);
  useEffect(() => { void cargarTienda(); }, []);

  const gente = useMemo(() => catalogo ? tarjetas(catalogo.catalogo) : [], [catalogo]), porId = useMemo(() => new Map(gente.map(x => [x.id, x])), [gente]);
  const lista = useMemo(() => armarAlbum(gente, t.cartas ?? {}, t.comodines), [gente, t.cartas, t.comodines]), album = useMemo(() => new Map(lista.map(c => [c.clave, c])), [lista]);
  const artes = useMemo(() => lista.filter(c => c.tipo === "coleccionable"), [lista]), tacticas = useMemo(() => COMODINES.flatMap(c => album.get("comodin:" + c.id) ?? []), [album]);
  const personajes = useMemo(() => lista.filter(c => c.tipo === "personaje").sort((a, b) => a.saga < b.saga ? -1 : a.saga > b.saga ? 1 : RAREZAS.indexOf(b.rareza) - RAREZAS.indexOf(a.rareza)), [lista]);
  const pozo = useMemo<Pozo>(() => ({ personaje: gente.map(({ id }) => ({ id, rareza: rarezaPersonaje(id) })), coleccionable: CARTAS_ESPECIALES }), [gente]);
  const s = SOBRES_ALV[i]!, disenos = disenosDe(s), diseno = disenos[dis[i]! % disenos.length]!;
  const fila = lugar === "personajes" ? personajes : lugar === "artes" ? artes : lugar === "tacticas" ? tacticas : [], cual = lugar === "personajes" ? per : lugar === "artes" ? art : tac, carta = fila[vuelta(cual, fila.length)];
  const copias = carta?.tipo === "comodin" ? t.comodines[carta.id] ?? 0 : 0, tope = carta ? carta.tipo === "comodin" ? copias >= TOPE_COMODIN : carta.mia : false;
  const precio = lugar === "sobres" ? s.precio : !carta ? 0 : t.demo ? PRECIO_CARTA[carta.rareza] : carta.tipo === "comodin" ? t.preciosReposicion[carta.id] ?? 0 : 0;
  const color = lugar === "sobres" ? s.color : carta ? COLOR_EDICION[carta.edicion] : "#ffd23f";
  const vende = t.activa && precio > 0 && !tope && lugar !== "album" && (lugar !== "sobres" || !!t.cartas && gente.length > 0), falta = precio - t.monedas;
  const faltan = useMemo(() => ({ personaje: personajes.filter(c => !c.mia).length, arte: artes.filter(c => !c.mia).length, tactica: tacticas.filter(c => !c.mia).length }), [personajes, artes, tacticas]);

  // ---------- Moverse ----------
  const vete = (l: Lugar) => { if (ab || ocupado || l === lugar) return; sonar("roce"); setInfo(false); setLugar(l); };
  const viaja = (d: number) => { const l = LUGARES[LUGARES.indexOf(lugar) + d]; if (l) vete(l); };
  const pon = (n: number) => { if (lugar === "personajes") setPer(n); else if (lugar === "artes") setArt(n); else setTac(n); };
  const pasa = (d: number) => { if (ocupado || lugar === "album") return; setInfo(false); sonar("tic"); if (lugar === "sobres") setI(x => vuelta(x + d, SOBRES_ALV.length)); else pon(vuelta(cual + d, fila.length)); };
  const giro = useRef(0);
  /** Arriba y abajo: otro diseño del sobre, otra saga, otra fila. */
  const salta = (d: number) => {
    if (ocupado || lugar === "album") return; setInfo(false);
    if (lugar === "sobres") { if (disenos.length < 2) return; sonar("voltear"); giro.current = d; setDis(l => l.map((x, k) => k === i ? vuelta(x + d, disenos.length) : x)); return; }
    if (!fila.length) return; sonar("hoja"); if (lugar === "tacticas") { pon(vuelta(cual + d * 11, fila.length)); return; } if (lugar === "artes") { pon(vuelta(cual + d * 4, fila.length)); return; }
    let n = cual; do n = vuelta(n + d, fila.length); while (fila[n]!.saga === carta!.saga && n !== cual); if (d < 0) while (n > 0 && fila[n - 1]!.saga === fila[n]!.saga) n--; pon(n);
  };
  const entra = () => { sonar("hoja"); ir("coleccion"); };
  const actua = () => { if (lugar === "album") entra(); else if (lugar === "sobres") { sonar("voltear"); const x = E.current?.sobres[i]; if (x) { x.giroMeta += Math.PI; E.current!.pide(); } } else if (lugar === "personajes" && E.current?.actua()) sonar("figura"); };

  // ---------- Comprar ----------
  const puede = () => { if (ocupado || !vende) return false; if (falta > 0) { sonar("error"); vibrar(60); const e = E.current; if (e) { e.temblor = .3; e.pide(); } aviso(`Te faltan ${monedas(falta)} monedas. Gánalas jugando.`); } return falta <= 0; };
  const compra = async (pregunta = false) => {
    if (!puede()) return; const e = E.current; if (!e) return; setOcupado(true); setInfo(false); let a: Apertura3D | null = null;
    const falla = (m: string) => { sonar("error"); aviso(m); a?.termina(); A.current = null; setAb(null); };
    try {
      const que = lugar === "sobres" ? s.nombre : carta!.nombre;
      if (pregunta && !await confirmar({ titulo: `¿Comprar ${que}?`, texto: `Cuesta ${monedas(precio)} monedas. Te quedan ${monedas(t.monedas - precio)}.`, si: "Comprar", no: "Ahora no" })) return;
      if (lugar !== "sobres") {
        const r = t.demo ? comprarCartaDemo(carta!.tipo, carta!.id, carta!.rareza) : await reponerComodin(carta!.id); if (r) { sonar("error"); aviso(r); return; }
        sonar("exito"); vibrar([40, 30, 80]); e.celebra(color); aviso(carta!.tipo === "personaje" ? `${que} ya es tuyo: está en tu libro y en el selector.` : `${que} ya está en tu libro.`); return;
      }
      sonar("tomar"); setAb({ fase: "compra", cartas: [], res: null, vistas: [], foco: 0, quieta: true, arriba: -1 }); a = A.current = new Apertura3D(e); a.empieza();
      const r = await abrirAlv(s.id, pozo).catch(() => "No se pudo abrir el sobre. Revisa tu conexión."); if (E.current !== e) return; if (typeof r === "string") { falla(r); return; }
      const cartas = r.cartas.flatMap(c => { const x = album.get(claveDe(c)); return x ? [{ c, a: x }] : []; });
      caras.current = Promise.all(cartas.map(async x => ({ lz: await dibuja(x.a, true)(), color: COLOR_EDICION[x.a.edicion], nivel: NIVEL[x.a.edicion] ?? 0 }))); caras.current.catch(() => {});
      setAb({ fase: "sobre", cartas, res: r, vistas: [], foco: 0, quieta: true, arriba: -1 });
    } catch { falla("No se pudo completar la compra. Revisa tu conexión."); } finally { setOcupado(false); }
  };
  const sostener = useSostener(() => void compra(), () => void compra(true), puede);

  // ---------- Abrir ----------
  const caras = useRef<Promise<CartaNueva[]> | null>(null), ahora = useRef(ab); ahora.current = ab;
  const cambia = (f: (x: Abierta) => Partial<Abierta>) => setAb(x => x && { ...x, ...f(x) });
  const rasgada = async () => {
    const a = A.current; if (!a || ahora.current?.fase !== "sobre") return; sonar("rasgar"); vibrar([30, 30, 60]); cambia(() => ({ fase: "sale" }));
    try { const l = await caras.current!; if (A.current !== a) return; a.prepara(l); a.reparte(() => { cambia(() => ({ fase: "mesa" })); a.marca(0); }); }
    catch { if (A.current !== a) return; aviso("No se pudieron dibujar las cartas, pero ya son tuyas."); a.termina(); A.current = null; setAb(null); }
  };
  const mira = (k: number, luego?: () => void) => {
    const a = A.current, x = ahora.current; if (!a || x?.fase !== "mesa" || !x.quieta) return;
    if (x.vistas.includes(k)) { a.levanta(k); cambia(() => ({ foco: k, arriba: a.arriba })); return; }
    cambia(() => ({ foco: k, quieta: false, arriba: -1 })); a.revela(k, () => { const y = ahora.current; if (!y) return; const vistas = [...y.vistas, k], n = y.cartas.length, sig = Array.from({ length: n }, (_, d) => (k + d + 1) % n).find(q => !vistas.includes(q)) ?? -1; setAb({ ...y, vistas, quieta: true, foco: sig < 0 ? k : sig }); a.marca(sig); if (luego && sig >= 0) window.setTimeout(luego, 120); });
  };
  const todas = () => { const x = ahora.current; if (x?.fase === "mesa" && x.quieta && x.vistas.length < x.cartas.length) mira(x.foco, todas); };
  const sigue = () => { const x = ahora.current, a = A.current; if (!x || !a) return; if (x.fase === "sobre") a.rasgaSola(() => void vivo.current.rasgada()); else if (x.fase === "mesa") mira(x.foco); };
  const enfoca = (d: number) => { const x = ahora.current, a = A.current; if (!x || !a) return; if (x.fase === "sobre") { sonar("tic"); a.gira(d * .9); return; } if (x.fase !== "mesa" || !x.quieta) return; sonar("tic"); a.baja(); const foco = vuelta(x.foco + d, x.cartas.length); a.marca(foco); cambia(() => ({ foco, arriba: -1 })); };
  const cierra = () => { sonar("tapa"); A.current?.termina(); A.current = null; setAb(null); };
  const alLibro = () => { const x = ahora.current, a = A.current; if (!x?.res || !a || x.fase !== "mesa" || !x.quieta) return; const n = mejorNueva(x.res.cartas, porId); cambia(() => ({ fase: "va" })); a.alLibro(() => { if (n) anotar("llega", { clave: n.clave }); ir("coleccion", n?.pagina); }); };
  const completa = !!ab && ab.vistas.length >= ab.cartas.length && ab.fase === "mesa";
  const sale = () => { if (!ab) return atras(); if (ab.arriba >= 0) { A.current?.baja(); cambia(() => ({ arriba: -1 })); } else if (completa) cierra(); else todas(); };

  // ---------- La escena ----------
  const vivo = useRef({ pasa, salta, sigue, enfoca, rasgada, ab }); vivo.current = { pasa, salta, sigue, enfoca, rasgada, ab };
  useEffect(() => {
    let si = true, quita = () => {};
    void abreShowroom(lienzo.current!).then(e => {
      if (!si) { e.cierra(); return; } E.current = e; quita = () => { E.current = null; A.current = null; setListo(false); e.cierra(); }; if (import.meta.env.DEV) Object.assign(window, { tiendaDev: e, aperturaDev: () => A.current });
      void e.piezas.reverso(srcArte("tienda/carta-reverso-alv-v2.webp")); for (const x of e.sobres) void e.piezas.dorso(x, srcArte("tienda/" + DORSO_SOBRE)); setListo(true);
    }).catch(err => { if (import.meta.env.DEV) console.error(err); if (si) setSin3d(true); });
    return () => { si = false; quita(); };
  }, []);
  useEffect(() => { if (listo) E.current?.ve(lugar); }, [listo, lugar]);
  useEffect(() => { if (listo) E.current?.elige(i); }, [listo, i]);
  const portadas = SOBRES_ALV.map((x, k) => { const l = disenosDe(x); return l[dis[k]! % l.length]!.src; }), cuales = portadas.join("|"); // las privadas llegan después
  useEffect(() => { if (!E.current || !listo) return; SOBRES_ALV.forEach((_, k) => { const q = E.current!.sobres[k]!; void E.current!.piezas.viste(q, portadas[k]!, k === i ? giro.current : 0).then(() => E.current?.pide()); }); giro.current = 0; }, [listo, cuales]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cada zona se llena al acercarse y la figura elegida se pide hasta que el dedo descansa.
  useEffect(() => {
    if (!E.current || !listo || !catalogo || !personajes.length) return; const l = personajes.map(a => ({ id: a.id, get plano() { const f = catalogo.catalogo.get(a.id)?.ficha; try { return f ? resolverFigura("mesa", deCatalogo(f), catalogo.catalogo, catalogo.piezas, catalogo.base ?? null) : null; } catch { return null; } }, carta: dibuja(a, false) }));
    const h = window.setTimeout(() => E.current?.ponGente(l, vuelta(per, l.length)), lugar === "personajes" ? 90 : 900); return () => clearTimeout(h);
  }, [listo, catalogo, per, lugar === "personajes", personajes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const pagina = Math.floor(art / 8);
  useEffect(() => { if (!E.current || !listo || !artes.length || lugar !== "artes" && !E.current) return; const l = artes.slice(pagina * 8, pagina * 8 + 8); E.current!.ponArtes(l.map(a => ({ clave: a.clave, carta: dibuja(a, false) })), art % 8); if (lugar === "artes") void E.current!.detalleArte(artes[art]!.clave, dibuja(artes[art]!, true)()); }, [listo, art, artes.length, lugar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!E.current || !listo || !tacticas.length || lugar !== "tacticas") return; void E.current!.ponTacticas(tacticas.map(a => dibuja(a, false)), tac); E.current!.eligeTactica(tac); E.current!.detalleTactica(tac, dibuja(tacticas[tac]!, true)()); }, [listo, tac, tacticas.length, lugar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { E.current?.abreLibro(lugar === "album" ? .35 : 0); }, [listo, lugar]);
  // Lo que tapan la cabecera y los mandos: la cámara acomoda lo demás.
  const mide = useCallback(() => {
    const e = E.current, p = pie.current, c = lienzo.current; if (!e || !c) return; const C = c.getBoundingClientRect(), r = p?.getBoundingClientRect(), arr = (cabeza.current?.getBoundingClientRect().bottom ?? C.top) - C.top, lado = !!r && r.left - C.left > C.width * .5;
    e.deja(lado ? { arr, aba: 10, izq: 0, der: C.right - r.left } : { arr, aba: r ? (C.bottom - r.top) * (C.width > 900 ? .62 : 1) : 20, izq: 0, der: 0 });
  }, []);
  useEffect(() => { if (!E.current || !listo) return; mide(); const o = new ResizeObserver(() => { mide(); A.current?.reacomoda(); }); if (pie.current) o.observe(pie.current); o.observe(lienzo.current!); return () => o.disconnect(); }, [listo, !ab, mide]); // eslint-disable-line react-hooks/exhaustive-deps

  // Flechas: eligen. Los demás botones son los de la pantalla (data-b) y los aprieta app/mando.ts.
  useEffect(() => {
    const flecha = (b: Boton) => { const v = vivo.current; if (juegoAbierto() || dialogo()) return false; const h = b === "izq" || b === "der", d = b === "izq" || b === "arr" ? -1 : 1; if (!h && b !== "arr" && b !== "aba") return false; if (v.ab) { if (h || v.ab.fase === "mesa") v.enfoca(d); else A.current?.voltea(); } else if (h) v.pasa(d); else v.salta(d); return true; };
    const suelta = tomarMando({ control: () => false, boton: flecha }), DE: Record<string, Boton> = { ArrowLeft: "izq", ArrowRight: "der", ArrowUp: "arr", ArrowDown: "aba" };
    const tecla = (e: KeyboardEvent) => { const b = DE[e.key]; if (!b || e.ctrlKey || e.altKey || e.metaKey || (e.target as HTMLElement).matches?.("input, textarea, select")) return; if (flecha(b)) { e.preventDefault(); e.stopPropagation(); } };
    addEventListener("keydown", tecla, true); return () => { suelta(); removeEventListener("keydown", tecla, true); };
  }, []);

  // ---------- Dedo y ratón ----------
  const dedo = useRef<{ id: number; x: number; y: number; ux: number; hecho: boolean; modo: "rasga" | "gira" | "libre" } | null>(null), rueda = useRef(0);
  const en = (e: { clientX: number; clientY: number }) => { const r = toca.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const alBajar = (e: React.PointerEvent) => {
    const v = E.current; if (!v || !e.isPrimary || e.button > 0) return; const p = en(e); let modo: "rasga" | "gira" | "libre" = "libre";
    if (ab?.fase === "sobre") { const q = v.sobres[v.k]!.p, arriba = v.enPantalla(q[0]!, q[1]! + v.altoSobre / 2 * q[6]!, q[2]!).y, abajo = v.enPantalla(q[0]!, q[1]! - v.altoSobre / 2 * q[6]!, q[2]!).y; modo = p.y < arriba + (abajo - arriba) * .24 ? "rasga" : "gira"; }
    dedo.current = { id: e.pointerId, ...p, ux: p.x, hecho: false, modo }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* puntero que ya no existe */ }
  };
  const alMover = (e: React.PointerEvent) => {
    const v = E.current, d = dedo.current, p = en(e); if (!v) return; if (e.pointerType === "mouse") { v.asoma(p.x / v.ancho * 2 - 1, p.y / v.alto * 2 - 1); if (!d) { const g = v.apunta(p.x, p.y); toca.current!.dataset.sobre = g && (!ab || ab.fase === "mesa") ? "si" : ab?.fase === "sobre" ? "gira" : ""; } }
    if (!d || d.id !== e.pointerId) return; const dx = p.x - d.x, dy = p.y - d.y;
    if (d.modo === "rasga") { if (Math.abs(dx) > 6) { if (!d.hecho) sonar("roce"); d.hecho = true; const q = Math.abs(dx) / (v.anchoSobre() * .85); A.current?.rasga(q > .82 ? 1 : q, () => void vivo.current.rasgada()); } return; }
    if (d.modo === "gira") { if (Math.abs(dx) > 5) d.hecho = true; A.current?.gira((p.x - d.ux) / v.anchoSobre() * 2.2); d.ux = p.x; return; }
    if (d.hecho) return; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) { d.hecho = true; if (!ab) pasa(dx < 0 ? 1 : -1); else enfoca(dx < 0 ? 1 : -1); } else if (!ab && Math.abs(dy) > 56) { d.hecho = true; salta(dy < 0 ? 1 : -1); }
  };
  const alSoltar = (e: React.PointerEvent) => {
    const v = E.current, a = A.current, d = dedo.current, p = en(e); dedo.current = null; if (!v || !d) return;
    if (d.modo === "rasga") { if (!d.hecho) { if (e.type !== "pointercancel") sigue(); } else if (a && a.rasgado < .8) a.rasga(0, () => {}); return; } if (e.type === "pointercancel") return;
    if (d.modo === "gira") { if (!d.hecho) { sonar("voltear"); a?.voltea(); } return; } if (d.hecho) return; const g = v.toca(p.x, p.y);
    if (ab) { if (ab.fase !== "mesa") return; if (g?.tipo === "carta") mira(g.k); else if (ab.arriba >= 0) { a?.baja(); cambia(() => ({ arriba: -1 })); } return; } if (!g) return;
    if (g.tipo === "lugar") { const l = LUGARES[g.k]!; if (l === lugar) actua(); else vete(l); return; }
    const k = g.tipo === "arte" ? pagina * 8 + g.k : g.k, antes = g.tipo === "sobre" ? i : cual; if (k === antes) { actua(); return; } sonar("tic"); setInfo(false); if (g.tipo === "sobre") setI(k); else pon(k);
  };
  const alRodar = (e: React.WheelEvent) => { rueda.current += e.deltaY + e.deltaX; if (Math.abs(rueda.current) < 60) return; if (ab) enfoca(Math.sign(rueda.current)); else pasa(Math.sign(rueda.current)); rueda.current = 0; };

  if (sin3d) return <Tienda />;
  const cuenta = (c: Carta) => c.tipo === "monedas" ? `+${c.cantidad} monedas` : c.tipo === "comodin" ? `Tienes ${t.comodines[c.id] ?? 1}` : "cantidad" in c && c.cantidad && c.cantidad > 1 ? `Repetida ×${c.cantidad}` : "¡Nueva!";
  const vista = ab && ab.fase === "mesa" && ab.vistas.includes(ab.arriba >= 0 ? ab.arriba : ab.foco) ? ab.cartas[ab.arriba >= 0 ? ab.arriba : ab.foco] : null, k = LUGARES.indexOf(lugar), extra = s.ranuras.length - 3;
  const estado = !carta ? "" : carta.tipo === "comodin" ? `Tienes ${copias} de ${TOPE_COMODIN}` : carta.mia ? "Ya está en tu libro" : carta.tipo === "personaje" && (esLibre(carta.id) || t.personajes.has(carta.id)) ? "Ya puedes jugar con esta figura. Te falta su carta." : carta.tipo === "personaje" ? "Te falta en el libro y en el selector" : "Te falta en el libro";
  return <Marco clase="cmz" fondo={<></>} fijo={
    <div className="cmz-caja t3" data-lugar={lugar} data-fase={ab?.fase} data-listo={listo || undefined} style={{ "--c": color } as CSSProperties}>
      <div ref={lienzo} className="cmz-lienzo" aria-hidden="true" />
      <div ref={toca} className="cmz-toca t3-toca" aria-hidden="true" onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} onPointerLeave={() => E.current?.asoma(0, 0)} onWheel={alRodar} />

      <header ref={cabeza} className="cmz-top">
        {ab ? <BotonAtras onClick={sale} disabled={ab.fase !== "mesa" || !ab.quieta}>{ab.arriba >= 0 ? "Bajarla" : completa ? "Tienda" : "Revelar todas"}</BotonAtras> : <BotonAtras onClick={sale} />}
        {!ab && <nav className="t3-lugares" aria-label="Zonas de la Tienda">
          <button type="button" data-b="l1" disabled={!k} onClick={() => viaja(-1)} aria-label="Zona anterior"><Gatillo b="l1" /></button>
          {LUGARES.map(x => <button key={x} type="button" className="t3-zona" aria-current={x === lugar || undefined} onClick={() => vete(x)}>{NOMBRE[x]}</button>)}
          <button type="button" data-b="r1" disabled={k === LUGARES.length - 1} onClick={() => viaja(1)} aria-label="Zona siguiente"><Gatillo b="r1" /></button>
        </nav>}
        <p className="t3-saldo" aria-label={`Tienes ${t.monedas} monedas`}><Moneda /><strong key={t.monedas}>{monedas(t.monedas)}</strong>{t.demo && <small>de prueba</small>}</p>
      </header>

      {!ab && <section ref={pie as React.RefObject<HTMLElement>} className="t3-hud" aria-label={NOMBRE[lugar]}>
        <div className="t3-izq">
        <div className="t3-dice" key={lugar + (lugar === "sobres" ? i : cual)} role="status">
          {lugar === "sobres" ? <><h1>{s.nombre}</h1><p>{s.ranuras.length} cartas: una de personaje, una de arte, una táctica{extra > 0 && ` y ${extra} ${extra > 1 ? "sorpresas" : "sorpresa"}`}</p></>
            : lugar === "album" ? <><h1>Mi libro</h1><p>Tienes {lista.length - faltan.personaje - faltan.arte - faltan.tactica} de {lista.length} cartas</p></>
            : carta ? <><small>{lugar === "personajes" ? `${nombreSaga(carta.saga)} · ` : ""}{NOMBRE_EDICION[carta.edicion]}</small><h1>{carta.nombre}</h1><p>{carta.tipo === "comodin" ? <>{carta.comodin.efecto} <b>{estado}</b></> : estado}</p></>
            : <><h1>{NOMBRE[lugar]}</h1><p>{carga === "sin-acceso" ? <button type="button" className="t3-otra" onClick={reintentar}>No se pudo cargar. Reintentar</button> : "Acomodando los estantes…"}</p></>}
        </div>
        {lugar !== "album" && <div className="t3-salto"><button type="button" data-ir="arr" onClick={() => salta(-1)} aria-label="Arriba"><i /></button><span>{lugar === "sobres" ? diseno.nombre : lugar === "personajes" ? carta ? nombreSaga(carta.saga) : "" : fila.length ? `${vuelta(cual, fila.length) + 1} de ${fila.length}` : ""}</span><button type="button" data-ir="aba" onClick={() => salta(1)} aria-label="Abajo"><i /></button></div>}
        </div>
        <div className="t3-acciones">
          {lugar === "album" ? <BotonMando b="x" grande onClick={entra}><b>Abrir mi libro</b></BotonMando>
            : <BotonMando b="x" grande className="t3-compra" disabled={!vende || ocupado} {...sostener} aria-label={vende ? `Comprar por ${precio} monedas. Déjalo presionado` : undefined}><b>{tope ? carta?.tipo === "comodin" ? "Tienes el máximo" : "Ya es tuya" : ocupado ? "Un momento…" : !t.activa ? "Cerrado por ahora" : !precio ? "Muy pronto" : "Comprar"}</b>{vende && <span className="t3-precio"><Moneda />{monedas(precio)}</span>}</BotonMando>}
          {lugar === "sobres" && <BotonMando b="t" onClick={() => { sonar("hoja"); setInfo(x => !x); }} aria-expanded={info}>{info ? "Cerrar" : "Qué puede salir"}</BotonMando>}
          {lugar === "personajes" && <BotonMando b="t" onClick={actua}>Ver poder</BotonMando>}
          {vende && <p className="t3-pista">{falta > 0 ? `Te faltan ${monedas(falta)} monedas` : "Déjalo presionado para comprar"}</p>}
        </div>
      </section>}
      {!ab && lugar !== "album" && <><button type="button" className="t3-lado izq" data-ir="izq" onClick={() => pasa(-1)} aria-label="Anterior"><i /></button><button type="button" className="t3-lado der" data-ir="der" onClick={() => pasa(1)} aria-label="Siguiente"><i /></button></>}
      {info && !ab && lugar === "sobres" && <aside className="t3-info" aria-label="Qué puede salir">
        <ul>{RAREZAS.map(r => <li key={r} style={{ "--c": COLOR_EDICION[r], "--p": s.pesos[r] / 100 } as CSSProperties}><span>{NOMBRE_RAREZA[r]}</span><i /><strong>{s.pesos[r].toLocaleString("es-MX", { maximumFractionDigits: 2 })} %</strong></li>)}</ul>
        <p>Es la probabilidad de cada carta.{s.asegura && ` Si ningún personaje o arte sale ${NOMBRE_RAREZA[s.asegura].toLowerCase()}${s.asegura === "epica" ? " o mejor" : ""}, una se cambia por una así.`}</p>
        <p>Te faltan <b>{faltan.personaje}</b> personajes, <b>{faltan.arte}</b> artes y <b>{faltan.tactica}</b> tácticas.</p>
        <p>Las repetidas se cambian en tu libro por {PAGO_REPETIDA.comun}, {PAGO_REPETIDA.rara}, {PAGO_REPETIDA.epica} o {PAGO_REPETIDA.legendaria} monedas. Con {TOPE_COMODIN} copias de una táctica, otra igual vale {MONEDAS_SI_TOPE}.</p></aside>}

      {ab && <footer ref={pie as React.RefObject<HTMLElement>} className="t3-hud t3-abre">
        {vista && <p className="t3-salio" key={vista.a.clave} role="status" style={{ "--c": COLOR_EDICION[vista.a.edicion] } as CSSProperties}><b>{vista.a.nombre}</b><span>{NOMBRE_EDICION[vista.a.edicion]} · {cuenta(vista.c)}</span></p>}
        {ab.fase === "sobre" && <p className="t3-pista">Arrástralo para girarlo. Desliza la orilla de arriba para rasgarlo.</p>}
        <div className="t3-acciones">
          {ab.fase === "sobre" && <><BotonMando b="x" grande onClick={sigue}><b>Rasgar</b></BotonMando><BotonMando b="t" onClick={() => { sonar("voltear"); A.current?.voltea(); }}>Voltear</BotonMando></>}
          {ab.fase === "mesa" && ab.quieta && !completa && <BotonMando b="x" grande onClick={sigue}><b>{ab.vistas.includes(ab.foco) ? "Ver de cerca" : "Revelar"}</b></BotonMando>}
          {completa && <><BotonMando b="x" grande onClick={alLibro}><b>Guardar en mi libro</b></BotonMando><BotonMando b="c" onClick={() => mira(ab.foco)}>{ab.arriba >= 0 ? "Bajarla" : "Ver de cerca"}</BotonMando><BotonMando b="t" onClick={cierra}>Otro sobre</BotonMando></>}
        </div>
      </footer>}
    </div>}>{null}</Marco>;
}
