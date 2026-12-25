// «Elige cómo jugar» (decisión de Elías, 27 nov 2026; Maestro v1.67). «¡Jugar!» entra directo al lobby; ahí se juntan
// todos (registrados o creados en el momento) y, al «Continuar», el administrador elige el modo aquí, sin salir del lobby:
// ALV FÍSICO (herramientas para jugar en persona), ALV PARTY (Competitivo: Mini-Juegos) y ALV DESMADRE (En línea: cada quien
// en su celular, con o sin Pantalla). El modo queda en sessionStorage «alv-modo» = fisico | party | desmadre y lo lee el
// configurador. Modo libre (sala de pruebas de los personajes) va aparte, en el botón chico de abajo.
// Las ilustraciones de Elías van tal cual (628×936, marco y título dibujados; no se les pone texto encima).
// Sin código de sala (#/modos): entra al lobby como antes hacía «En línea».
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { ir } from "../../app/rutas";
import { olvidarPedido, pedidoDe } from "../../app/pedidoJuego";
import { useSesion } from "../../app/sesion";
import { useLatido } from "../../app/latido";
import { useLobby, useLobbyAbierto } from "../../app/lobby";
import { enTemporadaNavidad, guardarTemporada, preferenciaModo, useNavidad } from "../../app/temporada";
import { hayNube } from "../../servicios/cliente";
import { soyAdmin } from "../../servicios/admin";
import { enlace, type SalaV } from "../../servicios/enlace";
import { FondoPartida } from "../../foro/FondoPartida";
import type { SeccionPartida } from "../../foro/partida";
import { Marco, aviso } from "../comun";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "./modos.css";
const FiestaEnVivo = lazy(() => import("../fiesta-vivo/FiestaEnVivo").then(m => ({ default: m.FiestaEnVivo })));

const BASE = import.meta.env.BASE_URL;
const MENOS_MOV = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export type IdModo = "fisico" | "party" | "desmadre" | "tablero" | "navidad";
/** `arte` null: todavía sin ilustración (sale el sustituto con el nombre y un emoji). */
interface Modo { id: IdModo; nombre: string; lema: string; arte: string | null; emoji?: string; /** El arte no trae el nombre dibujado. */ rotulo?: boolean; /** Pared de piezas que se ve al asomarse a este modo. */ pared: SeccionPartida }
export const MODOS: Modo[] = [
  { id: "fisico", nombre: "ALV Físico", lema: "En persona: cartas, dados, palabras y preguntas", arte: "modo-alv-fisico", pared: "fiesta" },
  { id: "party", nombre: "ALV Party", lema: "Competitivo: Mini-Juegos de reflejos", arte: "modo-alv-party", pared: "accion" },
  { id: "desmadre", nombre: "ALV Desmadre", lema: "En línea: cada quien en su celular", arte: "modo-alv-desmadre", pared: "duelo" },
  { id: "tablero", nombre: "ALV Tablero", lema: "El plato fuerte: dado, ciudad, minijuegos y coronas", arte: "modo-tablero", pared: "noche" },
];
/** Solo en temporada (Elías, 24 dic 2026): los juegos navideños van aparte. Su nombre va encima con letra de la app. */
export const MODO_NAVIDAD: Modo = { id: "navidad", nombre: "NALVideños", lema: "En familia: regalos, villancicos, mímica y retos", arte: "modo-navidenos", pared: "navidad", rotulo: true };

/** Modo elegido para esta sala (lo deja la pantalla de modos). Por omisión, En línea. */
export function modoElegido(): IdModo {
  try { const m = sessionStorage.getItem("alv-modo"); return m === "fisico" || m === "party" || m === "tablero" || (m === "navidad" && enTemporadaNavidad()) ? m : "desmadre"; } catch { return "desmadre"; }
}

export function ModosJuego({ codigo }: { codigo?: string }) {
  return codigo ? <ElegirModo codigo={codigo} /> : <EntrarLobby />;
}

/** Sin sala: «¡Jugar!» lleva directo al lobby. Si hay uno abierto o ya estás en uno, adentro; si no, el administrador lo abre. */
function EntrarLobby() {
  const s = useSesion();
  const lobby = useLobby();
  const info = useLobbyAbierto();
  const [sala, setSala] = useState<SalaV | null | undefined>(undefined);
  const [espero, setEspero] = useState(true);
  const hecho = useRef(false);
  // Si la persona se regresa mientras se abre el lobby, ya no se le cambia de pantalla (auditoría 28 nov).
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  useEffect(() => { let v = true; void enlace.miSala().then(x => { if (v) setSala(x); }); return () => { v = false; }; }, [s.uid]);
  // El aviso del lobby abierto llega por la red: se le da un momento antes de concluir que no hay ninguno.
  useEffect(() => { const t = setTimeout(() => setEspero(false), 1500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (hecho.current || sala === undefined) return;
    const destino = sala?.codigo ?? info?.codigo ?? lobby;
    if (destino) { hecho.current = true; ir("sala", destino); return; }
    if (espero) return;
    hecho.current = true;
    void (async () => {
      const puede = hayNube ? await soyAdmin() : true;
      if (!montado.current) return;
      if (!puede) { ir("jugar"); return; }
      const r = await enlace.abrir("mesa");
      if (!montado.current) return;
      if (typeof r === "string") { aviso(r); ir("inicio"); return; }
      ir("sala", r.codigo);
    })();
  }, [sala, info, lobby, espero]);
  return (
    <Marco clase="az mj a-centro" fondo={<FondoPartida escena="duelo" />}>
      <p className="mj-entrando a-pulso" role="status">Entrando al lobby…</p>
    </Marco>
  );
}

/** «Retos en vivo» desde NALVideños entra directo a Fiesta en Vivo. */
export const pedirFiesta = () => { try { sessionStorage.setItem("alv-abrir-fiesta", "1"); } catch { /* sin almacenamiento */ } };
function quiereFiesta() { try { return sessionStorage.getItem("alv-abrir-fiesta") === "1"; } catch { return false; } }

/** Con sala: el administrador elige el modo y sigue a la configuración; «Atrás» regresa al lobby. */
function ElegirModo({ codigo }: { codigo: string }) {
  const [elegido, setElegido] = useState<IdModo | null>(null);
  const [fiestaVivo, setFiestaVivo] = useState(() => quiereFiesta() || !!pedidoDe(codigo, "reto"));
  const [reto] = useState(() => pedidoDe(codigo, "reto"));
  useEffect(() => { olvidarPedido("reto"); try { sessionStorage.removeItem("alv-abrir-fiesta"); } catch { /* sin almacenamiento */ } }, []);
  // Mientras elige modo, los demás del lobby siguen oyendo al anfitrión.
  const ses = useSesion();
  const [salaId, setSalaId] = useState<string>();
  useEffect(() => { let v = true; void enlace.miSala().then(x => { if (v && x?.codigo === codigo && x.anfitrionId === ses.uid) setSalaId(x.id); }); return () => { v = false; }; }, [codigo, ses.uid]);
  useLatido(salaId, ses.uid);
  const navidad = useNavidad(), modos = navidad ? [MODO_NAVIDAD, ...MODOS] : MODOS;
  const [viendo, setViendo] = useState(() => modos.find(m => m.id === modoElegido())!);
  // La animación de la carta elegida no debe mandar al configurador si ya se tocó «Lobby» (auditoría 28 nov).
  const espera = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(espera.current), []);

  const entrar = (m: Modo) => {
    if (elegido) return;
    setElegido(m.id);
    try { sessionStorage.setItem("alv-modo", m.id); } catch { /* sin almacenamiento */ }
    const seguir = () => {
      // ALV Party tiene su propio configurador de Mini-Juegos en #/party/código.
      ir(m.id === "party" ? "party" : "configurar", codigo);
    };
    if (MENOS_MOV) seguir(); else espera.current = setTimeout(seguir, 420);
  };
  const previo = modoElegido();
  if (fiestaVivo) return <Suspense fallback={<Marco clase="az mj a-centro" fondo={<FondoPartida escena="fiesta" />}>
    <p role="status">Preparando Fiesta en Vivo…</p>
  </Marco>}><FiestaEnVivo codigo={codigo} pedido={reto} alSalir={() => setFiestaVivo(false)} /></Suspense>;
  return (
    <Marco clase="az mj" fondo={<FondoPartida escena={viendo.pared} paso={elegido ? 1 : 0} />}>
      <div className={"mj-caja" + (elegido ? " eligiendo" : "")}>
        <header className="mj-top">
          <BotonAtras onClick={() => ir("sala", codigo)}>Lobby</BotonAtras>
          <h1 className="mj-titulo">Elige cómo jugar</h1>
          <BotonMando b="t" className="mj-libre" onClick={() => location.assign(`${BASE}tools/personajes/minijuegos/tv-cuarto.html`)} aria-label="Modo libre: prueba a los personajes, sin puntos">Modo libre</BotonMando>
        </header>
        <div className="mj-fiesta-vivo"><BotonMando b="c" className="mj-libre" disabled={!!elegido}
          onClick={() => setFiestaVivo(true)}>Fiesta en Vivo · Retos presenciales</BotonMando>
          {/* Nieve, adornos, gorros y juegos NALVideños, en este aparato (Elías, 24 dic 2026). */}
          <button type="button" role="switch" aria-checked={navidad} className="mj-navidad" disabled={!!elegido}
            onClick={() => { if (navidad && viendo.id === MODO_NAVIDAD.id) setViendo(MODOS[0]!); guardarTemporada(preferenciaModo(!navidad)); }}><i aria-hidden="true" />Modo Navidad</button></div>
        <div className={"mj-pista" + (modos.length > 4 ? " cinco" : "")} role="list" data-mando>
          {modos.map((m, i) => (
            <div key={m.id} role="listitem" className="mj-hueco" style={{ "--i": i } as CSSProperties}>
              <div className="mj-marco">
              <button type="button" className={"mj-carta" + (elegido === m.id ? " elegida" : "") + (previo === m.id ? " ultima" : "")} onClick={() => entrar(m)}
                onPointerEnter={e => { if (e.pointerType === "mouse") setViendo(m); }} onFocus={() => setViendo(m)} aria-label={`${m.nombre}. ${m.lema}.`}>
                {m.arte ? <img decoding="async" src={`${BASE}arte/modos/${m.arte}.webp`} alt="" draggable={false} width={628} height={936} />
                  : <span className="mj-sustituto"><span>{m.nombre}</span><i className="mj-emoji" aria-hidden="true">{m.emoji}</i></span>}
                {m.rotulo && <b className="mj-rotulo" aria-hidden="true">{m.nombre}</b>}
              </button>
              </div>
              <p className="mj-lema">{m.lema}</p>
            </div>
          ))}
        </div>
      </div>
    </Marco>
  );
}
