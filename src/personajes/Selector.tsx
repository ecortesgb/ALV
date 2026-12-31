// Elegir personaje (Elías, 27 dic 2026: «deberían salir dentro del mismo sus trajes o variaciones y su vista previa o tarjeta»).
// Una sola pantalla: sagas (con sus subsagas) a la izquierda, la figura al centro y a la derecha sus versiones como cartas en
// abanico. Nada mueve un cursor, cada cosa tiene su botón: ◄ ► personaje, ▲ ▼ versión, L1/R1 subsaga (seguidas), L2/R2 saga,
// palanca derecha gira la figura (de lado) o voltea la carta (arriba y abajo), □ un reciente, △ todos, ✕ sostenido elige. Sin gestos: cada personaje
// trae los suyos. El taller por piezas (Constructor.tsx) queda archivado.
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { artePersonaje, reintentarFoto } from "../app/portadas";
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
import { ASPECTO_SAGA, nombreSaga, porPersonaje, tarjetas, type PersonajeConTrajes } from "./galeriaDatos";
import { porPrincipal, type Principal } from "./variantes";
import { ir } from "../app/rutas";
import { cartaDe, resolverFigura, type CatalogoV3 } from "./integracion";
import { useLugarFigura } from "./lugarFigura";
import { sinMovimientos } from "./movimientos";
import type { FiguraV3, Id, Plano } from "./tipos";
import { Vista3D } from "./Vista3D";
import { useSostener } from "../pantallas/azotea/sostener";
import { CartaVersion } from "./CartaVersion";
import { Marca, SelloCarta } from "./Sello";
import { COLOR2_SAGA, subsagaDe, subsagasCon } from "./subsagas";
import { useMiniaturas } from "./useMiniaturas";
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
const ESTUDIO = `${import.meta.env.BASE_URL}personajes/estudio.html`;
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
  const quien = gente.find(p => p.trajes.some(x => x.t.id === id))!, saga = quien.cara.saga;
  const subDe = (p: typeof quien) => subsagaDe(p.cara.id, p.cara.saga);
  /** Los de la saga, en el orden de sus subsagas. Las variantes de un mismo personaje van juntas, como en el álbum. */
  const { lista, subs } = useMemo(() => {
    const suyos = porPrincipal(gente.filter(p => p.cara.saga === saga)), s = subsagasCon(saga, gente.filter(p => p.cara.saga === saga).map(p => p.cara.id));
    const orden = (p: Principal) => s.findIndex(x => x.id === subsagaDe(p.cara.id, saga)?.id);
    return { lista: [...suyos].sort((a, b) => orden(a) - orden(b)), subs: s };
  }, [gente, saga]);
  const i = lista.findIndex(p => p.variantes.some(v => v.id === quien.id)), principal = lista[i]!, variantes = principal.variantes, kv = variantes.findIndex(v => v.id === quien.id);
  const trajes = quien.trajes, k = trajes.findIndex(x => x.t.id === id), traje = trajes[k]!;
  const libre = puedeUsar(id), sub = subDe(quien);
  /** El lugar (saga o subsaga): da el color del panel y de la pared. */
  const donde = saga + "/" + (sub?.id ?? ""), nombreDonde = sub?.nombre ?? nombreSaga(saga);
  const color = sub?.color ?? ASPECTO_SAGA[saga]?.color ?? "#6a49b8", color2 = sub?.color2 ?? COLOR2_SAGA[saga] ?? "#1f9ad6";

  const lugarDe = (p: typeof quien) => p.cara.saga + "/" + (subDe(p)?.id ?? "");
  const ver = (otro: Id) => {
    if (otro === id) return;
    const p = gente.find(x => x.trajes.some(y => y.t.id === otro))!;
    sonar(lugarDe(p) === donde ? "tic" : "paso"); setId(otro);
  };
  /** Se abre con el traje que lo representa; si no lo tiene, con el primero que sí. */
  const verA = (p: PersonajeConTrajes) => ver((puedeUsar(p.id) ? undefined : p.trajes.find(x => puedeUsar(x.t.id))?.t.id) ?? p.id);
  const caraDe = (s: string) => gente.find(p => p.trajes.some(x => x.t.id === ASPECTO_SAGA[s]?.cara)) ?? gente.find(p => p.cara.saga === s)!;
  const verSaga = (s: string) => { if (s !== saga) verA(caraDe(s)); };
  const verSub = (s: string, g: string) => verA(gente.find(p => p.cara.saga === s && subDe(p)?.id === g)!);
  /** LB/RB recorren todo seguido: cada subsaga de cada saga. */
  const lugares = useMemo(() => sagas.flatMap(s => {
    const l = subsagasCon(s, gente.filter(p => p.cara.saga === s).map(p => p.cara.id));
    return l.length ? l.map(x => ({ saga: s, sub: x.id as string })) : [{ saga: s, sub: "" }];
  }), [gente, sagas]);
  const pasoLugar = (d: number) => {
    const n = en(lugares, lugares.findIndex(l => l.saga === saga && l.sub === (sub?.id ?? "")) + d);
    if (n.sub) verSub(n.saga, n.sub); else verA(caraDe(n.saga));
  };

  const pasoSaga = (d: number) => verSaga(en(sagas, sagas.indexOf(saga) + d));
  /** Al acabarse los estilos de una variante sigue la de al lado. */
  const pasoVersion = (d: number) => { const l = variantes.flatMap(v => v.trajes); ver(en(l, l.findIndex(x => x.t.id === id) + d).t.id); };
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
  useEffect(() => { [-1, 1].forEach(d => { const f = en(lista, i + d).cara.foto; if (f) new Image().src = f; }); }, [lista, i]);
  const figuraDe = useCallback((x: Id): FiguraV3 => {
    const f = sinMovimientos(inicial);
    if (x === deInicio) return f; // la suya tal cual, con las piezas que le haya puesto antes
    return { ...f, familia: catalogo.catalogo.get(x)?.ficha.familia ?? f.familia, origen: { tipo: "catalogo", personaje: x, version: "base", revision: 1 }, piezas: {} };
  }, [inicial, deInicio, catalogo]);
  const figura = useMemo(() => figuraDe(armado), [figuraDe, armado]);
  const armada = useMemo(() => resolverFigura("yo", figura, catalogo.catalogo, catalogo.piezas, catalogo.base ?? null), [figura, catalogo]);
  const plano = armado === id ? armada : null; // al pasar se quita la figura anterior y sale la foto del nuevo

  // Cartas de las versiones: la foto de siempre y, cuando llega, la de su pose (una a una, solo del personaje a la vista).
  const aLaVista = useMemo(() => gente.find(p => p.trajes.some(x => x.t.id === armado))!, [gente, armado]);
  const poses = useMemo(() => new Map(aLaVista.trajes.flatMap(({ t }, n) => {
    if (artePersonaje(cartaDe(t.id))) return [];
    const p = resolverFigura("v" + n, figuraDe(t.id), catalogo.catalogo, catalogo.piezas, catalogo.base ?? null);
    const pose = n % 2 || t.familia === "bigfig" ? "reposo" as const : "especial" as const;
    return p ? [[t.id, { p, pose, clave: `carta:${pose}:${JSON.stringify(p)}` }]] : [];
  })), [aLaVista, figuraDe, catalogo]);
  const [conEstudio, setConEstudio] = useState(false);
  useEffect(() => { if (poses.size && aLaVista.trajes.length > 1) setConEstudio(true); }, [poses, aLaVista]);
  const mini = useMiniaturas(conEstudio ? ESTUDIO : null, catalogo.catalogo);
  const falta = aLaVista.trajes.length > 1 ? [...poses.values()].find(x => mini.fotoDe(x.clave) === undefined) : undefined;
  useEffect(() => { if (falta) mini.pedirFigura(falta.clave, falta.p, falta.pose); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mini.listo, falta?.clave]);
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
  /** La cuadrícula con todos los personajes de la saga (△). */
  const [todos, setTodos] = useState(false);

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
  const flecha = (n: number, actual: number, de: number, antes: string, despues: string) =>
    [n === (actual - 1 + de) % de && antes, n === (actual + 1) % de && despues].filter(Boolean).join(" ") || undefined;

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
          {sagas.map(s => <Fragment key={s}>
            <button type="button" className="sp-saga" aria-pressed={s === saga} aria-label={nombreSaga(s)} style={{ "--sg": ASPECTO_SAGA[s]?.color ?? "#6a49b8" } as CSSProperties} onClick={() => verSaga(s)}>
              <LogoSeccion id={s} nombre={nombreSaga(s)} /></button>
            {s === saga && subs.map(g => <button key={g.id} type="button" className="sp-sub" aria-pressed={g.id === sub?.id} style={{ "--sg": g.color, "--sg2": g.color2 } as CSSProperties} aria-label={g.nombre} onClick={() => { if (g.id !== sub?.id) verSub(s, g.id); }}><Marca id={g.id} nombre={g.nombre} /></button>)}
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
          <button type="button" className="sp-ver" data-b="t" onClick={() => setTodos(true)}><Ficha b="t" />Ver todos</button></header>
        {variantes.length > 1 && <div className="sp-variantes sp-corre" role="group" aria-label={`Variantes de ${principal.nombre}`}>
          {/* Desde el primer o el último estilo, ▲ ▼ siguen en la variante de al lado. */}
          {variantes.map((v, n) => <button key={v.id} type="button" aria-pressed={n === kv}
            data-ir={[k === 0 && n === (kv - 1 + variantes.length) % variantes.length && "arr", k === trajes.length - 1 && n === (kv + 1) % variantes.length && "aba"].filter(Boolean).join(" ") || undefined}
            onClick={() => { if (n !== kv) verA(v); }}>{v.corto}</button>)}
        </div>}
        <div className="sp-abanico" role="group" aria-label={`Versiones de ${quien.nombre}`} style={{ "--m": Math.max(1, k, trajes.length - 1 - k) } as CSSProperties}>
          {/* Estilos de una misma carta (Star-Lord): el primero lleva la carta ilustrada; los demás, su propia foto. */}
          {trajes.map(({ t, texto }, n) => {
            const tiene = puedeUsar(t.id), arte = artePersonaje(cartaDe(t.id)) && trajes.findIndex(x => cartaDe(x.t.id) === cartaDe(t.id)) === n, pose = poses.get(t.id), img = (pose && mini.fotoDe(pose.clave)) || t.foto;
            const nombre = trajes.length > 1 ? texto : variantes[kv]!.corto, numero = NUMEROS_PERSONAJES[t.id];
            return <CartaVersion key={t.id} clase={trajes.length > 3 ? "muchas" : ""} alFrente={n === k} volteada={volteada === t.id} puedeElegir={tiene}
              ir={variantes.length > 1 ? (n === k - 1 ? "arr" : n === k + 1 ? "aba" : undefined) : flecha(n, k, trajes.length, "arr", "aba")} estilo={{ "--d": n - k, "--z": 20 - Math.abs(n - k) } as CSSProperties}
              etiqueta={texto + (tiene ? "" : ", por conseguir")} alVer={() => ver(t.id)} alPasar={pasoVersion} alVoltear={voltear} alElegir={() => poner5(t.id)}
              frente={<>
                {arte ? (tiene ? <CartaPersonaje tarjeta={t} conseguida revelada /> : <CartaOculta nombre={t.nombre} nivel={rarezaPersonaje(t.id)} figura={t.foto} />)
                  : img && <img className={"sp-foto" + (tiene ? "" : " sp-sombra")} src={img} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}
                {!arte && <SelloCarta id={t.id} />}
                <span className="sp-placa">{nombre}</span>{!tiene && <i aria-hidden="true"><Icono id="lock" /></i>}
              </>}
              dorso={<>
                <b className="sp-dorso-marca">{sub ? <Marca id={sub.id} nombre={sub.nombre} /> : <LogoSeccion id={saga} nombre={nombreSaga(saga)} />}</b>
                <b>{nombre}</b><small>{quien.nombre}</small>
                <small>{etiquetaRareza(t, rarezaPersonaje(t.id))}{numero ? ` · N.º ${numero}` : ""}</small>
                <small>{tiene ? "Deja apretado para elegir" : "Por conseguir"}</small>
              </>} />;
          })}
        </div>
        <div className="sp-medio">
          <p>{trajes.filter(x => puedeUsar(x.t.id)).length} de {trajes.length} {trajes.length === 1 ? "estilo" : "estilos"}</p>
          <button type="button" className="sp-voltear" data-ir="varr vaba" onClick={voltear} aria-pressed={volteada === id} title="Voltear la carta">↻<span> Voltear</span></button>
          {pared && <button type="button" className="sp-voltear" onClick={() => ir("coleccion", "p." + id)}>Ver en el álbum</button>}
          {recientes.length > 0 && <div className="sp-recientes" role="group" aria-label="Recientes">
            <small aria-hidden="true">Recientes</small>
            {recientes.map(x => { const t = versiones.get(x)!; return <button key={x} type="button" aria-label={`Ponerme a ${t.nombre}`} title={t.nombre} onClick={() => poner5(x)}>
              {t.foto && <img src={t.foto} alt="" decoding="async" draggable={false} onError={reintentarFoto} />}</button>; })}
          </div>}
        </div>
        <div className="sp-tira sp-corre" role="group" aria-label={`Personajes de ${nombreSaga(saga)}`}>
          {lista.map((p, n) => { const suyo = p === principal, t = suyo ? traje.t : p.cara, tiene = p.variantes.some(v => v.trajes.some(x => puedeUsar(x.t.id))), nv = p.variantes.length, ne = p.variantes[0]!.trajes.length; return <button key={p.id} type="button" className="sp-quien" aria-pressed={suyo} data-ir={flecha(n, i, lista.length, "izq", "der")}
            title={p.nombre} aria-label={p.nombre + (nv > 1 ? `, ${nv} variantes` : ne > 1 ? `, ${ne} estilos` : "")} onClick={() => { if (!suyo) verA(p.variantes[0]!); }}>
            {t.foto && <img className={puedeUsar(t.id) ? undefined : "sp-sombra"} src={t.foto} alt="" loading="lazy" decoding="async" draggable={false} onError={reintentarFoto} />}
            {(nv > 1 || ne > 1) && <b aria-hidden="true">{nv > 1 ? nv : ne}</b>}
            {!tiene && <i aria-hidden="true"><Icono id="lock" /></i>}
          </button>; })}
        </div>
        {todos && <div className="sp-todos" role="dialog" aria-modal="true" aria-label={`Todos los personajes de ${nombreSaga(saga)}`}>
          <header><h3>{nombreSaga(saga)}</h3><BotonMando b="o" onClick={() => setTodos(false)}>Cerrar</BotonMando></header>
          <div className="sp-rejilla">
            {lista.map(p => <button key={p.id} type="button" className="sp-quien" aria-pressed={p === principal} autoFocus={p === principal}
              title={p.nombre} aria-label={p.nombre} onClick={() => { if (p !== principal) verA(p.variantes[0]!); setTodos(false); }}>
              {p.cara.foto && <img className={puedeUsar(p.cara.id) ? undefined : "sp-sombra"} src={p.cara.foto} alt="" loading="lazy" decoding="async" draggable={false} onError={reintentarFoto} />}
              {!p.variantes.some(v => v.trajes.some(x => puedeUsar(x.t.id))) && <i aria-hidden="true"><Icono id="lock" /></i>}
            </button>)}
          </div>
        </div>}
      </section>
      {mini.marco}

      <footer className="pz-pie">
        <p className="sp-pista" aria-hidden="true"><span className="sp-mando"><Gatillo b="l1" />Grupo</span><span className="sp-mando"><Gatillo b="l2" />Saga</span><span><Trazo d="M8 7 3 12l5 5M16 7l5 5-5 5" />Personaje</span>{(trajes.length > 1 || variantes.length > 1) && <span><Trazo d="M7 8l5-5 5 5M7 16l5 5 5-5" />Estilo</span>}</p>
        {recientes.some(x => x !== id) && <BotonMando b="c" onClick={() => ver(en(recientes, recientes.indexOf(id) + 1))}>Reciente</BotonMando>}
        {libre ? <BotonMando b="x" grande className="pz-guardar" {...sostener}>Elegir</BotonMando>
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
