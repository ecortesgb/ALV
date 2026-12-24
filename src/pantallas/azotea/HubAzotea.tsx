// Inicio de ALV: foro de piezas en movimiento con tu figura al centro, pestañas y botones de videojuego (estilo aprobado por
// Elías, 23 dic 2026; antes «La Azotea»). La pared cambia de dibujo al asomarse a cada sección. Mismos datos y acciones.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hoyMexico, retosDelDia } from "../../content/rarezas";
import { modoCorteV3 } from "../../personajes/integracion";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { horaDePrueba, useMomentoDia } from "../../app/horaDelDia";
import { abrirChat, useFigurasDe, useHubVivo } from "../../app/hubVivo";
import { useLobby } from "../../app/lobby";
import { movimientoReducido } from "../../app/preferencias";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { useVidaPropia } from "../../app/vidaPerfil";
import { Icono } from "../../ds";
import { Ico } from "../../ds/Ico";
import type { SeccionForo } from "../../foro/dibujos";
import { foroMenu, sitioMenu } from "../../foro/ForoMenu";
import { useMiAro } from "../../servicios/aros";
import { enlace, type SalaV } from "../../servicios/enlace";
import { Marco, Retrato } from "../comun";
import { RuedaFigura, type MandoRueda } from "../gestos/RuedaFigura";
import { TemporadaNavidad } from "../navidad/Navidad";
import { useRecursos } from "../Recursos";
import { PanelChat } from "../Vivo";
import { CabeceraJugador, RecursosAzotea } from "./Cabecera";
import { EscenaAzotea, type AccionFigura, type MandoAzotea } from "./EscenaAzotea";
import { BotonMando, PestanasMenu } from "./Mando";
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

function faltaParaManana(ahora = new Date()): string {
  const mx = new Date(ahora.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
  const min = 24 * 60 - (mx.getHours() * 60 + mx.getMinutes());
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}

/** Gesto de tu figura al asomarte a cada pestaña. */
const REACCION: Record<SeccionForo, AccionFigura> = { jugar: "listo", personaje: "mirarse", tienda: "frotar", ranking: "flexionar", logros: "orgullo" };

/** `oculto`: el HUB sigue montado (escondido y en pausa) mientras se ve otra pantalla del menú, para no volver a armar
 *  la escena 3D al regresar (velocidad, 28 nov). Ver App.tsx. */
export function HubAzotea({ oculto = false }: { oculto?: boolean } = {}) {
  const s = useSesion();
  const r = useRecursos();
  const miAro = useMiAro();
  const f = figuraActiva(useCapsulas(s.uid));
  // Vida automática de tu figura según su personalidad (etapa 3): la decide este aparato.
  useVidaPropia({ activo: !oculto, jugador: s.uid, figura: f, contexto: "hub" });
  const mando = useRef<MandoAzotea>(null), rueda = useRef<MandoRueda>(null);
  const vivo = useHubVivo();

  const [sala, setSala] = useState<SalaV | null>(null);
  useEffect(() => { if (oculto) return; let v = true; void enlace.miSala().then(x => { if (v) setSala(x); }); return () => { v = false; }; }, [s.uid, oculto]);
  const lobby = useLobby();

  // El chat tapa el foro: la figura y las piezas dejan de dibujarse mientras está abierto.
  const quieto = vivo.abierto || oculto;
  useEffect(() => { mando.current?.pausa(quieto); }, [quieto]);
  // Al irse a otra pantalla (el HUB se queda escondido) el chat se cierra: si no, seguía «abierto», los mensajes nuevos se
  // daban por leídos sin verse y al volver reaparecía encima del HUB (auditoría 28 nov).
  useEffect(() => { if (oculto) abrirChat(false); }, [oculto]);

  // Asomarse a una pestaña voltea la pared a esa sección y tu figura reacciona; al salir, la pared regresa.
  // Escondido ya no manda en la pared: es de la sección que se está viendo (ForoMenu.tsx).
  const regreso = useRef(0), fuera = useRef(oculto); fuera.current = oculto;
  const volver = () => { if (fuera.current) return; foroMenu.current?.ir("jugar"); mando.current?.mirarA(null); mando.current?.accion(null); };
  const asomar = (sec: SeccionForo | null, caja?: DOMRect) => {
    clearTimeout(regreso.current);
    if (fuera.current) return;
    if (!sec || !caja) { regreso.current = window.setTimeout(volver, 250); return; }
    const x = caja.left + caja.width / 2, y = caja.top + caja.height / 2;
    foroMenu.current?.ir(sec, x, y); mando.current?.mirarA({ x, y }); mando.current?.accion(REACCION[sec]);
  };
  useEffect(() => { if (!oculto) volver(); return () => clearTimeout(regreso.current); }, [oculto]);

  // «¡Jugar!» siempre abre Modos de juego (Elías, 22 nov). Las piezas brincan mientras el botón se llena.
  const [sale, setSale] = useState(false);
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
  const hayLobby = Boolean(sala || lobby);
  const sub = sala ? "Tu lobby sigue abierto" : lobby ? "Tus amigos te esperan" : "Con amigos: local, en línea o físico";
  const accion = sala ? "Volver al lobby" : lobby ? "Unirme al lobby" : "¡Jugar!";
  const abrirGestos = () => {
    const c = document.querySelector(".hub .az-figura")?.getBoundingClientRect();
    if (c) rueda.current?.abrir(c.left + c.width / 2, c.top + c.height * .55);
  };

  return (
    <Marco clase="az hub" fondo={<></>}>
      <TemporadaNavidad />
      <div className={"hub-caja" + (oculto ? "" : " entra")} data-mando>
        <EscenaAzotea ref={mando} id={s.uid} figura={f} ambiente={AMBIENTE_FORO} plataforma={escenarioActual().plataforma} vida="hub" sitio={sitioMenu} onToque={(x, y) => rueda.current?.abrir(x, y)} />
        <RuedaFigura ref={rueda} jugador={s.uid} figura={f} pistaSobre=".hub .az-figura" />
        <header className="hub-top">
          <PestanasMenu activa="jugar" alAsomar={asomar} />
          <RecursosAzotea monedas={r.monedas} puntos={r.puntos} />
        </header>
        <CabeceraJugador id={s.uid} nombre={s.nombre} figura={f} nivel={r.nivel} xp={r.xp} costo={r.costo} aro={miAro} />
        {!modoCorteV3() && <div className="hub-retos"><Boleto compacto /></div>}
        <section className="hub-jugar" aria-label="Jugar">
          <h1>Arma la fiesta</h1>
          <p className={"hub-sub" + (hayLobby ? " lobby-activo" : "")} role="status">{sub}</p>
          <BotonMando b="x" grande className={"hub-ya" + (sale ? " carga" : "")} onClick={jugar} disabled={sale} aria-busy={sale}>{accion}</BotonMando>
          <div className="hub-fila">
            <button type="button" className="mn-b hub-solo" onClick={() => ir("solo")} disabled={sale}><Ico id="control" /><b>Jugar solo</b></button>
            <BotonMando b="t" onClick={abrirGestos}>Gestos</BotonMando>
            <BotonChat mando={mando} />
          </div>
        </section>
      </div>
      {vivo.abierto && <PanelChat />}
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
    <BotonMando b="c" className="hub-chat" onClick={() => abrirChat(true)}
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

/** Lo que va del día en Ciudad de México (0 a 1): llena la barra del reto. */
function avanceDelDia(ahora = new Date()): number {
  const mx = new Date(ahora.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
  return (mx.getHours() * 60 + mx.getMinutes()) / 1440;
}

/**
 * Retos del día bajo el logo (de 1 a 3, `retosDelDia`): cada uno en su tarjeta, con un regalo distinto. El primero es
 * el diario (con la barra que se vacía con el día y el reloj); los demás son retos de combinación. Tocar una tarjeta
 * abre el personalizador, donde se cumplen. En celular quedan plegados (regalo, cuántos y el reloj) y se abren al tocar.
 */
function Boleto({ compacto }: { compacto: boolean }) {
  // ?fecha=AAAA-MM-DD solo para revisar cómo se ven otros días (1, 2 o 3 retos).
  const prueba = new URLSearchParams(location.search).get("fecha");
  const hoy = prueba && /^\d{4}-\d{2}-\d{2}$/.test(prueba) ? prueba : hoyMexico();
  const retos = retosDelDia(hoy);
  const [falta, setFalta] = useState(faltaParaManana);
  const [avance, setAvance] = useState(avanceDelDia);
  const [abierto, setAbierto] = useState(false);
  const [nuevo] = useState(() => { try { const k = "alv-reto-visto-" + hoy; if (localStorage.getItem(k)) return false; localStorage.setItem(k, "1"); return true; } catch { return false; } });
  useEffect(() => { const t = setInterval(() => { setFalta(faltaParaManana()); setAvance(avanceDelDia()); }, 30000); return () => clearInterval(t); }, []);
  // Regalo distinto por tarjeta, y que cambie de un día a otro.
  const dia = Number(hoy.replace(/-/g, "")) || 0;
  const regalo = (k: number) => `${import.meta.env.BASE_URL}arte/ui/hub/regalo-${((dia + k) % 6) + 1}.webp`;
  if (compacto && !abierto) return (
    <button type="button" className="az-reto plegado" aria-expanded={false} onClick={() => setAbierto(true)}
      aria-label={`${retos.length === 1 ? "Reto del día" : `${retos.length} retos de hoy`}. Ver`}>
      <span className="az-reto-regalo"><img decoding="async" className="az-ico az-ico-arte" src={regalo(0)} alt="" draggable={false} /></span>
      {retos.length > 1 && <span className="az-reto-cuantos">{retos.length}</span>}
      <span className="az-reto-pie"><span className="az-reloj"><Icono id="clock" />{falta}</span></span>
    </button>
  );
  return (
    <div className={"az-retos" + (compacto ? " abiertos" : "")}>
      {retos.map((reto, k) => {
        const mini = `${import.meta.env.BASE_URL}arte/piezas/${reto.premio.toLowerCase().replace(/_/g, "-")}.webp`;
        const diario = k === 0;
        return (
          <button key={reto.id} type="button" className={"az-reto" + (diario ? " diario" : " extra")} style={{ "--k": k } as CSSProperties} onClick={() => ir("personalizar")}
            aria-label={`${diario ? "Reto del día" : "Reto"}: ${reto.nombre}. ${reto.texto} Abrir el personalizador`}>
            <span className="az-reto-regalo"><img decoding="async" className="az-ico az-ico-arte" src={regalo(k)} alt="" draggable={false} /></span>
            <span className="az-reto-txt">
              <small>{diario ? "¡Reto del día!" : "Reto extra"}{diario && nuevo && <em className="az-nuevo">Nuevo</em>}</small>
              <b>{reto.nombre}</b>
              <span>{reto.texto}</span>
            </span>
            <span className="az-reto-premio" title="Premio"><img decoding="async" src={mini} alt="" onError={e => { const c = e.currentTarget.parentElement; if (c) c.style.display = "none"; }} /></span>
            {diario && <span className="az-reto-pie">
              <span className="az-reto-barra" aria-hidden="true"><i style={{ transform: `scaleX(${(1 - avance).toFixed(3)})` }} /></span>
              <span className="az-reloj"><Icono id="clock" />{falta}</span>
            </span>}
          </button>
        );
      })}
      {compacto && <button type="button" className="az-retos-cerrar" onClick={() => setAbierto(false)} aria-label="Cerrar los retos">×</button>}
    </div>
  );
}
