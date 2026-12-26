// El celular como control de consola (Elías, 24 dic 2026): lo que pasa se ve en la pantalla; aquí solo hay botones.
// Cambia a lo suyo solo cuando esa persona tiene algo que ver o contestar (necesitaCelular).
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as Toque } from "react";
import type { BotonMando } from "../../app/mando";
import { vibrar } from "../../app/preferencias";
import { colorDe, varsColor } from "../../app/colorJugador";
import { ir, useRuta } from "../../app/rutas";
import { pedirGesto, type Gesto } from "../../app/animaciones";
import type { AvisoPantalla } from "../../app/pantallaMando";
import type { Miembro } from "../../servicios/enlace";
import { Ico } from "../../ds/Ico";
import { RaizDS } from "../../ds";
import { Ficha } from "../azotea/Mando";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { Burbuja } from "../Identidad";
import { useMandoDeSala } from "../../servicios/mandoSala";
import { aviso } from "../comun";
import { debeVolverAlMando, leerPalanca, puedePulsar } from "./palanca";
import { BarraMando, HojaJuegos, HojaSala, HojaTu, type Hoja } from "./HojasMando";
import { textoPedido, type Pedido } from "../../app/pedidoJuego";
import { tomarEspera } from "../../app/forma";
import { tarjetaDe } from "./catalogoMando";
import { guardarParado, leerParado, useHayPantalla, useSalaRecordada, useVerAqui, verAqui } from "./vista";
import "../azotea/azotea.css";
import { GuiaDon } from "../GuiaDon";
import "./mando-celular.css";

const EscuchaParty = lazy(() => import("../party/CargaParty").then(m => ({ default: m.EscuchaParty })));
let menuVoluntario = false;

const NOMBRE: Record<BotonMando, string> = { x: "Aceptar", o: "Regresar", c: "Cuadrado", t: "Triángulo", l1: "L1", r1: "R1", arr: "Arriba", aba: "Abajo", izq: "Izquierda", der: "Derecha", varr: "Ver arriba", vaba: "Ver abajo", vizq: "Ver a la izquierda", vder: "Ver a la derecha" };
/** Las flechas son para animar a tu personaje; el centro abre la rueda completa. */
const GESTOS = [["arr", "saludar", "mano", "Saludar"], ["izq", "victoria", "trofeo", "Festejar"], ["der", "especial", "rayo", "Especial"], ["aba", "derrota", "triste", "Perder"]] as const;
const ACOSTADO = "(orientation: landscape)";
const useAcostado = () => useSyncExternalStore(f => { const m = matchMedia(ACOSTADO); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(ACOSTADO).matches, () => false);

/** Joystick. El izquierdo mueve lo elegido; el derecho corre la lista. Sosteniéndolo se repite. */
function Palanca({ girado, dar, derecha }: { girado: boolean; dar: (b: BotonMando) => void; derecha?: boolean }) {
  const [p, setP] = useState({ x: 0, y: 0 }), hacia = useRef<BotonMando | null>(null), rep = useRef(0), base = useRef<HTMLDivElement>(null), darYa = useRef(dar);
  darYa.current = dar;
  const dedo = useRef<number | null>(null);
  const parar = () => { clearInterval(rep.current); clearTimeout(rep.current); };
  const soltar = () => { dedo.current = null; parar(); hacia.current = null; setP({ x: 0, y: 0 }); };
  useEffect(() => {
    const arriba = (e: PointerEvent) => { if (e.pointerId === dedo.current) soltar(); };
    const oculto = () => { if (document.hidden) soltar(); };
    addEventListener("pointerup", arriba); addEventListener("pointercancel", arriba);
    addEventListener("blur", soltar); addEventListener("pagehide", soltar);
    document.addEventListener("visibilitychange", oculto);
    return () => {
      parar(); dedo.current = null;
      removeEventListener("pointerup", arriba); removeEventListener("pointercancel", arriba);
      removeEventListener("blur", soltar); removeEventListener("pagehide", soltar);
      document.removeEventListener("visibilitychange", oculto);
    };
  }, []);
  const mover = (e: Toque) => {
    const r = base.current!.getBoundingClientRect(), l = leerPalanca(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width * .36, girado);
    setP({ x: l.x, y: l.y });
    if (l.hacia === hacia.current) return;
    parar(); hacia.current = l.hacia; const b = l.hacia && derecha ? `v${l.hacia}` as BotonMando : l.hacia; if (!b) return;
    darYa.current(b); rep.current = window.setTimeout(() => { rep.current = window.setInterval(() => darYa.current(b), 170); }, 380);
  };
  return <div ref={base} className={"mc-palanca" + (derecha ? " der" : "")} role="group" aria-label={derecha ? "Joystick derecho, corre la lista" : "Joystick izquierdo, para moverse"} onContextMenu={e => e.preventDefault()}
    onPointerDown={e => { e.preventDefault(); if (dedo.current !== null) return; dedo.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } mover(e); }} onPointerMove={e => { if (e.pointerId === dedo.current) mover(e); }} onPointerUp={e => { if (e.pointerId === dedo.current) soltar(); }} onPointerCancel={e => { if (e.pointerId === dedo.current) soltar(); }} onLostPointerCapture={e => { if (e.pointerId === dedo.current) soltar(); }}>
    <i style={{ transform: `translate(${p.x}px, ${p.y}px)` }} /></div>;
}

export function MandoCelular({ pantalla, alcance, miembros, yo, enLobby, alListo, alSalir, apretar, escribir, alControl, abrir, prestar, codigo }: {
  pantalla: AvisoPantalla; alcance: "todo" | "turno" | "nada"; miembros: Miembro[]; yo: string; enLobby: boolean; alListo: () => void; alSalir: () => void;
  apretar: (b: BotonMando) => void; escribir: (t: string) => void; codigo: string; abrir: (juego: string, n: number) => void; prestar: (a: string | null) => void; /** Solo el anfitrión, en partida. */ alControl?: () => void;
}) {
  const mio = miembros.find(m => m.id === yo), rueda = useRef<MandoRueda>(null), caja = useRef<HTMLDivElement>(null), [texto, setTexto] = useState("");
  useEffect(() => { menuVoluntario = false; }, []);
  const conTexto = pantalla.texto !== null && alcance !== "nada", manda = alcance !== "nada";
  useEffect(() => { if (conTexto) setTexto(pantalla.texto ?? ""); }, [conTexto]); // eslint-disable-line react-hooks/exhaustive-deps
  // Acostado como un mando de consola. Si el celular no gira solo, se dibuja girado; para escribir se endereza por el teclado.
  const acostado = useAcostado(), [parado, setParado] = useState(leerParado), girado = !acostado && !parado && !conTexto && manda;
  const dar = (b: BotonMando) => { vibrar(12); apretar(b); };
  const animar = (g: Gesto) => { vibrar(12); pedirGesto(yo, g, mio?.figura); };
  const abrirRueda = () => { const c = caja.current; if (c) rueda.current?.abrir(c.clientWidth * (acostado || girado ? .3 : .5), c.clientHeight / 2); };
  const pulsados = useRef(new Map<string, { id: number; el: HTMLButtonElement }>()), ultimos = useRef(new Map<string, number>());
  const soltarBotones = (id?: number) => { pulsados.current.forEach((p, clave) => { if (id === undefined || p.id === id) { p.el.classList.remove("toca"); pulsados.current.delete(clave); } }); };
  useEffect(() => {
    const arriba = (e: PointerEvent) => soltarBotones(e.pointerId), soltar = () => soltarBotones(), oculto = () => { if (document.hidden) soltar(); };
    addEventListener("pointerup", arriba); addEventListener("pointercancel", arriba); addEventListener("blur", soltar); addEventListener("pagehide", soltar);
    document.addEventListener("visibilitychange", oculto);
    return () => { soltar(); removeEventListener("pointerup", arriba); removeEventListener("pointercancel", arriba); removeEventListener("blur", soltar); removeEventListener("pagehide", soltar); document.removeEventListener("visibilitychange", oculto); };
  }, []);
  const pulsacion = (clave: string, accion: () => void) => {
    const tocar = (el: HTMLButtonElement, id: number) => {
      const ahora = performance.now();
      if (!puedePulsar(pulsados.current.get(clave)?.id ?? null, ahora, ultimos.current.get(clave) ?? -Infinity)) return;
      ultimos.current.set(clave, ahora); pulsados.current.set(clave, { id, el }); el.classList.add("toca"); accion();
      if (id === -1) setTimeout(() => { if (pulsados.current.get(clave)?.id === -1) soltarBotones(-1); }, 120);
    };
    return {
      onPointerDown: (e: Toque<HTMLButtonElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } tocar(e.currentTarget, e.pointerId); },
      onPointerUp: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId), onPointerCancel: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId), onLostPointerCapture: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId),
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) tocar(e.currentTarget, -1); }, onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  };
  const boton = (b: BotonMando, clase: string, dentro: React.ReactNode) => <button key={b} type="button" className={`mc-b ${clase}`} aria-label={NOMBRE[b]} {...pulsacion(b, () => dar(b))}>{dentro}</button>;
  const color = colorDe(yo, miembros.map(m => m.id));
  // Cuatro hojas (Elías, 25 dic): quien manda abre en Juegos mientras no hay partida; al empezar una, todos al mando.
  const enMenu = pantalla.ve === "menu", [hoja, setHoja] = useState<Hoja>(enMenu && alcance === "todo" ? "juegos" : "mando");
  const veAntes = useRef(pantalla.ve);
  useEffect(() => { if (veAntes.current === pantalla.ve) return; veAntes.current = pantalla.ve; setHoja(enMenu && alcance === "todo" ? "juegos" : "mando"); }, [pantalla.ve]); // eslint-disable-line react-hooks/exhaustive-deps
  const prestado = pantalla.alcance.manda === yo && yo !== pantalla.alcance.anfitrion;
  useEffect(() => { if (prestado) aviso("Te prestaron el mando: puedes elegir los juegos."); }, [prestado]);
  // El pedido se repite hasta que la pantalla conteste: por internet puede perderse un aviso.
  const [pedido, setPedido] = useState<{ n: number; g: string; nombre: string } | null>(null), resp = pantalla.respuesta;
  useEffect(() => {
    if (!pedido) return;
    let veces = 1; abrir(pedido.g, pedido.n);
    const r = setInterval(() => { if (++veces > 6) { setPedido(null); aviso("La pantalla no contestó. Revisa que siga abierta."); } else abrir(pedido.g, pedido.n); }, 900);
    return () => clearInterval(r);
  }, [pedido?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!pedido || resp?.id !== yo || resp.n !== pedido.n) return;
    setPedido(null); aviso(resp.motivo ?? `${pedido.nombre} ya está en la pantalla.`); if (!resp.motivo) setHoja("mando");
  }, [resp, pedido]); // eslint-disable-line react-hooks/exhaustive-deps
  const pedir = (p: Pedido, nombre: string) => { vibrar(12); setPedido({ n: Date.now(), g: textoPedido(p), nombre }); };
  // Lo que se eligió en «Juego rápido» antes de tener pantalla: se pide en cuanto este celular manda.
  const puedeAbrir = enMenu && alcance === "todo";
  useEffect(() => { if (!puedeAbrir) return; const p = tomarEspera(); if (p) pedir(p, tarjetaDe(p)?.nombre ?? "El juego"); }, [puedeAbrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const cambiarParado = () => { guardarParado(!parado); setParado(!parado); };
  if (hoja !== "mando") return (
    <RaizDS className="alv az mc-raiz mh-raiz">
      <div className="mh" style={varsColor(color)}>
        {hoja === "juegos" ? <HojaJuegos gente={miembros.length} abriendo={!!pedido} alPedir={pedir} motivo={alcance !== "todo" ? "Lo abre quien tiene el mando" : enMenu ? null : "Primero terminen la partida"} />
          : hoja === "sala" ? <HojaSala codigo={codigo} miembros={miembros} yo={yo} pantalla={pantalla} prestar={prestar} />
          : <HojaTu yo={mio} acostado={!parado} alAcostar={manda && !acostado ? cambiarParado : undefined} alVerAqui={() => verAqui(true)} alIr={a => { menuVoluntario = true; ir(a); }} alSalir={alSalir} />}
        <BarraMando hoja={hoja} alCambiar={setHoja} />
      </div>
    </RaizDS>
  );
  return (
    <RaizDS className="alv az mc-raiz">
      <div ref={caja} className={"mc" + (manda ? "" : " mira") + (acostado || girado ? " hor" : "") + (girado ? " girado" : "")} style={varsColor(color)}>
        <header className="mc-top">
          {mio && <Burbuja p={{ id: yo, nombre: mio.nombre, figura: mio.figura, color }} tamano={44} />}
          <span className="mc-quien"><b>{mio?.nombre ?? "Jugador"}</b><small role="status">{pantalla.titulo || "Mira la pantalla"}</small></span>
        </header>
        {manda && <>{boton("l1", "mc-lr l", "L1")}{boton("r1", "mc-lr r", "R1")}</>}
        <div className="mc-izq">
          {manda && <Palanca girado={girado} dar={dar} />}
          <div className="mc-cruz" role="group" aria-label="Animar a tu personaje">
            {GESTOS.map(([lado, g, ico, txt]) => <button key={g} type="button" className={"mc-b mc-f " + lado} aria-label={txt} title={txt} {...pulsacion(g, () => animar(g))}><Ico id={ico} /></button>)}
            <button type="button" className="mc-b mc-f mc-rueda" aria-label="Todas las animaciones" title="Todas las animaciones" {...pulsacion("rueda", abrirRueda)}><Ico id="estrella" /></button>
          </div>
        </div>
        {manda ? <div className="mc-der">
          <div className="mc-rombo" role="group" aria-label="Botones">{(["t", "c", "o", "x"] as const).map(b => boton(b, `mc-s ${b}`, <Ficha b={b} />))}</div>
          <Palanca derecha girado={girado} dar={dar} />
        </div> : <div className="mc-mira"><Ico id="tv" color /><b>Mira la pantalla</b><p>{enLobby ? "El anfitrión arma la partida." : "Aquí sale lo tuyo cuando te toque."}</p></div>}
        {(alControl || enMenu) && <button type="button" className="mc-pausa" aria-label={alControl ? "Pausa y control de la partida" : "Sala"} {...pulsacion("pausa", () => { vibrar(12); if (alControl) alControl(); else setHoja("sala"); })}><Ico id={alControl ? "pausa" : "menu"} /></button>}
        {conTexto && <form className="mc-texto" onSubmit={e => { e.preventDefault(); dar("x"); (document.activeElement as HTMLElement | null)?.blur(); }}>
          <input value={texto} maxLength={120} aria-label="Escribe para la pantalla" placeholder="Escribe aquí" autoComplete="off" onChange={e => { setTexto(e.target.value); escribir(e.target.value); }} />
        </form>}
        <footer className="mc-pie">
          {enLobby && <button type="button" className={"mc-listo" + (mio?.listo ? " si" : "")} {...pulsacion("listo", alListo)}><Ico id="si" /> {mio?.listo ? "Ya estoy listo" : "¡Listo!"}</button>}
          <BarraMando hoja="mando" alCambiar={setHoja} />
        </footer>
        {manda && <GuiaDon tema="mando" dentro />}
        <RuedaFigura ref={rueda} jugador={yo} figura={mio?.figura} />
      </div>
    </RaizDS>
  );
}

/** En los menús normales con una pantalla esperándote: el camino de regreso. Al empezar la partida, te regresa solo. */
export function RegresoAlMando({ uid, figura }: { uid: string; figura?: unknown }) {
  const { ruta } = useRuta(), s = useSalaRecordada(), fuera = !!s && !["sala", "tv", "control", "configurar", "party", "formas", "rapido"].includes(ruta);
  const { pantalla } = useMandoDeSala(fuera ? s?.id : undefined, uid), ve = pantalla?.ve, antes = useRef<string>();
  useEffect(() => {
    if (!fuera) { antes.current = undefined; return; }
    if (!ve && antes.current === "tv") { menuVoluntario = false; antes.current = undefined; }
    if (debeVolverAlMando(fuera, ve, antes.current, menuVoluntario) && s) { verAqui(false); aviso("La partida está en la pantalla."); ir("sala", s.codigo); }
    if (ve) antes.current = ve;
  }, [fuera, ve]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!fuera || !s || !pantalla) return null;
  return <div className="D az"><button type="button" className="mc-volver" onClick={() => ir("sala", s.codigo)}><Ico id="control" /> Volver al mando</button><Suspense fallback={null}><EscuchaParty salaId={s.id} rol="mando" figura={figura} /></Suspense></div>;
}

/** Con «Ver aquí» puesto, el camino de regreso al mando. */
export function VolverAlMando() {
  const hay = useHayPantalla(), aqui = useVerAqui();
  return hay && aqui ? <div className="D az"><button type="button" className="mc-volver" onClick={() => verAqui(false)}><Ico id="tv" /> Volver al mando</button></div> : null;
}
