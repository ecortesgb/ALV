// Pantalla de carga (Elías, 24 nov; referencias: pantallas de carga de Fall Guys, Fortnite, LEGO Party).
// Siempre al iniciar una partida: una tarjeta del juego (de qué se trata y cómo se gana) y luego una por herramienta,
// temporizador y escenario. Pasan solas cada pocos segundos y vuelven a empezar hasta que cada quien toca «¡Iniciar!».
// Solo usa la vista pública (TV y celular). Celular: tocar a la derecha o izquierda cambia de tarjeta, deslizar también,
// «Omitir» entra ya. TV: pasan solas y se quita en cuanto la partida arranca.
import { BotonMando } from "../../pantallas/azotea/Mando";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { tarjetasCarga, type GrupoTarjeta, type Tarjeta } from "../../content/comoJugar";
import { ARTE_JUEGOS, EMOJI_JUEGO } from "../../content/arteJuegos";
import { colorDe } from "../../pantallas/Catalogo";
import { SinArte, srcArte } from "../../pantallas/TarjetasConfig";
import { nombreJuego, type Publico } from "./texto";
import { decidirPresentacion, duracionPresentacion, marcarPresentados } from "../../app/presentacion";
import { avisarSalto } from "../../app/presentacionCanal";
import type { Miembro } from "../../servicios/enlace";
import { DEMO_NAVIDAD } from "../../content/demoNavidad";
import { DemoNavidad } from "../navidad/DemoNavidad";
import { explicaTexto } from "../../content/narradorVoz";
import { useExplicaNavidad } from "../navidad/DonEnVivo";
import { DonFigura } from "../navidad/DonFigura";
import { leerNarrador } from "../../app/narrador";
import { Presentacion } from "./Presentacion";
import "./carga.css";

/** ¿Toca mostrar la carga? Solo al inicio de la primera ronda, antes de que nadie haga nada. */
export const tocaExplicar = (v: Publico) =>
  !!v.explicar && v.ronda === 1 && v.fase === "contestando" && v.contestaron.length === 0 && Object.keys(v.pistas).length === 0;

/** Segundos por tarjeta y lo que tarda en «cargar» antes de habilitar «¡Iniciar!». */
const SEG = 6;
const CARGA_MS = 2600;
const ETIQUETA: Record<GrupoTarjeta, string> = { juego: "Cómo se juega", herramienta: "Herramienta", escenario: "Escenario" };

/**
 * `menu`: el ☰ de la partida (salir o terminar), para que la pantalla de carga no deje a nadie sin salida.
 * `presentar`: antes de las tarjetas, presenta a los concursantes que todavía no se presentan en esta sala (presentacion.ts).
 * `aviso` (anfitrión con TV): no presenta aquí; muestra «Presentando…» con «Saltar», que avisa a la TV, y «¡Iniciar!» espera.
 */
export function ComoJugar({ v, modo, alCerrar, menu, presentar, aviso }: { v: Publico; modo: "tv" | "celular"; alCerrar?: () => void; menu?: ReactNode;
  presentar?: { sala: string; miembros: readonly Miembro[] }; aviso?: boolean }) {
  const todos = v.jugadores.map(j => j.id);
  // Se decide una vez por sala: a quién le toca presentarse. La TV recién abierta recibe la partida antes que la sala;
  // entonces se decide cuando llega (decidirPresentacion).
  const [dec, setDec] = useState(() => decidirPresentacion(null, presentar?.sala, todos));
  const ids = dec.ids;
  const [presentada, setPresentada] = useState(ids.length === 0);
  useEffect(() => {
    const d = decidirPresentacion(dec, presentar?.sala, todos);
    if (d === dec) return;
    setDec(d); setPresentada(d.ids.length === 0);
  }, [presentar?.sala]); // eslint-disable-line react-hooks/exhaustive-deps
  const fin = () => { if (dec.sala) marcarPresentados(dec.sala, ids); setPresentada(true); };
  // Se marca ya al empezar: si la partida arranca antes de que termine (el anfitrión tocó «¡Iniciar!» u «Omitir»), esta
  // pantalla se quita sin llegar a `fin` y en el siguiente juego se repetiría.
  useEffect(() => { if (dec.sala && ids.length) marcarPresentados(dec.sala, ids); }, [dec]); // eslint-disable-line react-hooks/exhaustive-deps
  // Anfitrión con TV: lo que tarda la presentación de la TV (sin pasarse del tope).
  useEffect(() => {
    if (!aviso || presentada) return;
    const t = setTimeout(fin, duracionPresentacion(ids.length));
    return () => clearTimeout(t);
  }, [aviso]); // eslint-disable-line react-hooks/exhaustive-deps -- la TV puede detectarse después de abrir la carga
  // Don ALVur explica en la pantalla que todos ven: la TV, o el teléfono de quien lleva la partida si no hay TV.
  useExplicaNavidad(v.juegoId, presentada && (modo === "tv" || (!!presentar && !aviso)));
  if (presentar && !aviso && !presentada) return <Presentacion ids={ids} todos={todos} miembros={presentar.miembros} sala={presentar.sala} alTerminar={fin} conSaltar={modo === "celular"} />;
  const saltar = () => { if (presentar) avisarSalto(presentar.sala); fin(); };
  const avisando = !!aviso && !presentada;
  const tarjetas = tarjetasCarga({ juegoId: v.juegoId, modalidad: v.modalidad, herramienta: v.verdadReto?.herramienta, temporizador: v.temporizador, escenario: v.escenario, nave: v.impostor?.nave });
  const arte = ARTE_JUEGOS[v.juegoId];
  return <PantallaCarga nombre={nombreJuego(v.juegoId)} color={colorDe(v.juegoId)} tarjetas={tarjetas} arte={arte} emoji={EMOJI_JUEGO[v.juegoId]} modo={modo} menu={menu}
    don={explicaTexto(v.juegoId)} demo={DEMO_NAVIDAD[v.juegoId] && <DemoNavidad juego={v.juegoId} arte={arte} gente={presentar?.miembros ?? []} />}
    alCerrar={() => { if (avisando) saltar(); alCerrar?.(); }}
    aviso={avisando ? <p className="cg-aviso" role="status"><span>Presentando a los concursantes…</span><button type="button" className="cg-saltar" onClick={saltar}>Saltar <span aria-hidden="true">▶▶</span></button></p> : undefined} />;
}

/** Tarjeta de carga con los botones del mando que usa (ALV PARTY). */
export type TarjetaCarga = Tarjeta & { botones?: { src: string; nombre: string }[] };

/**
 * La pantalla de carga en sí: la usan los juegos de mesa (ComoJugar) y ALV PARTY (pantallas/party/CargaParty.tsx).
 * `arte`: ilustración de respaldo (dentro de public/arte/). `notaTv`: el texto de abajo en la TV.
 * `alVuelta`: se llama cuando ya pasaron todas las tarjetas una vez.
 */
export function PantallaCarga({ nombre, color, tarjetas, arte, emoji, modo, alCerrar, menu, notaTv, alVuelta, aviso, demo, don }: {
  /** La explicación de Don ALVur, escrita: sale en las tarjetas del juego en vez de la regla seca. */ don?: string | null;
  /** Animación de cómo se juega, en vez de la imagen fija (tarjetas del juego). */ demo?: ReactNode;
  /** Emoji del juego cuando no hay ilustración (en vez del ícono genérico). */
  emoji?: string;
  nombre: string; color: string; tarjetas: TarjetaCarga[]; arte?: string; modo: "tv" | "celular"; alCerrar?: () => void; menu?: ReactNode;
  notaTv?: string; alVuelta?: () => void;
  /** Celular del anfitrión mientras la TV presenta: el aviso va arriba del pie y «¡Iniciar!» espera. */ aviso?: ReactNode;
}) {
  const total = tarjetas.length;
  const [conDon] = useState(() => leerNarrador() !== "apagado" && matchMedia("(min-width: 900px) and (min-height: 500px)").matches);
  const [i, setI] = useState(0);
  const [vuelta, setVuelta] = useState(0); // reinicia la barra de la tarjeta actual
  const [cargado, setCargado] = useState(false);
  const [sinImagen, setSinImagen] = useState<Record<number, true>>({});
  // Se dibuja en la raíz de la pantalla (.D) para quedar encima de todo, también del marcador de la TV.
  const ancla = useRef<HTMLSpanElement>(null);
  const [raiz, setRaiz] = useState<Element | null>(null);
  useEffect(() => { setRaiz(ancla.current?.closest(".D") ?? null); }, []);
  useEffect(() => { const t = setTimeout(() => setCargado(true), CARGA_MS); return () => clearTimeout(t); }, []);
  const ir = (k: number) => { if (!total) return; setI(((k % total) + total) % total); setVuelta(x => x + 1); };
  // Pasan solas y vuelven a empezar.
  useEffect(() => {
    if (total < 2 && !alVuelta) return;
    const t = setTimeout(() => { if (i === total - 1) alVuelta?.(); if (total > 1) ir(i + 1); }, SEG * 1000);
    return () => clearTimeout(t);
  }, [i, vuelta, total]); // eslint-disable-line react-hooks/exhaustive-deps
  // Celular: flechas del teclado, Enter para iniciar y Escape para omitir.
  useEffect(() => {
    if (modo !== "celular") return;
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); ir(i + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); ir(i - 1); }
      else if (e.key === "Escape" || (e.key === "Enter" && cargado && !aviso)) alCerrar?.();
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  const toque = useRef<{ x: number; t: number } | null>(null);
  if (!total) return null;
  if (!raiz) return <span ref={ancla} hidden />;
  const l = tarjetas[Math.min(i, total - 1)]!;
  const src = i === 0 && arte ? srcArte(arte) : l.imagen && !sinImagen[i] ? srcArte(l.imagen) : arte ? srcArte(arte) : null;
  const tocar = (x: number, ancho: number) => { if (modo === "celular") ir(x > ancho * 0.4 ? i + 1 : i - 1); };

  return createPortal(
    <div className={`cg cg-${modo} cg-${l.grupo}`} role="dialog" aria-modal="true" aria-label={`Cargando ${nombre}`} style={{ "--tc": color, "--seg": `${SEG}s` } as CSSProperties}>
      {/* Fondo: la misma imagen desenfocada y oscurecida. */}
      <div className="cg-fondo" key={`f${i}`} aria-hidden="true" style={src ? { backgroundImage: `url("${src}")` } : undefined} />
      <div className="cg-velo" aria-hidden="true" />

      <div className="cg-barras" aria-hidden="true">
        {tarjetas.map((_, k) => <span key={k} className={k < i ? "llena" : k === i ? "on" : ""}>{k === i && <i key={`${i}-${vuelta}`} />}</span>)}
      </div>

      <header className="cg-cab">
        {modo === "celular" && menu}
        <span className="cg-juego"><b>{nombre}</b><small>{cargado ? "Partida lista" : "Cargando partida…"}</small></span>
        {modo === "celular" && <BotonMando b="o" className="cg-omitir" onClick={alCerrar}>Omitir</BotonMando>}
      </header>

      <div className="cg-cuerpo"
        onPointerDown={e => { toque.current = { x: e.clientX, t: Date.now() }; }}
        onPointerUp={e => {
          const t = toque.current; toque.current = null;
          if (!t || modo !== "celular") return;
          const dx = e.clientX - t.x;
          if (Math.abs(dx) > 50) ir(dx < 0 ? i + 1 : i - 1);
          else if (Date.now() - t.t < 400) { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); tocar(e.clientX - r.left, r.width); }
        }}>
        <figure className={"cg-ilus" + (demo && l.grupo === "juego" ? " cg-demo" : "")} key={demo && l.grupo === "juego" ? "demo" : `i${i}`}>
          {demo && l.grupo === "juego" ? demo : src ? <img decoding="async" src={src} alt="" draggable={false} onError={() => setSinImagen(s => ({ ...s, [i]: true }))} /> : <SinArte emoji={emoji} />}
        </figure>
        <div className="cg-texto" key={`t${i}`}>
          <span className="cg-etq">{ETIQUETA[l.grupo]}</span>
          <h2 className="cg-titulo">{l.titulo}</h2>
          {don && i === 0 ? <blockquote className="cg-dice"><b>Don ALVur</b><p>{don}</p></blockquote> : <p>{l.texto}</p>}
          {l.consejo && <p className="cg-consejo"><span aria-hidden="true">★</span>{l.consejo}</p>}
          {"botones" in l && l.botones?.length ? <span className="cg-botones">{l.botones.map(b => <img decoding="async" key={b.src} src={b.src} alt={b.nombre} draggable={false} />)}</span> : null}
        </div>
      </div>

      {conDon && <DonFigura className="cg-don" cual={i % 2 ? "bailar" : "saludar"} n={i + 1} />}
      {aviso}
      <footer className="cg-pie">
        {modo === "celular" ? <>
          <BotonMando b="c" className="cg-sig" onClick={() => ir(i + 1)} aria-label="Siguiente tarjeta">Otra</BotonMando>
          <BotonMando b="x" grande className="cg-iniciar pt-momento" disabled={!cargado || !!aviso} onClick={alCerrar}>
            {aviso ? "Presentando…" : cargado ? "¡Iniciar!" : "Cargando…"}
          </BotonMando>
        </> : <p className="cg-nota">{cargado ? notaTv ?? "La partida empieza en cuanto alguien juegue en su celular." : "Cargando partida…"}</p>}
      </footer>
    </div>,
    raiz,
  );
}
