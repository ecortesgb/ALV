// El celular como control de consola (Elías, 24 dic 2026; acomodo de control con logo, 26 dic): lo que pasa se ve en la
// pantalla; aquí solo hay botones. Siempre va acostado: si el celular no gira solo, se dibuja girado.
// Cambia a lo suyo solo cuando esa persona tiene algo que ver o contestar (necesitaCelular).
import { usePuedeEmpezar } from "../../app/anfitrion";
import { MenuAlv, type OpcionAlv } from "./MenuAlv";
import type { PerfilGuardado } from "../../servicios/perfiles";
import { ponerForma } from "../../app/forma";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as Toque, type ReactNode } from "react";
import { pulsar, traducir, type BotonMando } from "../../app/mando";
import { ajustesMando, alCambiarMando, FUNCIONES, type BotonFisico } from "../../app/mandoAjustes";
import { completaSola, ponerCompleta } from "../../app/pantallaCompleta";
import { AyudaCompleta, useCompleta } from "../lobby/BotonesPantalla";
import { ponerEnEspera } from "../../servicios/mandoSala";
import { vibrar } from "../../app/preferencias";
import { colorDe, varsColor } from "../../app/colorJugador";
import { ir, useRuta, type Ruta } from "../../app/rutas";
import type { AvisoPantalla, BotonPestana } from "../../app/pantallaMando";
import type { Miembro } from "../../servicios/enlace";
import { Ico } from "../../ds/Ico";
import { RaizDS } from "../../ds";
import { PESTANAS } from "../azotea/Mando";
import { srcLogoMando } from "../../app/estiloBotones";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { CATEGORIA_FLECHA, type Categoria } from "../gestos/categorias";
import { useMandoDeSala } from "../../servicios/mandoSala";
import { aviso } from "../comun";
import { debeVolverAlMando, leerPalanca, puedePulsar } from "./palanca";
import type { EnMando } from "../../juegos/general/SelectorComodines";
import { BarraMando, HojaJuegos, HojaSala, HojaTu, type Hoja } from "./HojasMando";
import { textoPedido, type Pedido } from "../../app/pedidoJuego";
import { tomarEspera } from "../../app/forma";
import { tarjetaDe } from "./catalogoMando";
import { useAvisoParty } from "../party/CargaParty";
import { guardarAviso } from "../party/alControl";
import { useHayPantalla, useSalaRecordada, useVerAqui, verAqui } from "./vista";
import "../azotea/azotea.css";
import { GuiaDon } from "../GuiaDon";
import { RespondeMando, type Contesta, type JuegoMando } from "./RespondeMando";
import "./mando-consola.css";
import "./mando-celular.css";

let menuVoluntario = false;

/** Las flechas de quien solo mira animan a su personaje: una escoge y la otra hace. Quien manda elige con ellas. */
const DE_FLECHA: Partial<Record<BotonMando, Categoria>> = CATEGORIA_FLECHA;
const FLECHAS = [["arr", "Arriba", "M12 6l7 9H5z"], ["izq", "Izquierda", "M6 12l9-7v14z"], ["der", "Derecha", "M18 12l-9 7V5z"], ["aba", "Abajo", "M12 18L5 9h14z"]] as const;
export const useAjustesMando = () => useSyncExternalStore(alCambiarMando, ajustesMando, ajustesMando);
/** Cuánto se sostiene SELECT para que salgan los comodines. */
const SOSTEN_MS = 420;
const ACOSTADO = "(orientation: landscape)";
const useAcostado = () => useSyncExternalStore(f => { const m = matchMedia(ACOSTADO); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(ACOSTADO).matches, () => false);

/** Joystick. Uno mueve lo elegido; el otro (`derecha`) gira al personaje y corre las listas. Sosteniéndolo se repite. */
function Palanca({ girado, dar, derecha, apagada }: { girado: boolean; dar: (b: BotonMando) => void; derecha?: boolean; apagada?: boolean }) {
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
  return <div ref={base} className={"pad-pal" + (apagada ? " apagado" : "")} role="group" aria-label={derecha ? "Palanca para girar al personaje" : "Palanca para elegir"} onContextMenu={e => e.preventDefault()}
    onPointerDown={e => { e.preventDefault(); if (dedo.current !== null) return; dedo.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } mover(e); }} onPointerMove={e => { if (e.pointerId === dedo.current) mover(e); }} onPointerUp={e => { if (e.pointerId === dedo.current) soltar(); }} onPointerCancel={e => { if (e.pointerId === dedo.current) soltar(); }} onLostPointerCapture={e => { if (e.pointerId === dedo.current) soltar(); }}>
    <i style={{ transform: `translate(${p.x}px, ${p.y}px)` }} /></div>;
}

export function MandoCelular({ nota, pantalla, alcance, miembros, yo, enLobby, alListo, alSalir, alCambiarPerfil, apretar, escribir, alControl, abrir, prestar, codigo, comodines, juego, cargando = false }: { /** La partida, para contestar con los botones. */ juego?: JuegoMando; /** En vez de «Mira la pantalla» mientras carga. */ nota?: string; /** La pantalla enseña la carga de un juego: aquí sigue el mando. */ cargando?: boolean;
  pantalla: AvisoPantalla; alcance: "todo" | "turno" | "nada"; miembros: Miembro[]; yo: string; enLobby: boolean; alListo: () => void; alSalir: () => void; /** Sin perfil: a escribir otro nombre. */ alCambiarPerfil: (p?: PerfilGuardado) => void;
  apretar: (b: BotonMando | BotonPestana) => void; escribir: (t: string) => void; codigo: string; abrir: (juego: string, n: number) => void; prestar: (a: string | null) => void; /** Solo el anfitrión, en partida. */ alControl?: () => void;
  /** En partida: tus comodines, que se abren con R1 o con SELECT sostenido. */ comodines?: (en: EnMando) => ReactNode;
}) {
  const mio = miembros.find(m => m.id === yo), rueda = useRef<MandoRueda>(null), caja = useRef<HTMLDivElement>(null), [texto, setTexto] = useState("");
  useEffect(() => { menuVoluntario = false; }, []);
  const conTexto = pantalla.texto !== null && alcance !== "nada", manda = alcance !== "nada";
  useEffect(() => { if (conTexto) setTexto(pantalla.texto ?? ""); }, [conTexto]); // eslint-disable-line react-hooks/exhaustive-deps
  const acostado = useAcostado(), girado = !acostado, a = useAjustesMando();
  const [abierta, setAbierta] = useState(false), [escribe, setEscribe] = useState(false), [menu, setMenu] = useState(false), [cartas, setCartas] = useState(false), [cuantas, setCuantas] = useState(0);
  const [turno, setTurno] = useState<Contesta | null>(null), contesta = manda && pantalla.caja ? null : turno; // con un cuadro abierto en la pantalla, los botones son de ese cuadro
  const cerrarCartas = useCallback(() => setCartas(false), []);
  useEffect(() => { if (!cuantas) setCartas(false); }, [cuantas]);
  const verCartas = () => { vibrar(25); rueda.current?.cerrar(); setCartas(true); };
  const espera = useRef(0);
  useEffect(() => () => clearTimeout(espera.current), []);
  useEffect(() => { if (!conTexto) setEscribe(false); }, [conTexto]);
  const completa = useCompleta();
  // Las barras del navegador estorban en el mando (Elías, 26 dic 2026): se quitan solas al primer toque.
  useEffect(() => {
    const f = (e: MouseEvent) => { removeEventListener("click", f, true); if (!(e.target as Element | null)?.closest?.("[data-completa]") && completaSola()) void ponerCompleta(); };
    addEventListener("click", f, true); return () => removeEventListener("click", f, true);
  }, []);
  const abrirRueda = (en?: Categoria) => { const c = caja.current; if (c) rueda.current?.abrir(c.clientWidth / 2, c.clientHeight * .36, en); };
  const enRueda = (cual: string) => document.querySelector(`.pad .rg [data-cual="${cual}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  const enElLobby = enLobby && pantalla.ve === "menu" && pantalla.titulo === "Lobby";
  /** START: en el lobby «¡Listo!», en la partida la pausa de quien manda, y en los menús el botón principal de la pantalla. */
  const empezar = () => { if (cargando) { if (manda) apretar("x"); return; } if (enElLobby && !mio?.listo) alListo(); else if (alControl) alControl(); else if (manda) apretar("start"); else if (enElLobby) alListo(); };
  const dar = (b: BotonMando) => {
    vibrar(12);
    if (abierta) { // el círculo está en este celular: aquí mismo se recorre
      const gajo = document.querySelector(`.pad .rg [data-flecha="${b}"]`);
      if (gajo) { gajo.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
      if (b === "sel" || b === "start" || b === "o") rueda.current?.cerrar(); else if (b === "c") rueda.current?.repetir();
      else if (b === "t") enRueda("cat:poderes"); else if (b === "l1") enRueda("volver"); else if (b === "r1") enRueda("mas");
      else if (b === "vizq" || b === "vder") apretar(b); else if (b.length === 3 || b === "x") pulsar(b);
      return;
    }
    const op = contesta?.ops.find(o => o.b === b);
    if (op) return contesta!.elegir(op);
    if (b === "sel") return abrirRueda();
    if (b === "start") return empezar();
    if (b === "x" && conTexto) return setEscribe(true);
    const g = DE_FLECHA[b];
    if (!manda && g) return abrirRueda(g);
    if (manda || b === "vizq" || b === "vder") apretar(b);
  };
  const pulsados = useRef(new Map<string, { id: number; el: HTMLButtonElement; /** Repite «sigue» mientras no sueltan el de aceptar: así se llenan los botones de dejar presionado. */ sigue?: number }>()), ultimos = useRef(new Map<string, number>());
  const soltarBotones = (id?: number) => { pulsados.current.forEach((p, clave) => { if (id === undefined || p.id === id) { p.el.classList.remove("toca"); clearInterval(p.sigue); pulsados.current.delete(clave); } }); };
  useEffect(() => {
    const arriba = (e: PointerEvent) => soltarBotones(e.pointerId), soltar = () => soltarBotones(), oculto = () => { if (document.hidden) soltar(); };
    addEventListener("pointerup", arriba); addEventListener("pointercancel", arriba); addEventListener("blur", soltar); addEventListener("pagehide", soltar);
    document.addEventListener("visibilitychange", oculto);
    return () => { soltar(); removeEventListener("pointerup", arriba); removeEventListener("pointercancel", arriba); removeEventListener("blur", soltar); removeEventListener("pagehide", soltar); document.removeEventListener("visibilitychange", oculto); };
  }, []);
  /** SELECT con comodines a la mano: un toque abre los movimientos al soltar; sosteniéndolo salen las cartas. */
  const conSosten = (p: ReturnType<typeof pulsacion>) => {
    const parar = () => { const habia = espera.current; clearTimeout(habia); espera.current = 0; return !!habia; };
    return { ...p,
      onPointerDown: (e: Toque<HTMLButtonElement>) => { p.onPointerDown(e); parar(); espera.current = window.setTimeout(() => { espera.current = 0; soltarBotones(); verCartas(); }, SOSTEN_MS); },
      onPointerUp: (e: Toque<HTMLButtonElement>) => { p.onPointerUp(e); if (parar()) dar("sel"); },
      onPointerCancel: (e: Toque<HTMLButtonElement>) => { parar(); p.onPointerCancel(e); },
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) dar("sel"); } };
  };
  const pulsacion = (clave: string, accion: () => void) => {
    const tocar = (el: HTMLButtonElement, id: number) => {
      const ahora = performance.now();
      if (!puedePulsar(pulsados.current.get(clave)?.id ?? null, ahora, ultimos.current.get(clave) ?? -Infinity)) return;
      ultimos.current.set(clave, ahora); pulsados.current.set(clave, { id, el, sigue: id >= 0 && traducir(clave as BotonMando) === "x" && manda && !contesta && !abierta && !conTexto ? window.setInterval(() => apretar("sigue"), 250) : undefined }); el.classList.add("toca"); accion();
      if (id === -1) setTimeout(() => { if (pulsados.current.get(clave)?.id === -1) soltarBotones(-1); }, 120);
    };
    return {
      onPointerDown: (e: Toque<HTMLButtonElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } tocar(e.currentTarget, e.pointerId); },
      onPointerUp: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId), onPointerCancel: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId), onLostPointerCapture: (e: Toque<HTMLButtonElement>) => soltarBotones(e.pointerId),
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) tocar(e.currentTarget, -1); }, onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  };
  const rotulo = (f: BotonMando) => !abierta && contesta?.ops.find(o => o.b === f)?.texto || (f === "sel" ? (abierta ? "Cerrar" : "Movimientos") : f === "start" ? (cargando ? manda ? "¡Iniciar!" : "" : enElLobby && !mio?.listo ? "¡Listo!" : alControl ? "Pausa" : manda ? "Jugar" : enElLobby ? "Ya no" : "") : FUNCIONES.menus[f] ?? "");
  const boton = (b: BotonFisico) => {
    const f = traducir(b), suya = !abierta && !!contesta?.ops.some(o => o.b === f), sirve = suya || (!contesta || abierta || !["x", "o", "t", "c"].includes(f)) && (abierta || manda) || f === "sel" || f === "start" && enElLobby && !cargando;
    return <button key={b} type="button" className={`pad-b l-${b}${suya ? " suya" : ""}${sirve ? "" : " apagado"}${f === "start" && (cargando ? manda : enElLobby && !mio?.listo) ? " ya" : ""}`} aria-label={rotulo(f) || FUNCIONES.menus[f]} {...(f === "sel" && cuantas && !abierta ? conSosten(pulsacion(b, () => {})) : pulsacion(b, () => (f === "r1" && cuantas && !abierta ? verCartas() : dar(f))))}>{(b === "sel" || b === "start") && <small>{rotulo(f)}</small>}</button>;
  };
  const palanca = (derecha: boolean) => <Palanca key={String(derecha)} derecha={derecha} girado={girado} dar={dar} apagada={!derecha && !manda && !abierta} />;
  const color = colorDe(yo, miembros.map(m => m.id));
  // Siempre se abre en el control (Elías, 26 dic 2026): Juegos, Sala y Tú salen solo al pedirlos con el botón ALV.
  const enMenu = pantalla.ve === "menu", [hoja, setHoja] = useState<Hoja>("mando");
  const veAntes = useRef(pantalla.ve);
  useEffect(() => { if (veAntes.current === pantalla.ve) return; veAntes.current = pantalla.ve; setHoja("mando"); }, [pantalla.ve]);
  useEffect(() => { if (cargando) { setHoja("mando"); setMenu(false); } }, [cargando]);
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
  const irA = (ruta: Ruta, arg?: string) => { menuVoluntario = true; ir(ruta, arg); };
  const puede = usePuedeEmpezar(), cambiarModo = () => { ponerForma(null); irA("formas"); };
  const elegirMenu = (o: OpcionAlv) => {
    setMenu(false);
    if (o === "modo") cambiarModo(); else setHoja(o);
  };
  // La tira de pestañas (Elías, 27 dic 2026): el mando no tiene L2 ni R2. Solo para quien manda y mientras la pantalla está en el menú.
  const tira = enMenu && alcance === "todo" && pantalla.pestana !== undefined && !cargando;
  if (hoja !== "mando") return (
    <RaizDS className="alv az mc-raiz mh-raiz">
      <div className="mh" style={varsColor(color)}>
        {hoja === "juegos" ? <HojaJuegos gente={miembros.length} abriendo={!!pedido} alPedir={pedir} motivo={alcance !== "todo" ? "Lo abre quien tiene el mando" : enMenu ? null : "Primero terminen la partida"} />
          : hoja === "sala" ? <HojaSala codigo={codigo} miembros={miembros} yo={yo} pantalla={pantalla} prestar={prestar} />
          : <HojaTu yo={mio} color={color} alVerAqui={() => verAqui(true)} alIr={irA} alModo={puede ? cambiarModo : undefined} alPerfil={() => alCambiarPerfil()} alSalir={alSalir} />}
        <BarraMando hoja={hoja} alCambiar={setHoja} />
      </div>
    </RaizDS>
  );
  return (
    <RaizDS className="alv az mc-raiz">
      <div ref={caja} className={"mc pad" + (girado ? " girado" : "") + (tira ? " con-tira" : "") + (abierta ? " rueda-abierta" : "")} style={varsColor(color)}>
        {tira && <nav className="pad-tira" aria-label="Pestañas del menú">{PESTANAS.map(p => <button key={p.id} type="button" disabled={pantalla.caja} aria-current={p.id === pantalla.pestana ? "page" : undefined}
          {...pulsacion("ir:" + p.id, () => { vibrar(12); rueda.current?.cerrar(); apretar(`ir:${p.id}`); })}>{p.texto}</button>)}</nav>}
        <div className="pad-cuerpo" data-mueve-rueda>
          {boton("l1")}{boton("r1")}
          <div className="pad-lado izq">
            {palanca(a.zurdo)}
            <div className="pad-cruz" role="group" aria-label="Flechas">{FLECHAS.map(([b, txt, d]) => <button key={b} type="button" className={"pad-f " + b} aria-label={txt} {...pulsacion(b, () => dar(b))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>)}</div>
          </div>
          <div className="pad-cen">
            <button type="button" className="pad-logo" aria-label="Menú de ALV" aria-expanded={menu} {...pulsacion("logo", () => { vibrar(12); rueda.current?.cerrar(); setMenu(true); })}><img src={srcLogoMando(a.logo)} alt="" draggable={false} /></button>
            {boton("sel")}{boton("start")}
            <p className="pad-dice" role="status">{juego && !cargando ? <RespondeMando {...juego} alCambiar={setTurno}><b>{cargando || manda ? pantalla.titulo.replace(/^Cargando /, "") || "ALV" : "Mira la pantalla"}</b><small>{cargando ? manda ? "START para iniciar" : nota ?? "Mira la pantalla" : mio?.nombre ?? "Jugador"}</small></RespondeMando> : <><b>{cargando || manda ? pantalla.titulo.replace(/^Cargando /, "") || "ALV" : "Mira la pantalla"}</b><small>{cargando ? manda ? "START para iniciar" : nota ?? "Mira la pantalla" : mio?.nombre ?? "Jugador"}</small></>}</p>
            {conTexto ? <button type="button" className="pad-pild ya" onClick={() => setEscribe(true)}>Escribir</button>
              : cuantas > 0 ? <button type="button" className="pad-pild ya" aria-label={`Comodines (${cuantas}). También con SELECT sostenido`} {...pulsacion("cartas", verCartas)}><Ico id="rayo" /> Comodines</button>
              : completa.sirve && <button type="button" className="pad-pild pad-completa" data-completa onClick={completa.tocar}>{completa.activa ? "Ver barras" : "Pantalla completa"}</button>}
          </div>
          <div className="pad-lado der">
            <div role="group" aria-label="Botones">{(["t", "c", "o", "x"] as const).map(boton)}</div>
            {palanca(!a.zurdo)}
          </div>
        </div>
        {menu && <MenuAlv yo={mio} miembros={miembros} codigo={codigo} color={color} enPartida={!enLobby} completa={completa} alElegir={elegirMenu} alPerfil={p => { setMenu(false); alCambiarPerfil(p); }} alCerrar={() => setMenu(false)} />}
        {comodines?.({ abierto: cartas, alCerrar: cerrarCartas, alPoder: setCuantas })}
        {manda && !abierta && !menu && !cartas && <GuiaDon tema="mando" dentro />}
        {completa.ayuda && <AyudaCompleta raiz={caja.current?.closest(".D") ?? document.body} alCerrar={() => completa.setAyuda(false)} />}
        <RuedaFigura ref={rueda} jugador={yo} figura={mio?.figura} fija alCambiar={setAbierta} />
      </div>
      {escribe && conTexto && <form className="mc-texto" onSubmit={e => { e.preventDefault(); setEscribe(false); }}>
        <label htmlFor="mc-escribe">{pantalla.titulo || "Escribe para la pantalla"}</label>
        <input id="mc-escribe" autoFocus value={texto} maxLength={120} placeholder="Escribe aquí" autoComplete="off" onChange={e => { setTexto(e.target.value); escribir(e.target.value); }} />
        <button type="submit"><Ico id="si" /> Listo</button>
      </form>}
    </RaizDS>
  );
}

const SIN_PANTALLA: AvisoPantalla = { ve: "menu", titulo: "Conectando…", alcance: { anfitrion: "", conAnfitrion: true, equipo: [], manda: null }, celulares: [], directos: [], respuesta: null, texto: null };
const nada = () => {};
/** El mando mientras la pantalla vuelve o abre: nunca se enseña otra cosa en medio (Elías, 26 dic 2026). */
export function MandoEspera({ codigo, yo = "", miembros = [], tarda = false, alSalir = nada, alCambiarPerfil = nada }: { codigo: string; yo?: string; miembros?: Miembro[]; tarda?: boolean; alSalir?: () => void; alCambiarPerfil?: (p?: PerfilGuardado) => void }) {
  // Una pantalla recién abierta con esta cuenta lo oye y se conecta sola (useCelularEnEspera).
  useEffect(() => { ponerEnEspera(true); return () => ponerEnEspera(false); }, []);
  return <MandoCelular cargando pantalla={tarda ? { ...SIN_PANTALLA, titulo: "La pantalla no contesta" } : SIN_PANTALLA} nota={tarda ? "Ábrela y elige «Pantalla», o toca ALV" : undefined} alcance="nada" miembros={miembros} yo={yo} enLobby alListo={nada} alSalir={alSalir} alCambiarPerfil={alCambiarPerfil} apretar={nada} escribir={nada} abrir={nada} prestar={nada} codigo={codigo} />;
}

/** En los menús normales con una pantalla esperándote: el camino de regreso. Al empezar la partida, te regresa solo. */
export function RegresoAlMando({ uid }: { uid: string }) {
  const { ruta } = useRuta(), s = useSalaRecordada(), fuera = !!s && !["sala", "tv", "control", "configurar", "party", "arena", "formas", "rapido"].includes(ruta);
  const { pantalla } = useMandoDeSala(fuera ? s?.id : undefined, uid), ve = pantalla?.ve, antes = useRef<string>();
  useEffect(() => {
    if (!fuera) { antes.current = undefined; return; }
    if (!ve && antes.current === "tv") { menuVoluntario = false; antes.current = undefined; }
    if (debeVolverAlMando(fuera, ve, antes.current, menuVoluntario) && s) { verAqui(false); aviso("La partida está en la pantalla."); ir("sala", s.codigo); }
    if (ve) antes.current = ve;
  }, [fuera, ve]); // eslint-disable-line react-hooks/exhaustive-deps
  // Empezó un minijuego en la pantalla: de los menús se regresa al mando, con el aviso guardado.
  const party = useAvisoParty(fuera ? s?.id : undefined);
  useEffect(() => { if (!party || !s) return; guardarAviso(s.id, party); verAqui(false); ir("sala", s.codigo); }, [party]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!fuera || !s || !pantalla) return null;
  return <div className="D az"><button type="button" className="mc-volver" onClick={() => ir("sala", s.codigo)}><Ico id="control" /> Volver al mando</button></div>;
}

/** Con «Ver aquí» puesto, el camino de regreso al mando. */
export function VolverAlMando() {
  const hay = useHayPantalla(), aqui = useVerAqui();
  return hay && aqui ? <div className="D az"><button type="button" className="mc-volver" onClick={() => verAqui(false)}><Ico id="tv" /> Volver al mando</button></div> : null;
}
