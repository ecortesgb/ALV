// Inicio de ALV: foro de piezas en movimiento con tu figura al centro, pestañas y botones de videojuego (estilo aprobado por
// Elías, 23 dic 2026; antes «La Azotea»). Las secciones se asoman sin entrar: cada una
// trae su pared, su cámara y su vista previa; se entra con el botón grande. Mismos datos y acciones.
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { figuraActiva, useCapsulas, useFoto } from "../../app/figura3d";
import { horaDePrueba, useMomentoDia } from "../../app/horaDelDia";
import { abrirChat, useFigurasDe, useHubVivo } from "../../app/hubVivo";
import { useLobby } from "../../app/lobby";
import { movimientoReducido } from "../../app/preferencias";
import { leerForma, ponerForma } from "../../app/forma";
import { usePuedeEmpezar } from "../../app/anfitrion";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { useVidaPropia } from "../../app/vidaPerfil";
import { asomar, useAsomada } from "../../foro/asomada";
import type { SeccionForo } from "../../foro/dibujos";
import { foroMenu, sitioMenu } from "../../foro/ForoMenu";
import { colgarRetratos } from "../../foro/muestras";
import { enlace, type SalaV } from "../../servicios/enlace";
import { Marco, Retrato } from "../comun";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { NieveTemporada } from "../clima/Nieve";
import { useRecursos } from "../Recursos";
import { CabeceraJugador, RecursosAzotea } from "./Cabecera";
import { EscenaAzotea, type AccionFigura, type MandoAzotea } from "./EscenaAzotea";
import { BotonMando, irPestana, PESTANAS, PestanasMenu } from "./Mando";
import { DatoSeccion, VISTAS } from "./VistaPrevia";
import { BotonArena } from "../arena/Arena";
import { AMBIENTE_FORO, escenarioActual, type MomentoAzotea } from "./paquetes";
import "./azotea.css";
import "./hub.css";

/**
 * Momento del escenario: el de la app (día, atardecer, noche) y, dentro del día, la tarde de 15:00 a 18:00.
 * PROPUESTA de corte. Se revisa cada minuto; ?hora= sirve para probar.
 */
export function useMomentoAzotea(): MomentoAzotea {
  const m = useMomentoDia();
  const minutos = () => horaDePrueba(location.search) ?? (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })();
  const [min, setMin] = useState(minutos);
  useEffect(() => { const t = setInterval(() => setMin(minutos()), 60000); return () => clearInterval(t); }, []);
  return m === "dia" && min >= 15 * 60 ? "tarde" : m;
}

const MuestrasMenu = lazy(() => import("./MuestrasMenu"));

/** Gesto de tu figura al asomarte a cada pestaña. */
const REACCION: Record<SeccionForo, AccionFigura> = { jugar: "listo", personaje: "mirarse", tienda: "frotar", coleccion: "orgullo", ranking: "flexionar", logros: "orgullo" };

/** Tus otras figuras guardadas, retratadas para el vestidor del menú (foro/lugares.ts). Se piden cuando el inicio ya cargó. */
function RetratosVestidor({ uid }: { uid: string }) {
  const c = useCapsulas(uid), otras = c.slots.flatMap((x, i) => (x?.figura && i !== c.activa ? [x.figura] : []));
  const a = useFoto(otras[0], undefined, "busto"), b = useFoto(otras[1], undefined, "busto"), d = useFoto(otras[2], undefined, "busto");
  useEffect(() => { colgarRetratos([a, b, d].filter((x): x is string => x !== null)); }, [a, b, d]);
  return null;
}

/** `oculto`: el HUB sigue montado (escondido y en pausa) mientras se ve otra pantalla del menú, para no volver a armar
 *  la escena 3D al regresar (velocidad, 28 nov). Ver App.tsx. */
export function HubAzotea({ oculto = false }: { oculto?: boolean } = {}) {
  const s = useSesion();
  const r = useRecursos();
  const f = figuraActiva(useCapsulas(s.uid));
  // Vida automática de tu figura según su personalidad (etapa 3): la decide este aparato.
  useVidaPropia({ activo: !oculto, jugador: s.uid, figura: f, contexto: "hub" });
  const mando = useRef<MandoAzotea>(null), rueda = useRef<MandoRueda>(null);
  const vivo = useHubVivo();

  const [sala, setSala] = useState<SalaV | null>(null);
  useEffect(() => { if (oculto) return; let v = true; void enlace.miSala(leerForma()).then(x => { if (v) setSala(x); }); return () => { v = false; }; }, [s.uid, oculto]);
  const lobby = useLobby(), puede = usePuedeEmpezar();

  // El chat tapa el foro: la figura y las piezas dejan de dibujarse mientras está abierto.
  const quieto = vivo.abierto || oculto;
  // Al irse a otra pantalla (el HUB se queda escondido) el chat se cierra: si no, seguía «abierto», los mensajes nuevos se
  // daban por leídos sin verse y al volver reaparecía encima del HUB (auditoría 28 nov).
  useEffect(() => { if (oculto) void abrirChat(false); }, [oculto]);

  const [sale, setSale] = useState(false);
  // La sección asomada: su pared y su cámara las pone ForoMenu.tsx; aquí tu figura voltea a la pestaña y reacciona.
  const sec = useAsomada(), previa = sec === "jugar" ? null : VISTAS[sec], caja = useRef<HTMLDivElement>(null), vista = useRef(sec);
  // El escenario es largo: lo nuevo entra por el lado hacia el que caminas (hub.css lo lee en --desde).
  const numero = PESTANAS.findIndex(p => p.id === sec), paso = useRef({ n: numero, hacia: -1 });
  if (paso.current.n !== numero) paso.current = { n: numero, hacia: numero > paso.current.n ? 1 : -1 };
  // Tu figura está en Jugar y en Personaje; en los demás lugares, cuando ya salió de cuadro, descansa.
  useEffect(() => {
    if (quieto || sec === "jugar" || sec === "personaje") { mando.current?.pausa(quieto); return; }
    const t = setTimeout(() => mando.current?.pausa(true), 1400); return () => clearTimeout(t);
  }, [quieto, sec]);
  const [listo, setListo] = useState(false), [paseo, setPaseo] = useState(false);
  useEffect(() => { if (sec !== "jugar") setPaseo(true); }, [sec]);
  useEffect(() => { const t = setTimeout(() => setListo(true), 2500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const suelta = () => { mando.current?.mirarA(null); mando.current?.accion(null); };
    const cambio = vista.current !== sec; vista.current = sec;
    if (oculto) return;
    if (!cambio) { suelta(); return; }
    const p = caja.current?.querySelector(".mn-tabs [aria-current]")?.getBoundingClientRect();
    if (p) mando.current?.mirarA({ x: p.left + p.width / 2, y: p.top + p.height / 2 });
    mando.current?.accion(REACCION[sec]);
    const t = setTimeout(suelta, 2600); return () => clearTimeout(t);
  }, [sec, oculto]);
  /** Elegir pestaña no entra. Escondido (L2/R2 desde una pantalla sin pestañas propias) regresa al menú con esa asomada. */
  const elegir = (id: SeccionForo) => {
    if (sale) return;
    if (oculto) { irPestana(PESTANAS.find(p => p.id === id)!.ruta); return; }
    asomar(id);
    // El foco pasa al botón grande: otra vez Enter y entra.
    if (caja.current?.querySelector(".mn-tabs")?.contains(document.activeElement)) caja.current.querySelector<HTMLElement>(".hub-ya")?.focus({ preventScroll: true });
  };
  // En el celular se pasa de una a otra deslizando; el arrastre lento sigue girando a tu figura.
  const dedo = useRef<{ x: number; y: number; t: number } | null>(null);
  const baja = (e: ReactPointerEvent) => { dedo.current = e.pointerType === "touch" && e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; };
  const sube = (e: ReactPointerEvent) => {
    const d = dedo.current; dedo.current = null; if (!d || oculto) return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (performance.now() - d.t > 300 || Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 1.6) return;
    const n = PESTANAS.findIndex(p => p.id === sec); elegir(PESTANAS[(n + (x < 0 ? 1 : -1) + PESTANAS.length) % PESTANAS.length]!.id);
  };

  // «¡Jugar!» siempre abre Modos de juego (Elías, 22 nov). Entra con un solo toque; las piezas brincan al salir.
  const salida = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (oculto) { clearTimeout(salida.current); setSale(false); }
    return () => clearTimeout(salida.current);
  }, [oculto]);
  const jugar = () => {
    if (sale) return;
    if (movimientoReducido()) { ir("modos"); return; }
    setSale(true); foroMenu.current?.fiesta(); mando.current?.accion("listo");
    salida.current = setTimeout(() => { setSale(false); ir("modos"); }, 430);
  };
  /** Entrar a la sección asomada: la cámara se acerca y se abre la pantalla. */
  const entrar = () => {
    const ruta = PESTANAS.find(p => p.id === sec)!.ruta;
    if (sale) return;
    if (movimientoReducido()) { ir(ruta); return; }
    setSale(true); foroMenu.current?.vista("entra"); mando.current?.accion("listo");
    salida.current = setTimeout(() => { setSale(false); ir(ruta); }, 340);
  };
  const hayLobby = Boolean(sala || lobby);
  const sub = sala ? "Tu lobby sigue abierto" : lobby ? "Tus amigos te esperan" : !puede ? "Entras cuando el administrador abra su sala" : "Juegos de mesa, minijuegos y retos";
  const accion = sala ? "Volver al lobby" : lobby ? "Unirme al lobby" : "¡Jugar!";
  const abrirGestos = () => {
    const c = document.querySelector(".hub .az-figura")?.getBoundingClientRect();
    if (c) rueda.current?.abrir(c.left + c.width / 2, c.top + c.height * .55);
  };

  return (
    <Marco clase="az hub" fondo={<></>}>
      <NieveTemporada />
      <div ref={caja} style={{ "--desde": `${paso.current.hacia * 90}px` } as CSSProperties} className={"hub-caja" + (oculto ? "" : " entra") + (previa ? " asoma" : "") + (sale && previa ? " entrando" : "")} data-mando onPointerDownCapture={baja} onPointerUpCapture={sube} onPointerCancelCapture={() => { dedo.current = null; }}>
        <EscenaAzotea ref={mando} id={s.uid} figura={f} ambiente={AMBIENTE_FORO} plataforma={escenarioActual().plataforma} vida="hub" sitio={sitioMenu} onToque={(x, y) => rueda.current?.abrir(x, y)} />
        {listo && !oculto && <RetratosVestidor uid={s.uid} />}
        {paseo && !oculto && <Suspense fallback={null}><MuestrasMenu uid={s.uid} /></Suspense>}
        <RuedaFigura ref={rueda} jugador={s.uid} figura={f} pistaSobre=".hub .az-figura" />
        <header className="hub-top">
          <PestanasMenu activa={sec} alElegir={elegir} flechas />
          <RecursosAzotea monedas={r.monedas} puntos={r.puntos} />
        </header>
        <CabeceraJugador id={s.uid} nombre={s.nombre} figura={f} nivel={r.nivel} xp={r.xp} costo={r.costo} />
        <section className="hub-jugar" aria-label={previa?.titulo ?? "Jugar"}>
          <h1 key={"t" + sec} className={previa ? "largo" : undefined}>{previa?.titulo ?? "Arma la fiesta"}</h1>
          {previa ? <div key={"d" + sec} className="hub-previa" role="status"><p>{previa.texto}</p>{!oculto && <DatoSeccion sec={sec} uid={s.uid} />}</div>
            : <p key="sub" className={"hub-sub" + (hayLobby ? " lobby-activo" : "")} role="status">{sub}</p>}
          <BotonMando key="ya" b="x" grande className={"hub-ya" + (previa ? " hub-entrar" : "") + (sale ? " carga" : "")} disabled={sale} aria-busy={sale} onClick={previa ? entrar : jugar}>{previa?.entrar ?? accion}</BotonMando>
          {previa ? <div key="otra" className="hub-fila"><BotonMando b="o" className="hub-regresa" disabled={sale} onClick={() => elegir("jugar")}>Volver a Jugar</BotonMando></div> : <div key="fila" className="hub-fila">
            {puede && <><BotonMando b="t" className="hub-solo" onClick={() => { ponerForma(null); ir("formas"); }} disabled={sale}>Cambiar modo</BotonMando></>}
            <button type="button" className="mn-b hub-animar" data-gestos="" onClick={abrirGestos}><i className="mn-cruz" aria-hidden="true" /><b>Animar</b></button>
            <BotonChat mando={mando} />
          </div>}
        </section>
        {puede && <BotonArena alEntrar={() => ir("arena")} />}
      </div>
    </Marco>
  );
}

/** Chat: quién está en línea (caras con punto verde) y mensajes sin leer. Abre el chat que ya existe. */
function BotonChat({ mando }: { mando: React.RefObject<MandoAzotea> }) {
  const v = useHubVivo();
  const s = useSesion();
  const otros = v.enLinea.filter(p => p.id !== s.uid);
  const figs = useFigurasDe(otros.map(p => p.id));
  const caras = otros.slice(0, 2), mas = otros.length - caras.length;
  return (
    <BotonMando b="c" className="hub-chat" onClick={() => void abrirChat(true)}
      onPointerEnter={e => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); mando.current?.mirarA({ x: r.left, y: r.top + r.height / 2 }); mando.current?.accion("saludar"); }}
      onPointerLeave={e => { if (e.pointerType === "mouse") mando.current?.mirarA(null); }}
      aria-label={`Chat. ${v.enLinea.length} en línea${v.sinLeer ? `, ${v.sinLeer} sin leer` : ""}`}>
      <b>Chat</b>
      {caras.length > 0 && <span className="hub-caras" aria-hidden="true">
        {caras.map(p => figs.get(p.id) ? <Retrato key={p.id} id={p.id} figura={figs.get(p.id)} nombre={p.nombre} size={34} /> : <i key={p.id}>{p.nombre.slice(0, 1).toUpperCase()}</i>)}
        {mas > 0 && <i>+{mas}</i>}
      </span>}
      {/* Conteo siempre visible: punto verde y cuántos están conectados (contándote a ti). */}
      <span className="hub-conteo" aria-hidden="true"><i />{v.enLinea.length}</span>
      {v.sinLeer > 0 && <span className="hub-sin-leer" aria-hidden="true">{v.sinLeer > 9 ? "9+" : v.sinLeer}</span>}
    </BotonMando>
  );
}
