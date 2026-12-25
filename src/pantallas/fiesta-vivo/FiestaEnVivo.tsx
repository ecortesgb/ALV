import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RETOS_FIESTA, retoFiesta } from "../../content/fiestaVivo";
import { sacarFrase } from "../../content/narrador";
import { avanzarReloj, crearFiesta, pausarFiesta, rankingFiesta, segundosFiesta } from "../../engine/fiestaVivo";
import { leerNarrador } from "../../app/narrador";
import { decirVoz } from "../../app/vozNarrador";
import { ir } from "../../app/rutas";
import { sonar } from "../../app/sonido";
import { enTemporadaNavidad } from "../../app/temporada";
import { FondoPartida } from "../../foro/FondoPartida";
import { useSesion } from "../../app/sesion";
import { useSala } from "../../roles/sala";
import { Marco } from "../comun";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { Configurar, type VistaRetos } from "./Configurar";
import { Partida } from "./Partida";
import { PantallaTV } from "./PantallaTV";
import { DialogoFiesta } from "./DialogoFiesta";
import { claveFiesta, nuevaFiesta, genteDelLobby, premiosFiesta, recuperarFiesta, type EstadoFiesta } from "./persistencia";
import "./fiesta-vivo.css";

function cargar(codigo: string) {
  try { return recuperarFiesta(sessionStorage.getItem(claveFiesta(codigo))); }
  catch { return nuevaFiesta(); }
}

export function FiestaEnVivo({ codigo, alSalir, pedido }: { codigo: string; alSalir: () => void; /** El reto que se eligió en el celular («copa»: armarla). */ pedido?: string | null }) {
  const [estado, setEstado] = useState(() => cargar(codigo));
  const { f, premios, usados, sorpresa, fraseFinal } = estado;
  const [ahora, setAhora] = useState(Date.now);
  const [error, setError] = useState("");
  const [vista, setVista] = useState<VistaRetos>(pedido ? pedido === "copa" ? "copa" : "todos" : null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  // Un reto que quedó a medias no se abre solo: se pregunta (Elías caía siempre en la copa vieja, 25 dic).
  const [pendiente, setPendiente] = useState(() => !!f && f.fase !== "final" && !pedido);
  const [visor, setVisor] = useState<HTMLElement | null>(null);
  const ventana = useRef<Window | null>(null);
  const anterior = useRef(f ? f.ronda + ":" + f.tanda.vuelta + ":" + f.tanda.i + ":" + f.fase : "");
  const ultimoTic = useRef("");
  const cambiar = (c: Partial<EstadoFiesta>) => setEstado(e => ({ ...e, ...c }));
  // Juegan los del lobby, con su nombre y su personaje (Elías, 24 dic); ya empezada la copa, la lista no se mueve.
  const ses = useSesion(), sala = useSala(codigo, ses.uid);
  const gente = useMemo(() => genteDelLobby(sala.miembros), [sala.miembros]);
  const quienes = gente.map(g => g.nombre).join("|");
  useEffect(() => {
    if (f || gente.length < 2) return;
    setEstado(e => { const siguen = gente.map(g => g.nombre).filter(n => e.nombres.includes(n)); return siguen.length === e.nombres.length && siguen.length >= 2 ? e : { ...e, nombres: gente.map(g => g.nombre) }; });
  }, [quienes, !f]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try { sessionStorage.setItem(claveFiesta(codigo), JSON.stringify(estado)); }
    catch { /* El navegador puede bloquear el almacenamiento. */ }
  }, [estado, codigo]);

  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now();
      setAhora(n);
      setEstado(v => {
        if (!v.f) return v;
        const siguiente = avanzarReloj(v.f, n);
        return siguiente === v.f ? v : { ...v, f: siguiente };
      });
      if (ventana.current?.closed) { ventana.current = null; setVisor(null); }
    }, 150);
    return () => clearInterval(t);
  }, []);
  useEffect(() => () => ventana.current?.close(), []);

  useEffect(() => {
    if (!f) return;
    const clave = f.ronda + ":" + f.tanda.vuelta + ":" + f.tanda.i + ":" + f.fase;
    if (clave !== anterior.current) {
      anterior.current = clave;
      if (f.fase === "resultado") sonar("tiempo");
      if (f.fase === "final") {
        const tono = leerNarrador();
        if (tono !== "apagado") {
          const lista = rankingFiesta(f);
          if (!f.puntos[lista[0]!.id]) return;
          const empate = lista.length > 1 && f.puntos[lista[0]!.id] === f.puntos[lista[1]!.id];
          const r = sacarFrase(empate ? "empate" : "copa", tono, empate ? {} : { nombre: lista[0]!.nombre },
            {}, Math.random, enTemporadaNavidad(), 7000);
          if (r) { decirVoz(r.v); setEstado(e => ({ ...e, fraseFinal: r.texto })); }
        }
      }
    }
    if (f.fase === "cuenta" || f.fase === "jugar") {
      const segundos = segundosFiesta(f, ahora), tic = clave + ":" + segundos;
      if (segundos > 0 && segundos <= (f.fase === "cuenta" ? 3 : 5) && tic !== ultimoTic.current) {
        ultimoTic.current = tic; sonar("tic");
      }
    }
  }, [f, ahora]);

  /** `retos`: uno solo, o los de la copa (que se quedan guardados para la próxima). */
  const comenzar = (retos: string[]) => {
    try {
      const nueva = crearFiesta(estado.nombres, retos, RETOS_FIESTA);
      cambiar({ f: nueva, nombres: nueva.jugadores.map(j => j.nombre),
        podio: [], usados: [], sorpresa: "", fraseFinal: "" });
      anterior.current = ""; ultimoTic.current = ""; setError("");
    } catch (e) { setError((e as Error).message); }
  };
  // Elegido en el celular: en cuanto están los del lobby, abre ese reto (y deja el que estuviera guardado).
  const porAbrir = useRef(pedido ?? null);
  useEffect(() => {
    const id = porAbrir.current; if (!id) return;
    if (f) { cambiar({ f: null }); return; }
    if (id === "copa") { porAbrir.current = null; return; }
    if (gente.length < 2 || estado.nombres.length < 2 || !estado.nombres.every(n => gente.some(g => g.nombre === n))) return;
    porAbrir.current = null; comenzar([id]);
  }, [f, gente, estado.nombres]); // eslint-disable-line react-hooks/exhaustive-deps
  const abrirTV = () => {
    if (ventana.current && !ventana.current.closed) { ventana.current.focus(); return; }
    const w = window.open("", "alv-fiesta-tv-" + codigo, "popup,width=1280,height=800");
    if (!w) { setError("Permite las ventanas emergentes para abrir la TV."); return; }
    ventana.current = w;
    const d = w.document;
    d.title = "ALV Fiesta en Vivo · Pantalla";
    d.body.replaceChildren(); d.body.style.margin = "0";
    const base = d.createElement("base"); base.href = document.baseURI; d.head.replaceChildren(base);
    document.head.querySelectorAll("style, link[rel=stylesheet]").forEach(el => d.head.append(el.cloneNode(true)));
    const root = d.createElement("main"); root.className = "D fv-tv"; d.body.append(root);
    setVisor(root); setError("");
  };
  const girar = () => {
    const lista = premiosFiesta(premios), op = lista.map((_,i) => i).filter(i => !usados.includes(i));
    if (!op.length) { cambiar({ sorpresa: "Ya se repartieron todos los premios." }); return; }
    const i = op[Math.floor(Math.random()*op.length)]!;
    cambiar({ usados: [...usados, i], sorpresa: lista[i]! });
  };
  const otra = () => {
    ventana.current?.close(); ventana.current = null; setVisor(null);
    cambiar({ f: null, paso: 1, usados: [], sorpresa: "", podio: [], fraseFinal: "" });
    anterior.current = ""; ultimoTic.current = "";
  };
  const salir = () => {
    if (f && f.fase !== "final") setConfirmarSalida(true);
    else if (f) otra();
    else if (!f && vista) setVista(null);
    else alSalir();
  };
  const guardarYSalir = () => {
    // Anclar el tiempo antes de desmontar, sin depender de que se ejecute el efecto de guardado.
    const pausada = f?.fase === "jugar" ? pausarFiesta(f, Date.now()) : f;
    try { sessionStorage.setItem(claveFiesta(codigo), JSON.stringify({ ...estado, f: pausada })); }
    catch { /* almacenamiento no disponible */ }
    alSalir();
  };

  return <Marco clase="az fv" fondo={<FondoPartida escena={f?.fase === "final" ? "podio" : "fiesta"} paso={f?.ronda ?? estado.paso} oscuro />}>
    <div className="fv-wrap" data-en-juego={f && f.fase !== "preparar" && f.fase !== "final" ? "" : undefined}>
      <header className="fv-top">
        <BotonAtras onClick={salir}>{f || vista ? "Retos" : "Modos"}</BotonAtras>
        <h1>{f ? f.retos.length > 1 ? "Copa de retos" : "Reto" : vista === "copa" ? "Copa de retos" : vista ? "Elige el reto" : "Vasos, globos y pelotas"}</h1>
        <button className="fv-sec" onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
          else void document.documentElement.requestFullscreen?.().catch(() => setError("Pantalla completa no disponible."));
        }}>Pantalla completa</button>
      </header>
      {f ? <Partida estado={{ ...estado, f }} ahora={ahora} cambiar={cambiar} abrirTV={abrirTV} girar={girar} otra={otra} gente={gente} />
        : <Configurar estado={estado} cambiar={cambiar} comenzar={comenzar} gente={gente} alLobby={() => ir("sala", codigo)} vista={vista} alVista={setVista} />}
      {error && <p className="fv-error" role="alert">{error} <button onClick={() => setError("")}>Cerrar</button></p>}
      {(confirmarSalida || pendiente) && f && <DialogoFiesta titulo={pendiente ? "Quedó un reto a medias" : "¿Dejar este reto?"} atras={pendiente ? "Seguir" : "Seguir jugando"} cerrar={() => { setConfirmarSalida(false); setPendiente(false); }}>
        <p>«{retoFiesta(f.retos[f.ronda]!)?.nombre}»{f.retos.length > 1 ? `, reto ${f.ronda + 1} de ${f.retos.length} de la copa` : ""}.</p>
        <div className="fv-dialogo-fila"><BotonMando b="x" onClick={() => { setConfirmarSalida(false); setPendiente(false); setVista(null); otra(); }}>Elegir otro</BotonMando>
          {!pendiente && <button type="button" onClick={guardarYSalir}>Ir a Modos</button>}</div>
      </DialogoFiesta>}
    </div>
    {visor && f && createPortal(<PantallaTV f={f} ahora={ahora} sorpresa={sorpresa} fraseFinal={fraseFinal} gente={gente} />, visor)}
  </Marco>;
}
