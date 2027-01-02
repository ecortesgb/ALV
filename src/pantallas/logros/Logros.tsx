// Logros «galería de arte» (encargo 2027-01-01): cada logro es un cuadro; se camina con las flechas o el dedo y se cambia de sala con L1/R1.
// Aquí vive dónde estás y lo que se lee; la escena es galeria3d.ts (sin WebGL, GaleriaPlana) y qué cuelga en cada sala, salas.ts.
// Datos: mi_progreso_logros (042) y mis_objetivos (043). Los logros no dan XP (D0); los objetivos sí, dentro del tope diario.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Dedo } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { refrescarSesion, useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { RAREZA_TEXTO } from "../../content/logros";
import { cargarTres } from "../../foro/Foro";
import { useTaparPared } from "../../foro/tapada";
import { destacarLogro, miProgresoLogros, misObjetivos, reclamarObjetivo, usarTitulo, type FilaLogro, type Objetivo } from "../../servicios/logros";
import { BotonMando, Ficha, Gatillo } from "../azotea/Mando";
import { atras as regresar } from "../../app/rutas";
import { aviso } from "../comun";
import { SeccionMenu } from "../SeccionMenu";
import { fecha, pintarCuadro, textoPlaca } from "./cuadros";
import type { Galeria, Rect } from "./galeria3d";
import { Insignia } from "./Insignia";
import { armarSalas, caminar, descubierto, parte, porDescubrir, salaDe, type Pieza, type SalaLogros } from "./salas";
export { Insignia } from "./Insignia";

type Vista = "galeria" | "plano" | "obra" | "titulo";
const restante = (iso: string) => {
  const ms = Math.max(0, Date.parse(iso) - Date.now()), d = Math.floor(ms / 86400e3), h = Math.floor((ms % 86400e3) / 3600e3), m = Math.floor((ms % 3600e3) / 60e3);
  return d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
};

export function Logros() {
  const s = useSesion();
  const [lista, setLista] = useState<FilaLogro[] | null | undefined>(undefined);
  const [objetivos, setObjetivos] = useState<Objetivo[] | null | undefined>(undefined);
  const [nuevos, setNuevos] = useState<ReadonlySet<string>>(new Set());
  const [donde, setDonde] = useState<{ sala: string; pieza: number }>({ sala: "obra", pieza: 0 });
  const [cerca, setCerca] = useState(false);
  const [vista, setVista] = useState<Vista>("galeria");
  const [cobrando, setCobrando] = useState(false);
  const entro = useRef(false);

  const cargar = useCallback(async () => { setLista(await miProgresoLogros()); }, []);
  const cargarObjetivos = useCallback(async () => { setObjetivos(await misObjetivos()); }, []);
  useEffect(() => { entro.current = false; void cargar(); void cargarObjetivos(); }, [s.uid, cargar, cargarObjetivos]);

  const salas = useMemo(() => armarSalas(lista ?? [], objetivos ?? null), [lista, objetivos]);
  const ganados = useMemo(() => (lista ?? []).filter(l => l.ganado).sort((a, b) => b.ganado!.localeCompare(a.ganado!) || a.orden - b.orden), [lista]);
  const destacados = ganados.filter(l => l.destacado);
  const i = Math.max(0, salas.findIndex(x => x.id === donde.sala)), sala = salas[i]!, k = Math.min(donde.pieza, sala.piezas.length - 1), pieza = sala.piezas[k]!;
  const listo = !!lista && objetivos !== undefined;

  // Al entrar: si ganaste algo desde la última vez, la visita empieza frente a ese cuadro, todavía tapado.
  useEffect(() => {
    if (!listo || entro.current) return; entro.current = true;
    const n = porDescubrir(s.uid, lista!);
    if (!n.length) { if (ganados.length && !destacados.length) setDonde({ sala: "coleccion", pieza: 0 }); return; } // sin destacados, mejor recibir con lo ganado que con lienzos vacíos
    const ss = armarSalas(lista!, objetivos ?? null), j = salaDe(ss, n[0]!); setNuevos(new Set(n));
    if (j >= 0) setDonde({ sala: ss[j]!.id, pieza: ss[j]!.piezas.findIndex(p => p.id === n[0]) });
  }, [listo, lista, objetivos, s.uid]);

  const irA = (a: { sala: number; pieza: number }, suena = true) => {
    const q = salas[a.sala]; if (!q || (a.sala === i && a.pieza === k)) return;
    if (suena) sonar(a.sala === i ? "paso" : q.maestra ? "rara" : "hoja");
    setDonde({ sala: q.id, pieza: a.pieza });
  };
  const paso = (d: 1 | -1) => irA(caminar(salas, i, k, d));
  const otraSala = (d: 1 | -1) => irA({ sala: (i + d + salas.length) % salas.length, pieza: 0 });
  const acercar = (si: boolean) => { if (si !== cerca) { sonar(si ? "carta" : "tapa"); setCerca(si); } };
  const abrir = (v: Vista) => { sonar("hoja"); setVista(v); };

  const destacar = async (l: FilaLogro, si: boolean) => {
    if (si && destacados.length >= 3) { aviso("Ya tienes 3 destacados. Quita uno primero."); return; }
    if (await destacarLogro(l.clave, si) == null) { aviso("No se pudo. Intenta de nuevo."); return; }
    aviso(si ? `«${l.nombre}» destacado en tu perfil.` : "Lo quitaste de tus destacados.");
    if (vista === "obra") { setVista("galeria"); setCerca(false); setDonde({ sala: "obra", pieza: Math.min(2, destacados.length) }); }
    void cargar();
  };
  const ponerTitulo = async (c: string | null) => {
    if (!await usarTitulo(c)) { aviso("No se pudo cambiar."); return; }
    aviso(c ? "Título puesto." : "Quitaste tu título."); setVista("galeria"); setCerca(false); void cargar();
  };
  const cobrar = async (o: Objetivo) => {
    setCobrando(true); const xp = await reclamarObjetivo(o.clave); setCobrando(false);
    if (xp == null) { aviso("No se pudo cobrar. Intenta de nuevo."); return; }
    dispatchEvent(new CustomEvent("alv-logro", { detail: { tipo: "objetivo", nombre: o.nombre, rareza: "rara", recompensa: xp > 0 ? `+${xp} XP` : "Ya llegaste al tope de XP de hoy" } }));
    setCerca(false); setDonde({ sala: "siguiente", pieza: 0 }); void refrescarSesion(); void cargarObjetivos();
  };

  // El logro nuevo se descubre cuando llegas a él, después de que la cámara se detiene.
  const g3 = useRef<Galeria | null>(null), espera = listo && vista === "galeria" && pieza.tipo === "logro" && nuevos.has(pieza.id) && ["logros", "juego", "ocultos"].includes(sala.tipo) ? pieza.l : null;
  useEffect(() => {
    if (!espera) return;
    const a = window.setTimeout(() => {
      g3.current?.destapa(espera.clave); descubierto(s.uid, espera.clave);
      sonar(espera.rareza === "legendaria" ? "logroLegendario" : espera.rareza === "epica" ? "epica" : "logro");
    }, movimientoReducido() ? 250 : 1150);
    const b = window.setTimeout(() => setNuevos(n => new Set([...n].filter(c => c !== espera.clave))), movimientoReducido() ? 300 : 2300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [espera?.clave, s.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dónde queda libre la pantalla: la cámara centra ahí el cuadro.
  const zona = useRef<HTMLDivElement>(null), ficha = useRef<HTMLElement>(null), [hueco, setHueco] = useState<Rect>({ x: 0, y: 0, w: 1, h: 1 });
  useLayoutEffect(() => {
    const z = zona.current; if (!z) return;
    const medir = () => {
      const a = z.getBoundingClientRect(), f = ficha.current?.getBoundingClientRect(), r = { x: a.left, y: a.top, w: a.width, h: a.height };
      if (f && f.width) { if (innerWidth >= 700) r.w = Math.max(160, f.left - a.left); else r.h = Math.max(120, f.top - a.top); }
      setHueco(v => (v.x === r.x && v.y === r.y && v.w === r.w && v.h === r.h ? v : r));
    };
    medir(); const ro = new ResizeObserver(medir); ro.observe(z); if (ficha.current) ro.observe(ficha.current); addEventListener("resize", medir);
    return () => { ro.disconnect(); removeEventListener("resize", medir); };
  }, [cerca, vista, listo, pieza.id]);

  // Dedo o ratón sobre la pared: jalar camina; tocar elige, y tocar el elegido acerca.
  const toque = useRef<{ x: number; y: number; t: number } | null>(null);
  const baja = (e: Dedo) => { if (!e.isPrimary || e.button > 0) return; toque.current = { x: e.clientX, y: e.clientY, t: e.timeStamp }; e.currentTarget.setPointerCapture(e.pointerId); };
  const mueve = (e: Dedo) => { const a = toque.current; if (a) g3.current?.jala(e.clientX - a.x); };
  const sube = (e: Dedo) => {
    const a = toque.current; toque.current = null; if (!a) return;
    const dx = e.clientX - a.x, rapido = Math.abs(dx) / Math.max(1, e.timeStamp - a.t) > .45; g3.current?.jala(0);
    if (Math.abs(dx) > (rapido ? 24 : 70)) { paso(dx < 0 ? 1 : -1); return; }
    if (Math.hypot(dx, e.clientY - a.y) > 10) return;
    const c = g3.current?.toca(e.clientX, e.clientY); if (!g3.current) { acercar(!cerca); return; }
    if (!c) { acercar(false); return; }
    if (c.sala === i && c.pieza === k) acercar(!cerca); else irA(c);
  };

  const alAtras = () => { if (vista !== "galeria") { sonar("tapa"); setVista("galeria"); } else if (cerca) acercar(false); else regresar(); };
  const total = lista && (
    <div className="lg-total" role="img" aria-label={`${ganados.length} de ${lista.length} logros`}>
      <b>{ganados.length}</b><small>/ {lista.length}</small>
      <span className="lg-barra"><i style={{ width: `${Math.round(100 * parte(ganados.length, lista.length))}%` }} /></span>
    </div>
  );
  const enGaleria = listo && vista === "galeria", txt = textoPlaca(pieza, nuevos.has(pieza.id));

  return (
    <SeccionMenu clase={`lg${vista !== "galeria" ? " lg-tapada" : ""}`} activa="logros" titulo="Tu galería" alAtras={alAtras} extra={total}
      detras={listo && <Escena salas={salas} nuevos={nuevos} sala={i} pieza={k} cerca={cerca} hueco={hueco} ref3={g3} />}
      subs={enGaleria && (
        <div className={"lg-sala" + (sala.maestra ? " maestra" : "")} role="group" aria-label="Salas">
          <button type="button" className="lg-paso" data-b="l1" onClick={() => otraSala(-1)} aria-label="Sala anterior"><Gatillo b="l1" /></button>
          <button type="button" className="lg-letrero" data-b="t" onClick={() => abrir("plano")} aria-label={`${sala.nombre}, ${sala.cuenta}. Ver todas las salas`}><Ficha b="t" /><b>{sala.nombre}</b><small>{sala.cuenta}</small></button>
          <button type="button" className="lg-paso" data-b="r1" onClick={() => otraSala(1)} aria-label="Sala siguiente"><Gatillo b="r1" /></button>
        </div>
      )}>
      {lista === undefined || lista && objetivos === undefined ? <p className="sm-aviso" role="status">Abriendo la galería…</p>
        : lista === null ? <p className="sm-aviso" role="status">No se pudo leer tu colección. Revisa tu conexión.</p>
        : vista === "plano" ? <Plano salas={salas} aqui={i} nuevos={nuevos} alIr={n => { irA({ sala: n, pieza: 0 }); setCerca(false); setVista("galeria"); }} />
        : vista === "obra" ? <Elegir titulo="Elige un logro para tu obra" logros={ganados} marcado={l => l.destacado} alElegir={l => void destacar(l, !l.destacado)} />
        : vista === "titulo" ? <Elegir titulo="Elige tu título" nota="Sale bajo tu apodo en el Ranking y tu marco toma el color de su rareza." logros={ganados} marcado={l => !!l.en_uso} alElegir={l => void ponerTitulo(l.clave)} alQuitar={() => void ponerTitulo(null)} />
        : <div className={"lg-piso" + (cerca ? " cerca" : "")}>
            <div ref={zona} className="lg-zona" onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={() => { toque.current = null; g3.current?.jala(0); }} />
            {objetivos === null && sala.tipo === "siguiente" && !cerca && <p className="lg-falla" role="status">No se pudieron leer tus objetivos.</p>}
            {cerca && <FichaPieza key={pieza.id} ref_={ficha} p={pieza} cobrando={cobrando} sinNada={!ganados.length} alDestacar={destacar} alCobrar={o => void cobrar(o)} alAbrir={abrir} />}
            <div className="lg-pie">
              <button type="button" className="lg-flecha" data-ir="izq" disabled={i === 0 && k === 0} onClick={() => paso(-1)} aria-label="Cuadro anterior">‹</button>
              {cerca ? <span className="lg-cual" aria-hidden="true">{k + 1} / {sala.piezas.length}</span>
                : <BotonMando b="x" grande onClick={() => acercar(true)}>Ver de cerca</BotonMando>}
              <button type="button" className="lg-flecha" data-ir="der" disabled={i === salas.length - 1 && k === sala.piezas.length - 1} onClick={() => paso(1)} aria-label="Cuadro siguiente">›</button>
            </div>
            <p className="lg-voz" role="status">{`${txt.nombre}. ${txt.abajo}. Cuadro ${k + 1} de ${sala.piezas.length}.`}</p>
          </div>}
    </SeccionMenu>
  );
}

/** Lo que dice el cuadro de cerca: qué pide, cuánto falta, qué da y su única acción. */
function FichaPieza({ p, ref_, cobrando, sinNada, alDestacar, alCobrar, alAbrir }: { p: Pieza; ref_: React.RefObject<HTMLElement>; cobrando: boolean; sinNada: boolean; alDestacar: (l: FilaLogro, si: boolean) => void; alCobrar: (o: Objetivo) => void; alAbrir: (v: Vista) => void }) {
  const barra = (va: number, meta: number) => <div className="lg-avance grande"><span className="lg-barra"><i style={{ width: `${Math.round(100 * parte(va, meta))}%` }} /></span><small>{va} de {meta}</small></div>;
  const caja = (rareza: string, etiqueta: string, titulo: string, dentro: React.ReactNode, boton?: React.ReactNode) => (
    <section ref={ref_} className={`lg-ficha r-${rareza}`} aria-label={titulo}><span className={`lg-rareza r-${rareza}`}>{etiqueta}</span><h2>{titulo}</h2>{dentro}{boton && <div className="lg-botones">{boton}</div>}</section>
  );
  if (p.tipo === "logro") {
    const { l } = p, falta = l.meta - l.va;
    return caja(l.rareza, RAREZA_TEXTO[l.rareza], l.nombre ?? "Logro secreto", <>
      <p>{l.descripcion ?? `Pista: ${l.pista ?? "descúbrelo jugando."}`}</p>
      {l.ganado ? <p className="lg-ganado">Ganado el {fecha(l.ganado)}</p> : <>{barra(l.va, l.meta)}{l.nombre && l.meta > 1 && <p className="lg-falta">Te {falta === 1 ? "falta" : "faltan"} {falta}</p>}</>}
      <p className="lg-premio">Recompensa: <b>{l.recompensa ?? "Insignia"}</b></p></>,
      l.ganado && <BotonMando b="x" grande onClick={() => alDestacar(l, !l.destacado)}>{l.destacado ? "Quitar" : "Destacar"}</BotonMando>);
  }
  if (p.tipo === "objetivo") {
    const { o } = p, listo = o.va >= o.meta;
    return caja(listo ? "legendaria" : "rara", o.periodo === "dia" ? "Objetivo de hoy" : "Objetivo de la semana", o.nombre, <>
      {barra(o.va, o.meta)}<p className="lg-premio">Da <b>+{o.xp} XP</b> · se renueva en {restante(o.termina)}</p>
      <p>La XP de los objetivos cuenta dentro del tope de 600 XP al día. Completar 10 te da el logro «Constante».</p></>,
      o.reclamado ? <span className="lg-obj-ok">Cobrado</span> : listo && <BotonMando b="x" grande disabled={cobrando} onClick={() => alCobrar(o)}>{cobrando ? "Cobrando…" : `Cobrar +${o.xp} XP`}</BotonMando>);
  }
  if (p.tipo === "insignia") return caja(p.rareza, "Insignia", RAREZA_TEXTO[p.rareza], <>
    {barra(p.hay, p.de)}<p>Cada logro te da su insignia para tu galería y tu perfil, con el marco de su rareza.</p>
    <p>Los logros no dan XP: la XP sale de jugar. Poses y efectos de entrada llegan en las siguientes etapas.</p>
    {sinNada && <p>Todavía no tienes insignias. Termina tu primera partida y gana «Primeros pasos».</p>}</>);
  const primero = <p>Gana tu primer logro: termina una partida y llévate «Primeros pasos».</p>;
  if (p.tipo === "titulo") return caja(p.l?.rareza ?? "comun", "Tu título y marco", p.l?.nombre ?? "Sin título", sinNada ? primero : <p>El nombre de un logro ganado sale bajo tu apodo en el Ranking y tu marco toma el color de su rareza.</p>, !sinNada && <BotonMando b="x" grande onClick={() => alAbrir("titulo")}>{p.l ? "Cambiar título" : "Elegir título"}</BotonMando>);
  return caja("comun", `Destacado ${p.n} de 3`, "Lienzo libre", sinNada ? primero : <p>Cuelga aquí un logro ganado: tus tres destacados se ven en tu perfil.</p>, !sinNada && <BotonMando b="x" grande onClick={() => alAbrir("obra")}>Elegir logro</BotonMando>);
}

/** Todas las salas a la vista, para ir directo. */
function Plano({ salas, aqui, nuevos, alIr }: { salas: SalaLogros[]; aqui: number; nuevos: ReadonlySet<string>; alIr: (n: number) => void }) {
  return (
    <Hojas clase="lg-plano" etiqueta="Salas de la galería" de={{ ancho: 15, alto: 14 }} inicio={aqui}>
      {salas.map((q, n) => (
        <button key={q.id} type="button" className={"lg-puerta" + (q.maestra ? " maestra" : "") + (n === aqui ? " aqui" : "")} data-primero={n === aqui ? "" : undefined} aria-current={n === aqui ? "true" : undefined} onClick={() => alIr(n)}>
          <Muestra q={q} /><b>{q.nombre}</b><small>{q.maestra ? "Completado" : q.cuenta}</small>
          <span className="lg-barra"><i style={{ width: `${Math.round(100 * parte(q.hay, q.de))}%` }} /></span>
          {q.piezas.some(p => nuevos.has(p.id)) && q.tipo !== "obra" && <em className="lg-nuevo">Nuevo</em>}
        </button>
      ))}
    </Hojas>
  );
}

/** El cuadro que anuncia la sala: el primero ganado o, si no hay, el primero en penumbra. */
function Muestra({ q }: { q: SalaLogros }) {
  const ls = q.piezas.flatMap(p => (p.tipo === "logro" && p.l.nombre ? [p.l] : [])), l = ls.find(x => x.ganado) ?? ls[0];
  return l ? <Insignia l={l} /> : null;
}

function Elegir({ titulo, nota, logros, marcado, alElegir, alQuitar }: { titulo: string; nota?: string; logros: FilaLogro[]; marcado: (l: FilaLogro) => boolean; alElegir: (l: FilaLogro) => void; alQuitar?: () => void }) {
  const hay = logros.some(marcado);
  return (
    <Hojas clase="lg-elegir" etiqueta={titulo} titulo={titulo} nota={nota} de={{ ancho: 12, alto: 9 }}>
      {alQuitar && <button key="sin" type="button" className={"lg-carta" + (!hay ? " si" : "")} aria-pressed={!hay} data-primero="" onClick={alQuitar}><span className="lg-hueco" /><b>Sin título</b></button>}
      {logros.map((l, n) => <button key={l.clave} type="button" className={`lg-carta ganado r-${l.rareza}` + (marcado(l) ? " si" : "")} aria-pressed={marcado(l)} data-primero={!alQuitar && !n ? "" : undefined} onClick={() => alElegir(l)}>
        <Insignia l={l} /><b>{l.nombre}</b>{marcado(l) && <em className="lg-estrella" aria-hidden="true">★</em>}</button>)}
    </Hojas>
  );
}

/** Rejilla por páginas que se deslizan: nada se recorre hacia abajo. */
function Hojas({ clase, etiqueta, titulo, nota, de, inicio = 0, children }: { clase: string; etiqueta: string; titulo?: string; nota?: string; de: { ancho: number; alto: number }; inicio?: number; children: React.ReactNode }) {
  const [ancho, setAncho] = useState(innerWidth >= 700), todos = ([children].flat(3) as React.ReactNode[]).filter(Boolean), n = ancho ? de.ancho : de.alto, hojas = Math.max(1, Math.ceil(todos.length / n));
  const caja = useRef<HTMLDivElement>(null), [hoja, setHoja] = useState(Math.min(hojas - 1, Math.floor(inicio / n)));
  useEffect(() => { const f = () => setAncho(innerWidth >= 700); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const pasar = (d: number, suave = !movimientoReducido()) => { const c = caja.current, h = Math.max(0, Math.min(hojas - 1, hoja + d)); if (!c) return; setHoja(h); c.scrollTo({ left: h * c.clientWidth, behavior: suave ? "smooth" : "auto" }); if (d) { sonar("hoja"); c.children[h]?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); } };
  useEffect(() => { pasar(0, false); caja.current?.querySelector<HTMLElement>("[data-primero]")?.focus({ preventScroll: true }); }, [ancho]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className={`lg-panel ${clase}`} aria-label={etiqueta}>
      {titulo && <h2 className="lg-panel-tit">{titulo}</h2>}{nota && <p className="lg-panel-nota">{nota}</p>}
      <div ref={caja} className="lg-hojas" data-hojas="" onScroll={e => { const c = e.currentTarget; setHoja(Math.round(c.scrollLeft / Math.max(1, c.clientWidth))); }}>
        {Array.from({ length: hojas }, (_, h) => <div key={h} className="lg-hoja" style={{ "--n": n } as CSSProperties} {...(h !== hoja ? { inert: "" } : {})}>{todos.slice(h * n, h * n + n)}</div>)}
      </div>
      {hojas > 1 && <div className="lg-pie">
        <button type="button" className="lg-flecha" data-b="l1" data-orilla="izq" disabled={hoja === 0} onClick={() => pasar(-1)} aria-label="Página anterior">‹</button>
        <span className="lg-cual">{hoja + 1} / {hojas}</span>
        <button type="button" className="lg-flecha" data-b="r1" data-orilla="der" disabled={hoja === hojas - 1} onClick={() => pasar(1)} aria-label="Página siguiente">›</button>
      </div>}
    </section>
  );
}

/** Monta la escena 3D una sola vez y le pasa dónde estás. Si no hay tarjeta gráfica, el mismo recorrido en plano. */
function Escena({ salas, nuevos, sala, pieza, cerca, hueco, ref3 }: { salas: SalaLogros[]; nuevos: ReadonlySet<string>; sala: number; pieza: number; cerca: boolean; hueco: Rect; ref3: React.MutableRefObject<Galeria | null> }) {
  const caja = useRef<HTMLDivElement>(null), [estado, setEstado] = useState<"abre" | "lista" | "plana">("abre"), [vez, setVez] = useState(0);
  useTaparPared(estado === "lista");
  useEffect(() => {
    let g: Galeria | null = null, fuera = false;
    void (async () => {
      try {
        const [T, m] = await Promise.all([cargarTres(), import("./galeria3d"), document.fonts.load(`italic 800 40px "Barlow Condensed"`)]);
        if (fuera || !caja.current) return;
        g = m.crearGaleria(T, caja.current, { quieto: movimientoReducido, chico: Math.min(innerWidth, innerHeight) < 600, alPerder: () => { g?.fin(); g = ref3.current = null; setEstado("plana"); } });
        ref3.current = g; setVez(1); setEstado("lista");
      } catch (e) { console.error("galería 3D", e); if (!fuera) { g?.fin(); g = ref3.current = null; setEstado("plana"); } }
    })();
    return () => { fuera = true; g?.fin(); g = ref3.current = null; };
  }, [ref3]);
  useEffect(() => { ref3.current?.salas(salas, nuevos); }, [salas, vez, ref3]); // eslint-disable-line react-hooks/exhaustive-deps -- la manta que ya cayó no obliga a colgar todo de nuevo
  useEffect(() => { if (hueco.w > 1) ref3.current?.mira(sala, pieza, cerca, hueco); }, [salas, sala, pieza, cerca, hueco, vez, ref3]);
  return <div className={`lg-escena ${estado}`} aria-hidden="true"><div ref={caja} className="lg-lienzo" />{estado === "plana" && <GaleriaPlana q={salas[sala]!} k={pieza} nuevos={nuevos} hueco={hueco} cerca={cerca} />}</div>;
}

/** Sin WebGL: la misma pared con los mismos cuadros, en plano. */
function GaleriaPlana({ q, k, nuevos, hueco, cerca }: { q: SalaLogros; k: number; nuevos: ReadonlySet<string>; hueco: Rect; cerca: boolean }) {
  return <div className={"lg-plana" + (q.maestra ? " maestra" : "") + (cerca ? " cerca" : "")} style={{ left: hueco.x, top: hueco.y, width: hueco.w, height: hueco.h, "--k": k } as CSSProperties}>
    {q.piezas.map((p, n) => { const t = textoPlaca(p, nuevos.has(p.id)); return <div key={p.id} className={"lg-cuadro" + (n === k ? " aqui" : "")} style={{ "--n": n } as CSSProperties}><Lienzo p={p} oro={q.maestra} />{!cerca && <p><b>{t.nombre}</b><small>{t.abajo}</small></p>}</div>; })}
  </div>;
}
function Lienzo({ p, oro }: { p: Pieza; oro: boolean }) {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const x = c.current?.getContext("2d"); if (x) void pintarCuadro(x, 320, p); }, [p]);
  const r = oro ? "legendaria" : p.tipo === "logro" && p.l.ganado ? p.l.rareza : p.tipo === "insignia" && p.hay ? p.rareza : null;
  return <canvas ref={c} width={320} height={320} className={r ? `r-${r}` : ""} />;
}
