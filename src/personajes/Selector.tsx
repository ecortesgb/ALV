// Elegir personaje (Elías, 27 dic 2026: «deberían salir dentro del mismo sus trajes o variaciones y su vista previa o tarjeta»).
// Una sola pantalla: sagas (con sus subsagas) a la izquierda, la figura al centro y a la derecha el mazo: una carta por personaje,
// una sobre otra, y abajo sus variantes y estilos (31 dic 2026). Cada cosa tiene su botón: ◄ ► personaje, ▲ ▼ variante o estilo, L1/R1
// subsaga (seguidas), L2/R2 saga, palanca derecha gira la figura (de lado) o voltea la carta (arriba y abajo), □ un reciente, △ buscar,
// ✕ sostenido elige. Sin gestos: cada personaje trae los suyos. El taller por piezas (Constructor.tsx) queda archivado.
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { reintentarFoto } from "../app/portadas";
import { sonar } from "../app/sonido";
import { Icono } from "../ds";
import { foroMenu, tenirPared } from "../foro/ForoMenu";
import { BotonAtras, BotonMando, Ficha, Gatillo } from "../pantallas/azotea/Mando";
import { CartaOculta, CartaPersonaje, etiquetaRareza } from "../pantallas/CartaPersonaje";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { RuedaAnimaciones, type Accion } from "../pantallas/gestos/RuedaFigura";
import { LogoSeccion } from "../pantallas/Sagas";
import { rarezaPersonaje } from "../content/personajesTienda";
import { DONANTES_FUERA } from "./cabezas";
import { ASPECTO_SAGA, nombreSaga, porPersonaje, tarjetas, type Tarjeta } from "./galeriaDatos";
import { figurasDe, lugarDe, porPrincipal, type Principal } from "./variantes";
import { ir } from "../app/rutas";
import { cartaDe, esOtroEstilo, resolverFigura, type CatalogoV3 } from "./integracion";
import { useLugarFigura } from "./lugarFigura";
import { sinMovimientos } from "./movimientos";
import type { FiguraV3, Id, Plano } from "./tipos";
import { Vista3D } from "./Vista3D";
import { useSostener } from "../pantallas/azotea/sostener";
import { BuscarMazo, ROLES } from "./BuscarMazo";
import { Mazo, type CartaMazo } from "./Mazo";
import { CATEGORIAS } from "../content/categoriasPersonajes";
import { NOMBRE_RAREZA } from "../content/rarezas";
import { conSegmentos, cuantos, cumple, figuraPara, filtrarMazo, sinSegmentos, type FiltroMazo } from "./mazoDatos";
import { Marca } from "./Sello";
import { COLOR2_SAGA, subsagaDe, subsagasCon } from "./subsagas";
import "../pantallas/azotea/azotea.css";
import "../pantallas/seccion.css";
import "./constructor.css";
import "./selector.css";

/** Lo que el visor 3D tiene que enseñar; null = el editor está cerrado. */
export interface EstadoVisor {
  plano: Plano | null; foto: string | null; cerca: boolean; oculto: boolean;
  momento: { cual: string; n: number } | null; giro: { n: number; cuanto: number } | null; orden: { n: number; msg: Record<string, unknown> } | null;
}
/** Visor puesto por quien usa el Selector (así el 3D no se vuelve a cargar al entrar y salir). `espejo` recibe --fx, --fy, --fh. */
export interface VisorAfuera { espejo: RefObject<HTMLDivElement>; poner: (e: EstadoVisor | null) => void }
/** La escena del editor: cuadro de cerca y de frente. */
export const urlVisor = (escenaUrl: string) => escenaUrl + (escenaUrl.includes("?") ? "&" : "?") + "cerca=1&frente=10";
/** Los últimos personajes usados en este aparato. */
const RECIENTES = "alv-personajes-recientes";
const leerRecientes = (): Id[] => {
  try { const x = JSON.parse(localStorage.getItem(RECIENTES) ?? "[]"); return Array.isArray(x) ? x.filter((i): i is string => typeof i === "string" && /^[a-z0-9][a-z0-9-]{1,59}$/.test(i)).slice(0, 5) : []; } catch { return []; }
};
const anotarReciente = (id: Id) => { try { localStorage.setItem(RECIENTES, JSON.stringify([id, ...leerRecientes().filter(x => x !== id)].slice(0, 5))); } catch { /* sin almacenamiento */ } };

export interface SelectorProps {
  visor?: VisorAfuera;
  catalogo: CatalogoV3;
  inicial: FiguraV3;
  escenaUrl: string;
  /** true: detrás está la pared del menú y la figura se para en su columna. false (sobre el lobby): trae su propio fondo. */
  pared?: boolean;
  puedeUsar?: (id: string) => boolean;
  /** Comprar ahí mismo un traje bloqueado. Sin esto, el candado solo avisa. */
  alComprar?: (personaje: string, nombre: string) => void;
  onGuardar: (figura: FiguraV3) => void;
  onSalir: () => void;
}

const Trazo = ({ d }: { d: string }) => <svg className="pz-trazo" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const en = <T,>(l: readonly T[], i: number) => l[(i + l.length) % l.length]!;

export function Selector({ catalogo, inicial, escenaUrl, pared = false, puedeUsar = () => true, alComprar, onGuardar, onSalir, visor }: SelectorProps) {
  const gente = useMemo(() => porPersonaje(tarjetas(catalogo.catalogo).filter(t => (t.familia === "minifig" || t.familia === "bigfig") && !DONANTES_FUERA.has(t.id))), [catalogo]);
  const sagas = useMemo(() => [...new Set(gente.map(p => p.cara.saga))], [gente]);
  const deInicio = inicial.origen.tipo === "catalogo" ? inicial.origen.personaje : null;
  /** El traje que se está viendo: de él salen el personaje, el equipo y la saga. */
  const [id, setId] = useState<Id>(() => (gente.some(p => p.trajes.some(x => x.t.id === deInicio)) ? deInicio! : gente[0]!.id));
  /** Todos los personajes, saga por saga y en el orden de sus subsagas: los mismos del álbum. */
  const todos = useMemo(() => sagas.flatMap(s => {
    const suyos = porPrincipal(gente.filter(p => p.cara.saga === s)), subs = subsagasCon(s, suyos.map(p => p.cara.id)), orden = (p: Principal) => subs.findIndex(x => x.id === subsagaDe(p.cara.id, s)?.id);
    return [...suyos].sort((a, b) => orden(a) - orden(b));
  }), [gente, sagas]);
  const { principal, variante, estilo: traje } = lugarDe(todos, id)!, saga = principal.cara.saga;
  const subDe = (p: Principal) => subsagaDe(p.cara.id, p.cara.saga);
  const subs = useMemo(() => subsagasCon(saga, todos.filter(p => p.cara.saga === saga).map(p => p.cara.id)), [todos, saga]);
  /** Los segmentos elegidos y las cartas que dejan en el mazo. */
  const [filtro, setFiltro] = useState<FiltroMazo>(() => sinSegmentos(saga));
  const lista = useMemo(() => filtrarMazo(todos, filtro), [todos, filtro]), i = Math.max(0, lista.indexOf(principal));
  const variantes = principal.variantes, kv = variantes.indexOf(variante);
  /** Todas sus formas seguidas: ▲ ▼ pasan de un estilo al siguiente y de una variante a la de al lado. */
  const formas = variantes.flatMap(v => v.trajes), k = formas.indexOf(traje);
  const libre = puedeUsar(id), sub = subDe(principal);
  /** El lugar (saga o subsaga): da el color del panel y de la pared. */
  const donde = saga + "/" + (sub?.id ?? ""), nombreDonde = sub?.nombre ?? nombreSaga(saga);
  const color = sub?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8", color2 = sub?.color2 ?? COLOR2_SAGA[saga] ?? "#1f9ad6";

  const claveLugar = (p: Principal) => p.cara.saga + "/" + (subDe(p)?.id ?? "");
  /** La última figura que se vio de cada personaje: al regresar por el mazo sigue igual. */
  const vistas = useRef(new Map<Id, Tarjeta>()); vistas.current.set(principal.id, traje.t);
  const figuraDeMazo = (p: Principal, f = filtro) => { const v = vistas.current.get(p.id); return v && cumple(p, v, f) ? v : figuraPara(p, f, puedeUsar); };
  const ver = (otro: Id, f: FiltroMazo = filtro) => {
    const p = lugarDe(todos, otro)!.principal;
    // Quien se pide directo (una saga, un reciente) siempre entra: si los segmentos lo dejan fuera, se quitan.
    const g = filtrarMazo(todos, f).includes(p) ? f : sinSegmentos(f.saga && p.cara.saga);
    if (g !== filtro) setFiltro(g);
    if (otro !== id) { sonar(claveLugar(p) === donde ? "tic" : "paso"); setId(otro); }
  };
  const verA = (p: Principal, f = filtro) => ver(figuraDeMazo(p, f).id, f);
  const pasoMazo = (d: number) => verA(en(lista, i + d));
  /** Cambia los segmentos: si el que se ve ya no entra, sale el primero que sí. */
  const segmentar = (f: FiltroMazo, quiere?: Principal) => {
    const l = filtrarMazo(todos, f); if (!l.length) return;
    sonar("carta"); setFiltro(f);
    const p = quiere ?? (l.includes(principal) ? principal : l[0]!);
    if (p !== principal || !cumple(principal, traje.t, f)) verA(p, f);
  };
  /** A una saga o a un grupo, con los segmentos puestos; si ahí nadie los cumple, sin ellos. */
  const irALugar = (s: string, g?: string) => {
    const aqui = todos.filter(p => p.cara.saga === s && (!g || subDe(p)?.id === g)), f = { ...filtro, saga: s, texto: "" }, l = conSegmentos(f) ? filtrarMazo(aqui, f) : [];
    if (l.length) return verA(l[0]!, f);
    verA((!g && aqui.find(p => figurasDe(p).some(t => t.id === ASPECTO_SAGA[s]?.cara))) || aqui[0]!, sinSegmentos(s));
  };
  const verSaga = (s: string) => { if (s !== saga || filtro.saga !== s) { if (s === saga) segmentar({ ...filtro, saga: s, texto: "" }); else irALugar(s); } };
  /** LB/RB recorren todo seguido: cada subsaga de cada saga. */
  const lugares = useMemo(() => sagas.flatMap(s => {
    const l = subsagasCon(s, todos.filter(p => p.cara.saga === s).map(p => p.cara.id));
    return l.length ? l.map(x => ({ saga: s, sub: x.id as string })) : [{ saga: s, sub: "" }];
  }), [todos, sagas]);
  const pasoLugar = (d: number) => { const l = en(lugares, lugares.findIndex(x => x.saga === saga && x.sub === (sub?.id ?? "")) + d); irALugar(l.saga, l.sub || undefined); };
  const pasoSaga = (d: number) => irALugar(en(sagas, sagas.indexOf(saga) + d));
  const [volteada, setVolteada] = useState<Id | null>(null);
  useEffect(() => setVolteada(null), [id]);
  const voltear = () => { sonar("voltear"); setVolteada(v => (v === id ? null : id)); };

  // El 3D espera a que dejes de pasar: así no baja a los que solo van de paso. Mientras, se ve su foto.
  const [armado, setArmado] = useState(id);
  useEffect(() => { if (armado === id) return; const t = setTimeout(() => setArmado(id), 260); return () => clearTimeout(t); }, [id, armado]);
  // La pared toma los colores del lugar y el nombre entra grande.
  const inicio = useRef(donde);
  const [cambio, setCambio] = useState(false);
  useEffect(() => { if (pared) tenirPared([color, color2]); if (donde !== inicio.current) setCambio(true); }, [donde, color, color2, pared]);
  useEffect(() => { if (!pared) return; return () => tenirPared(null); }, [pared]);
  // Las fotos de los vecinos, listas antes de pasar.
  useEffect(() => { [-1, 1].forEach(d => { const f = lista.length ? en(lista, i + d).cara.foto : null; if (f) new Image().src = f; }); }, [lista, i]);
  const figuraDe = useCallback((x: Id): FiguraV3 => {
    const f = sinMovimientos(inicial);
    if (x === deInicio) return f; // la suya tal cual, con las piezas que le haya puesto antes
    return { ...f, familia: catalogo.catalogo.get(x)?.ficha.familia ?? f.familia, origen: { tipo: "catalogo", personaje: x, version: "base", revision: 1 }, piezas: {} };
  }, [inicial, deInicio, catalogo]);
  const figura = useMemo(() => figuraDe(armado), [figuraDe, armado]);
  const armada = useMemo(() => resolverFigura("yo", figura, catalogo.catalogo, catalogo.piezas, catalogo.base ?? null), [figura, catalogo]);
  const plano = armado === id ? armada : null; // al pasar se quita la figura anterior y sale la foto del nuevo

  const puente = useMemo(() => ({ extensiones: { alv: { v3: figura } } }), [figura]);

  const raiz = useRef<HTMLDivElement>(null), escena = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  const fijo = useLugarFigura(raiz, escena, pared, cerca, visor?.espejo);
  const [momento, setMomento] = useState<{ cual: string; n: number } | null>(null);
  const [orden, setOrden] = useState<{ n: number; msg: Record<string, unknown> } | null>(null);
  const [giro, setGiro] = useState<{ n: number; cuanto: number } | null>(null);
  const mandar = (msg: Record<string, unknown>) => setOrden(o => ({ n: (o?.n ?? 0) + 1, msg }));
  const girar = (cuanto: number) => setGiro(g => ({ n: (g?.n ?? 0) + 1, cuanto }));
  const enfocar = () => { mandar({ tipo: "enfocar", zona: cerca ? "cuerpo" : "cabeza" }); setCerca(!cerca); };
  const animar = (a: Accion) => {
    if (a.tipo === "gesto") setMomento(m => ({ cual: a.cual, n: (m?.n ?? 0) + 1 }));
    else if (a.tipo === "poder" && plano) mandar({ tipo: "poder", id: plano.id, poder: a.id });
  };
  const nada = useCallback(() => {}, []);

  const oculto = !libre;
  const foto = traje.t.foto;
  const poner = visor?.poner;
  useLayoutEffect(() => { poner?.({ plano, foto, cerca, oculto, momento, giro, orden }); }, [poner, plano, foto, cerca, oculto, momento, giro, orden]);
  useLayoutEffect(() => () => poner?.(null), [poner]);
  /** Buscar por nombre o característica (△). */
  const [buscando, setBuscando] = useState(false);

  // Lo elegido siempre queda a la vista en su tira.
  useEffect(() => { raiz.current?.querySelectorAll<HTMLElement>(".sp-corre [aria-pressed=true]").forEach(e => {
    const c = e.closest<HTMLElement>(".sp-corre")!, r = e.getBoundingClientRect(), rc = c.getBoundingClientRect();
    c.scrollBy({ left: r.left + r.width / 2 - rc.left - rc.width / 2, top: r.top + r.height / 2 - rc.top - rc.height / 2, behavior: "smooth" });
  }); }, [id]);

  useEffect(() => { if (deInicio) anotarReciente(deInicio); }, [deInicio]);
  const versiones = useMemo(() => new Map(gente.flatMap(p => p.trajes.map(x => [x.t.id, x.t] as const))), [gente]);
  const recientes = leerRecientes().filter(x => versiones.has(x) && puedeUsar(x));
  const poner5 = (x: Id) => { anotarReciente(x); if (pared) foroMenu.current?.fiesta(); onGuardar(figuraDe(x)); };

  const sostener = useSostener(() => guardar(), () => guardar());
  const [salir, setSalir] = useState(false);
  const guardar = () => poner5(id);
  /** Una carta del mazo. La del centro enseña la figura elegida; las demás, la última que se vio de cada quien. */
  const carta = (j: number, alFrente: boolean): CartaMazo => {
    const p = lista[j] ?? principal, t = alFrente ? traje.t : figuraDeMazo(p), { variante: v, estilo: x } = lugarDe([p], t.id)!, tiene = puedeUsar(t.id), nivel = rarezaPersonaje(cartaDe(t.id)), numero = NUMEROS_PERSONAJES[cartaDe(t.id)];
    const forma = v.trajes.length > 1 ? x.texto : p.variantes.length > 1 ? v.corto : "", g = subDe(p);
    return { clave: p.id, figura: t.id, puedeElegir: tiene, etiqueta: `${p.nombre}${forma ? `, ${forma}` : ""}${tiene ? "" : ", por conseguir"}`,
      frente: tiene ? <CartaPersonaje tarjeta={t} conseguida revelada={alFrente} estilo /> : <CartaOculta nombre={t.nombre} nivel={nivel} figura={t.foto} />,
      dorso: alFrente && <>
        <b className="sp-dorso-marca">{g ? <Marca id={g.id} nombre={g.nombre} /> : <LogoSeccion id={t.saga} nombre={nombreSaga(t.saga)} />}</b>
        <b>{p.nombre}</b>{forma && <small>{forma}</small>}
        <small>{etiquetaRareza(t, nivel)}{numero ? ` · ${esOtroEstilo(t.id) ? "Estilo de la carta " : ""}N.º ${numero}` : ""}</small>
        <small>{tiene ? "Deja apretado para elegir" : "Por conseguir"}</small>
      </> };
  };
  const haciaForma = (n: number) => formas.length < 2 ? undefined : [n === (k - 1 + formas.length) % formas.length && "arr", n === (k + 1) % formas.length && "aba"].filter(Boolean).join(" ") || undefined;
  const puestos = [filtro.categoria && CATEGORIAS.find(c => c.id === filtro.categoria)!.nombre, filtro.rareza && NOMBRE_RAREZA[filtro.rareza], filtro.texto.trim() && `«${filtro.texto.trim()}»`].filter(Boolean);

  return (
    <div ref={raiz} className={"pz sp" + (pared ? "" : " sola") + (cerca ? " cerca" : "") + (oculto ? " oculto" : "") + (visor ? " fuera" : "")} style={{ "--sg": color, "--sg2": color2 } as CSSProperties} data-mando>
      {!pared && <><div className="pz-fondo fr-foro" aria-hidden="true" /><span className="pz-base" aria-hidden="true" /></>}
      {!visor && <div className="pz-toca">
        <Vista3D url={urlVisor(escenaUrl)} plano={plano} foto={foto} alLlegar="entrada" className="pz-vista sp-figura" momento={momento} giro={giro} orden={orden} />
      </div>}

      <header className="pz-top">
        <BotonAtras onClick={() => (id === deInicio ? onSalir() : setSalir(true))} />
        <h1 className="sm-titulo pz-titulo">Elige tu personaje</h1>
      </header>

      <nav className="pz-nav" aria-label="Sagas">
        <button type="button" className="mn-lr" data-b="l1" onClick={() => pasoLugar(-1)} aria-label="Anterior saga o equipo"><Gatillo b="l1" /></button>
        <button type="button" className="mn-lr" data-b="r1" onClick={() => pasoLugar(1)} aria-label="Siguiente saga o equipo"><Gatillo b="r1" /></button>
        <button type="button" className="mn-lr" data-b="l2" onClick={() => pasoSaga(-1)} aria-label="Saga anterior"><Gatillo b="l2" /></button>
        <button type="button" className="mn-lr" data-b="r2" onClick={() => pasoSaga(1)} aria-label="Saga siguiente"><Gatillo b="r2" /></button>
        <div className="sp-sagas sp-corre">
          <button type="button" className="sp-saga" aria-pressed={!filtro.saga} onClick={() => { if (filtro.saga) segmentar({ ...filtro, saga: null }); }}>Todo ALV</button>
          {sagas.map(s => <Fragment key={s}>
            <button type="button" className="sp-saga" aria-pressed={!!filtro.saga && s === saga} aria-label={nombreSaga(s)} style={{ "--sg": ASPECTO_SAGA[s]?.color ?? "#6a49b8" } as CSSProperties} onClick={() => verSaga(s)}>
              <LogoSeccion id={s} nombre={nombreSaga(s)} /></button>
            {s === saga && subs.map(g => <button key={g.id} type="button" className="sp-sub" aria-pressed={g.id === sub?.id} style={{ "--sg": g.color, "--sg2": g.color2 } as CSSProperties} aria-label={g.nombre} onClick={() => { if (g.id !== sub?.id) irALugar(s, g.id); }}><Marca id={g.id} nombre={g.nombre} /></button>)}
          </Fragment>)}
        </div>
      </nav>

      <div className="pz-escena" ref={escena}>
        <div className="pz-controles">
          <button type="button" onClick={() => girar(-0.5)} aria-label="Girar a la izquierda" title="Girar"><Trazo d="M4 5v5h5M4.6 10A8 8 0 1 1 4 14.5" /></button>
          <button type="button" onClick={() => girar(0.5)} aria-label="Girar a la derecha" title="Girar"><Trazo d="M20 5v5h-5M19.4 10A8 8 0 1 0 20 14.5" /></button>
          <button type="button" onClick={enfocar} aria-pressed={cerca} aria-label={cerca ? "Ver cuerpo entero" : "Acercar a la cara"} title={cerca ? "Alejar" : "Acercar"}><Trazo d={"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.4 15.4 21 21M7.6 10.5h5.8" + (cerca ? "" : "M10.5 7.6v5.8")} /></button>
        </div>
        {cambio && <b key={donde} className="sp-nombre-lugar" aria-hidden="true">{sub ? <Marca id={sub.id} nombre={nombreDonde} /> : nombreDonde}</b>}
        {fijo && libre && <RuedaAnimaciones figura={puente} jugador="yo" x={fijo.x} y={fijo.y} fija sinTransformar onAccion={animar} onCerrar={nada} />}
      </div>

      <section className="pz-panel sp-panel" aria-label={principal.nombre}>
        <header className="sp-cab"><h2 aria-live="polite">{principal.nombre}</h2><p>{i + 1} de {lista.length}</p>
          <button type="button" className="sp-ver" data-b="t" onClick={() => setBuscando(true)}><Ficha b="t" />Buscar</button></header>
        <div className="sp-segs sp-corre" role="group" aria-label="Rol">
          {[{ id: null, nombre: "Todos" }, ...ROLES].map(o => { const si = filtro.rol === o.id; return <button key={o.nombre} type="button" aria-pressed={si} disabled={!si && !cuantos(todos, filtro, { rol: o.id })} onClick={() => { if (!si) segmentar({ ...filtro, rol: o.id }); }}>{o.nombre}</button>; })}
          {puestos.length > 0 && <button type="button" className="puesto" aria-label={`Quitar filtro: ${puestos.join(", ")}`} onClick={() => segmentar({ ...sinSegmentos(filtro.saga), rol: filtro.rol })}>{puestos.join(" · ")} ✕</button>}
        </div>
        <Mazo n={lista.length} i={i} baraja={JSON.stringify(filtro)} carta={carta} volteada={volteada === id} alPasar={pasoMazo} alVoltear={voltear} alElegir={() => poner5(id)} />
        {formas.length > 1 && <div className="sp-formas sp-corre" role="group" aria-label={`Variantes y estilos de ${principal.nombre}`}>
          {variantes.map((v, n) => { const suya = n === kv, desde = formas.indexOf(v.trajes[0]!); return <Fragment key={v.id}>
            {variantes.length > 1 && <button type="button" className="sp-variante" aria-pressed={suya} data-ir={suya ? undefined : v.trajes.map((_, m) => haciaForma(desde + m)).filter(Boolean).join(" ") || undefined}
              onClick={() => { if (!suya) ver((v.trajes.find(x => x.t === v.cara && puedeUsar(x.t.id)) ?? v.trajes.find(x => puedeUsar(x.t.id)) ?? v.trajes[0]!).t.id); }}>{v.corto}</button>}
            {suya && v.trajes.length > 1 && v.trajes.map(x => { const tiene = puedeUsar(x.t.id); return <button key={x.t.id} type="button" className="sp-quien sp-estilo" aria-pressed={x === traje} data-ir={haciaForma(formas.indexOf(x))}
              title={x.texto} aria-label={x.texto + (tiene ? "" : ", por conseguir")} onClick={() => ver(x.t.id)}>
              {x.t.foto && <img className={tiene ? undefined : "sp-sombra"} src={x.t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}
              {!tiene && <i aria-hidden="true"><Icono id="lock" /></i>}<span>{x.texto}</span></button>; })}
          </Fragment>; })}
        </div>}
        <div className="sp-medio">
          <button type="button" className="sp-voltear" data-ir="varr vaba" onClick={voltear} aria-pressed={volteada === id} title="Voltear la carta">↻<span> Voltear</span></button>
          {pared && <button type="button" className="sp-voltear" onClick={() => ir("coleccion", "p." + id)}>Ver en el álbum</button>}
          {recientes.length > 0 && <div className="sp-recientes" role="group" aria-label="Recientes">
            <small aria-hidden="true">Recientes</small>
            {recientes.map(x => { const t = versiones.get(x)!; return <button key={x} type="button" aria-label={`Ponerme a ${t.nombre}`} title={t.nombre} onClick={() => poner5(x)}>
              {t.foto && <img src={t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}</button>; })}
          </div>}
        </div>
        {buscando && <BuscarMazo todos={todos} inicial={filtro} saga={saga} actual={principal} puedeUsar={puedeUsar} alCerrar={(f, p) => {
          setBuscando(false);
          if (p && p !== principal) vistas.current.delete(p.id); // sale con la figura que cumple lo que se buscó
          if (p || JSON.stringify(f) !== JSON.stringify(filtro)) segmentar(f, p); }} />}
      </section>

      <footer className="pz-pie">
        <p className="sp-pista" aria-hidden="true"><span className="sp-mando"><Gatillo b="l1" />Grupo</span><span className="sp-mando"><Gatillo b="l2" />Saga</span><span><Trazo d="M8 7 3 12l5 5M16 7l5 5-5 5" />Personaje</span>{formas.length > 1 && <span><Trazo d="M7 8l5-5 5 5M7 16l5 5 5-5" />Estilo</span>}</p>
        {recientes.some(x => x !== id) && <BotonMando b="c" onClick={() => ver(en(recientes, recientes.indexOf(id) + 1))}>Reciente</BotonMando>}
        {libre ? <BotonMando b="x" grande className="pz-guardar" {...sostener}>Elegir</BotonMando>
          : <BotonMando b="x" grande className="pz-guardar" disabled={!alComprar} onClick={() => alComprar?.(id, traje.t.nombre)}>{alComprar ? "Comprar" : "Por conseguir"}</BotonMando>}
      </footer>
      {salir && (
        <div className="pz-confirma" role="dialog" aria-modal="true" aria-labelledby="sp-confirma-t" onClick={e => { if (e.target === e.currentTarget) setSalir(false); }}>
          <div className="pz-confirma-caja">
            <h3 id="sp-confirma-t">¿Salir sin elegir?</h3>
            <p>Te quedas con el personaje que ya tenías.</p>
            {libre && <BotonMando b="x" className="si" autoFocus onClick={guardar}>Elegir a {principal.nombre}</BotonMando>}
            <BotonMando b="c" onClick={onSalir}>Salir</BotonMando>
            <BotonMando b="o" onClick={() => setSalir(false)} autoFocus={!libre}>Seguir viendo</BotonMando>
          </div>
        </div>
      )}
    </div>
  );
}
