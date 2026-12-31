// Elegir personaje (Elías, 27 dic 2026: «deberían salir dentro del mismo sus trajes o variaciones y su vista previa o tarjeta»).
// Una sola pantalla: sagas a la izquierda, la figura al centro y a la derecha su tarjeta con sus trajes adentro. Nada mueve
// un cursor: ◄ ► pasan de personaje, ▲ ▼ de traje, L1/R1 de saga, □ de equipo y ✕ lo elige. Sin gestos: cada personaje
// trae los suyos. El taller por piezas (Constructor.tsx) queda archivado.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { reintentarFoto } from "../app/portadas";
import { sonar } from "../app/sonido";
import { Icono } from "../ds";
import { foroMenu } from "../foro/ForoMenu";
import { BotonAtras, BotonMando, Ficha, Gatillo } from "../pantallas/azotea/Mando";
import { CartaOculta, CartaPersonaje } from "../pantallas/CartaPersonaje";
import { RuedaAnimaciones, type Accion } from "../pantallas/gestos/RuedaFigura";
import { LogoSeccion } from "../pantallas/Sagas";
import { rarezaPersonaje } from "../content/personajesTienda";
import { DONANTES_FUERA } from "./cabezas";
import { ASPECTO_SAGA, nombreSaga, porEquipo, porPersonaje, tarjetas } from "./galeriaDatos";
import { resolverFigura, type CatalogoV3 } from "./integracion";
import { useLugarFigura } from "./lugarFigura";
import { sinMovimientos } from "./movimientos";
import type { FiguraV3, Id, Plano } from "./tipos";
import { Vista3D } from "./Vista3D";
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
  const quien = gente.find(p => p.trajes.some(x => x.t.id === id))!, saga = quien.cara.saga;
  const { lista, equipos, equipoDe } = useMemo(() => porEquipo(gente.filter(p => p.cara.saga === saga), saga), [gente, saga]);
  const i = lista.indexOf(quien), trajes = quien.trajes, k = trajes.findIndex(x => x.t.id === id), traje = trajes[k]!;
  const libre = puedeUsar(id);

  const ver = (otro: Id) => { if (otro !== id) { sonar("tic"); setId(otro); } };
  /** Se abre con el traje que lo representa; si no lo tiene, con el primero que sí. */
  const verA = (p: typeof quien) => ver((puedeUsar(p.id) ? undefined : p.trajes.find(x => puedeUsar(x.t.id))?.t.id) ?? p.id);
  const verSaga = (s: string) => { if (s !== saga) verA(gente.find(p => p.trajes.some(x => x.t.id === ASPECTO_SAGA[s]?.cara)) ?? gente.find(p => p.cara.saga === s)!); };
  const pasoSaga = (d: number) => verSaga(en(sagas, sagas.indexOf(saga) + d));
  const verEquipo = (g: string) => verA(lista.find(p => equipoDe(p) === g)!);

  // El 3D espera a que dejes de pasar: así no baja a los que solo van de paso.
  const [armado, setArmado] = useState(id);
  useEffect(() => { if (armado === id) return; const t = setTimeout(() => { setArmado(id); if (pared) foroMenu.current?.ola(); }, 260); return () => clearTimeout(t); }, [id, armado, pared]);
  const figuraDe = useCallback((x: Id): FiguraV3 => {
    const f = sinMovimientos(inicial);
    if (x === deInicio) return f; // la suya tal cual, con las piezas que le haya puesto antes
    return { ...f, familia: catalogo.catalogo.get(x)?.ficha.familia ?? f.familia, origen: { tipo: "catalogo", personaje: x, version: "base", revision: 1 }, piezas: {} };
  }, [inicial, deInicio, catalogo]);
  const figura = useMemo(() => figuraDe(armado), [figuraDe, armado]);
  const plano = useMemo(() => resolverFigura("yo", figura, catalogo.catalogo, catalogo.piezas, catalogo.base ?? null), [figura, catalogo]);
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

  const oculto = !puedeUsar(armado);
  const foto = gente.flatMap(p => p.trajes).find(x => x.t.id === armado)?.t.foto ?? null;
  const poner = visor?.poner;
  useLayoutEffect(() => { poner?.({ plano, foto, cerca, oculto, momento, giro, orden }); }, [poner, plano, foto, cerca, oculto, momento, giro, orden]);
  useLayoutEffect(() => () => poner?.(null), [poner]);
  /** La cuadrícula con todos los personajes de la saga (△). */
  const [todos, setTodos] = useState(false);

  // Lo elegido siempre queda a la vista en su tira.
  useEffect(() => { raiz.current?.querySelectorAll<HTMLElement>(".sp-corre [aria-pressed=true]").forEach(e => {
    const c = e.closest<HTMLElement>(".sp-corre")!, r = e.getBoundingClientRect(), rc = c.getBoundingClientRect();
    c.scrollBy({ left: r.left + r.width / 2 - rc.left - rc.width / 2, top: r.top + r.height / 2 - rc.top - rc.height / 2, behavior: "smooth" });
  }); }, [id]);

  const [salir, setSalir] = useState(false);
  const guardar = () => { if (pared) foroMenu.current?.fiesta(); onGuardar(figuraDe(id)); };
  const flecha = (n: number, actual: number, de: number, antes: string, despues: string) =>
    [n === (actual - 1 + de) % de && antes, n === (actual + 1) % de && despues].filter(Boolean).join(" ") || undefined;

  return (
    <div ref={raiz} className={"pz sp" + (pared ? "" : " sola") + (cerca ? " cerca" : "") + (oculto ? " oculto" : "") + (visor ? " fuera" : "")} style={{ "--sg": ASPECTO_SAGA[saga]?.color ?? "#6a49b8" } as CSSProperties} data-mando>
      {!pared && <><div className="pz-fondo fr-foro" aria-hidden="true" /><span className="pz-base" aria-hidden="true" /></>}
      {!visor && <div className="pz-toca">
        <Vista3D url={urlVisor(escenaUrl)} plano={plano} foto={foto} alLlegar="entrada" className="pz-vista sp-figura" momento={momento} giro={giro} orden={orden} />
      </div>}

      <header className="pz-top">
        <BotonAtras onClick={() => (id === deInicio ? onSalir() : setSalir(true))} />
        <h1 className="sm-titulo pz-titulo">Elige tu personaje</h1>
      </header>

      <nav className="pz-nav" aria-label="Sagas">
        <button type="button" className="mn-lr" data-b="l1" onClick={() => pasoSaga(-1)} aria-label="Saga anterior"><Gatillo b="l1" /></button>
        <button type="button" className="mn-lr" data-b="r1" onClick={() => pasoSaga(1)} aria-label="Saga siguiente"><Gatillo b="r1" /></button>
        <div className="sp-sagas sp-corre">
          {sagas.map(s => <button key={s} type="button" className="sp-saga" aria-pressed={s === saga} aria-label={nombreSaga(s)} style={{ "--sg": ASPECTO_SAGA[s]?.color ?? "#6a49b8" } as CSSProperties} onClick={() => verSaga(s)}>
            <LogoSeccion id={s} nombre={nombreSaga(s)} /></button>)}
        </div>
      </nav>

      <div className="pz-escena" ref={escena}>
        <div className="pz-controles">
          <button type="button" onClick={() => girar(-0.5)} aria-label="Girar a la izquierda" title="Girar"><Trazo d="M4 5v5h5M4.6 10A8 8 0 1 1 4 14.5" /></button>
          <button type="button" onClick={() => girar(0.5)} aria-label="Girar a la derecha" title="Girar"><Trazo d="M20 5v5h-5M19.4 10A8 8 0 1 0 20 14.5" /></button>
          <button type="button" onClick={enfocar} aria-pressed={cerca} aria-label={cerca ? "Ver cuerpo entero" : "Acercar a la cara"} title={cerca ? "Alejar" : "Acercar"}><Trazo d={"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.4 15.4 21 21M7.6 10.5h5.8" + (cerca ? "" : "M10.5 7.6v5.8")} /></button>
        </div>
        {fijo && libre && <RuedaAnimaciones figura={puente} jugador="yo" x={fijo.x} y={fijo.y} fija sinTransformar onAccion={animar} onCerrar={nada} />}
      </div>

      <section className="pz-panel sp-panel" aria-label={quien.nombre}>
        <header className="sp-cab"><h2 aria-live="polite">{quien.nombre}</h2><p>{i + 1} de {lista.length}</p>
          <button type="button" className="sp-ver" data-b="t" onClick={() => setTodos(true)}><Ficha b="t" />Ver todos</button></header>
        <div className="sp-ficha">
          <span key={id} className="sp-carta">{libre ? <CartaPersonaje tarjeta={traje.t} conseguida revelada /> : <CartaOculta nombre={traje.t.nombre} nivel={rarezaPersonaje(id)} figura={traje.t.foto} />}</span>
          <div className="sp-trajes sp-corre" role="group" aria-label={`Trajes de ${quien.nombre}`}>
            {trajes.map(({ t, texto }, n) => <button key={t.id} type="button" className="sp-traje" aria-pressed={n === k} data-ir={flecha(n, k, trajes.length, "arr", "aba")}
              aria-label={texto + (puedeUsar(t.id) ? "" : ", por conseguir")} onClick={() => ver(t.id)}>
              {t.foto && <img className={puedeUsar(t.id) ? undefined : "sp-sombra"} src={t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}<span>{trajes.length > 1 ? texto : "Traje único"}</span>{!puedeUsar(t.id) && <i aria-hidden="true"><Icono id="lock" /></i>}
            </button>)}
          </div>
        </div>
        {equipos.length > 1 && <div className="sp-equipos sp-corre" role="group" aria-label="Equipos">
          {equipos.map(g => <button key={g} type="button" aria-pressed={g === equipoDe(quien)} onClick={() => verEquipo(g)}>{g === "otros" ? "Otros" : <LogoSeccion id={g} nombre={nombreSaga(g)} />}</button>)}
        </div>}
        <div className="sp-tira sp-corre" role="group" aria-label={`Personajes de ${nombreSaga(saga)}`}>
          {lista.map((p, n) => { const t = p === quien ? traje.t : p.cara; return <button key={p.id} type="button" className="sp-quien" aria-pressed={p === quien} data-ir={flecha(n, i, lista.length, "izq", "der")}
            title={p.nombre} aria-label={p.nombre + (p.trajes.length > 1 ? `, ${p.trajes.length} trajes` : "")} onClick={() => { if (p !== quien) verA(p); }}>
            {t.foto && <img className={puedeUsar(t.id) ? undefined : "sp-sombra"} src={t.foto} alt="" loading="lazy" decoding="async" draggable={false} onError={reintentarFoto} />}
            {p.trajes.length > 1 && <b aria-hidden="true">{p.trajes.length}</b>}
            {!p.trajes.some(x => puedeUsar(x.t.id)) && <i aria-hidden="true"><Icono id="lock" /></i>}
          </button>; })}
        </div>
        {todos && <div className="sp-todos" role="dialog" aria-modal="true" aria-label={`Todos los personajes de ${nombreSaga(saga)}`}>
          <header><h3>{nombreSaga(saga)}</h3><BotonMando b="o" onClick={() => setTodos(false)}>Cerrar</BotonMando></header>
          <div className="sp-rejilla">
            {lista.map(p => <button key={p.id} type="button" className="sp-quien" aria-pressed={p === quien} autoFocus={p === quien}
              title={p.nombre} aria-label={p.nombre} onClick={() => { if (p !== quien) verA(p); setTodos(false); }}>
              {p.cara.foto && <img className={puedeUsar(p.cara.id) ? undefined : "sp-sombra"} src={p.cara.foto} alt="" loading="lazy" decoding="async" draggable={false} onError={reintentarFoto} />}
              {!p.trajes.some(x => puedeUsar(x.t.id)) && <i aria-hidden="true"><Icono id="lock" /></i>}
            </button>)}
          </div>
        </div>}
      </section>

      <footer className="pz-pie">
        <p className="sp-pista" aria-hidden="true"><span><Trazo d="M8 7 3 12l5 5M16 7l5 5-5 5" />Personaje</span>{trajes.length > 1 && <span><Trazo d="M7 8l5-5 5 5M7 16l5 5 5-5" />Traje</span>}</p>
        {equipos.length > 1 && <BotonMando b="c" onClick={() => verEquipo(en(equipos, equipos.indexOf(equipoDe(quien)) + 1))}>Otro equipo</BotonMando>}
        {libre ? <BotonMando b="x" grande className="pz-guardar" onClick={guardar}>Elegir</BotonMando>
          : <BotonMando b="x" grande className="pz-guardar" disabled={!alComprar} onClick={() => alComprar?.(id, traje.t.nombre)}>{alComprar ? "Comprar" : "Por conseguir"}</BotonMando>}
      </footer>
      {salir && (
        <div className="pz-confirma" role="dialog" aria-modal="true" aria-labelledby="sp-confirma-t" onClick={e => { if (e.target === e.currentTarget) setSalir(false); }}>
          <div className="pz-confirma-caja">
            <h3 id="sp-confirma-t">¿Salir sin elegir?</h3>
            <p>Te quedas con el personaje que ya tenías.</p>
            {libre && <BotonMando b="x" className="si" autoFocus onClick={guardar}>Elegir a {quien.nombre}</BotonMando>}
            <BotonMando b="c" onClick={onSalir}>Salir</BotonMando>
            <BotonMando b="o" onClick={() => setSalir(false)} autoFocus={!libre}>Seguir viendo</BotonMando>
          </div>
        </div>
      )}
    </div>
  );
}
