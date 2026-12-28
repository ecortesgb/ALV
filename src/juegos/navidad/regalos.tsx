// El motor decide el dado; la pantalla anima sus resultados públicos. En la tele, como la lámina de los juegos de mesa (27 dic 2026):
// quien tira en medio, cada quien con sus regalos en su globo y, si alguien roba, los dos frente a frente.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Ico } from "../../ds/Ico";
import { BotonMando } from "../../pantallas/azotea/Mando";
import { Escena3D, enEscena } from "../../app/figura3d";
import { colorDe } from "../../app/colorJugador";
import { sonar } from "../../app/sonido";
import { esEstadoRegalos, puedeTomar, type EstadoRegalos } from "../../engine/navidad/regalos";
import { PantallaLamina } from "../../pantallas/Lamina";
import { Cabeza } from "../general/Asamblea";
import { useAmplio } from "./jeopardy";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import type { Controlar } from "./navidad";
import "./regalos.css";

const COLORES = ["rojo", "azul", "verde", "amarillo", "morado", "rosa", "naranja", "turquesa", "café", "blanco", "lima", "vino", "celeste", "gris"];
const TINTAS = ["#e94155", "#4b90ed", "#43b87b", "#f5c342", "#a878e5", "#ec83b6", "#f38c42", "#45c7ca", "#9a6540", "#e8ebf5", "#b5e61d", "#8c1d4a", "#9bd8ff", "#77809a"];
const colorRegalo = (n: number) => COLORES[n % COLORES.length] ?? "rojo";
const reducida = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
type Punto = [number, number];

export function lineaRegalos(v: Publico, t: EstadoRegalos): string {
  if (t.etapa === "final") return "¡Cada quien se queda con sus regalos!";
  const a = t.activo ? nombreDe(v, t.activo) : "";
  return t.etapa === "elegir" ? `${a}, toma un regalo del centro o de alguien más` : `¡Tira, ${a}!`;
}

function CajaRegalo({ color }: { color: number }) {
  return <span className="rob-caja" style={{ "--rob-color": TINTAS[color % TINTAS.length] } as CSSProperties} aria-hidden="true"><i /><b /></span>;
}
const PUNTOS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const GIROS = ["rotateX(0deg) rotateY(0deg)", "rotateX(0deg) rotateY(-90deg)", "rotateX(-90deg) rotateY(0deg)", "rotateX(90deg) rotateY(0deg)", "rotateX(0deg) rotateY(90deg)", "rotateX(0deg) rotateY(180deg)"];
function Dado({ valor, girando, n, espera }: { valor: number; girando: boolean; n: number; espera: boolean }) {
  return <div className={"rob-dado-aire" + (espera ? " espera" : "") + (girando ? " girando" : "")} aria-label={girando ? "El dado está girando" : `Dado: ${valor}`} role="img">
    <div key={n} className="rob-dado-rebote"><div className="rob-dado" style={{ "--rob-cara": GIROS[valor - 1] } as CSSProperties}>
      {PUNTOS.map((puntos, i) => <div key={i} className={`rob-cara rob-cara-${i + 1}`} aria-hidden="true">{puntos.map(p => <i key={p} style={{ gridArea: `${Math.floor((p - 1) / 3) + 1} / ${(p - 1) % 3 + 1}` }} />)}</div>)}
    </div></div>
  </div>;
}

function PartidaRegalos({ tele, v, t, miembros, controlar, escenario }: { /** Hay tele: la mesa está allá. */ tele?: boolean; v: Publico; t: EstadoRegalos; miembros: Miembro[]; controlar?: Controlar; escenario?: boolean }) {
  const ids = t.orden;
  const inicial = useRef(t.ultimo?.n ?? 0);
  const [animando, setAnimando] = useState<number | null>(null);
  const [volando, setVolando] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState(false);
  const cerrojo = useRef(false);
  const [cabezas, setCabezas] = useState<Record<string, Punto>>({});
  const ultimoEvento = useRef(`${t.ultimo?.n}:${t.ultimo?.que}:${t.ultimo?.regalo}`);
  const elecciones = useRef<HTMLDivElement>(null);
  const n = t.ultimo?.n ?? 0;
  const girando = animando === n;
  const ocupado = girando || volando !== null || pendiente;
  useEffect(() => { cerrojo.current = false; setPendiente(false); }, [t]);
  const mandar = (que: string, datos?: Record<string, unknown>) => {
    if (!controlar || cerrojo.current || ocupado || v.pausada) return;
    cerrojo.current = true; setPendiente(true); controlar(que, datos);
  };
  useEffect(() => {
    if (n === inicial.current) return;
    const anterior = inicial.current;
    inicial.current = n;
    // Al reconectar no repite la tirada anterior. Deshacer solo muestra su estado.
    if (!n || n < anterior || reducida()) { setAnimando(null); return; }
    setAnimando(n); sonar("sacudir");
    const fin = setTimeout(() => { setAnimando(null); sonar("mov-aterrizar"); }, 1600);
    return () => clearTimeout(fin);
  }, [n]);
  const u = t.ultimo;
  useEffect(() => {
    const clave = `${u?.n}:${u?.que}:${u?.regalo}`;
    if (ultimoEvento.current === clave) return;
    const anterior = Number(ultimoEvento.current.split(":")[0]);
    ultimoEvento.current = clave;
    if (u?.que !== "tomo" || !u.regalo || u.n < anterior || reducida()) { setVolando(null); return; }
    setVolando(u.regalo);
    const fin = setTimeout(() => setVolando(null), escenario && u.de ? 2600 : 600);
    return () => clearTimeout(fin);
  }, [u?.n, u?.que, u?.regalo]);
  useEffect(() => {
    if (t.etapa === "elegir" && !ocupado && controlar) elecciones.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [t.etapa, ocupado, controlar]);
  // La mesa de El impostor ya dispone las sillas en círculo y publica las posiciones.
  const posicion = (id: string | null): Punto => {
    if (id === null) return [50, 58];
    const p = cabezas[id];
    if (p) return [Math.max(9, Math.min(91, p[0] * 100)), Math.max(26, Math.min(74, p[1] * 100 + 17))];
    const a = ids.indexOf(id) * Math.PI * 2 / ids.length;
    return [50 + Math.sin(a) * 38, Math.min(74, 53 + Math.cos(a) * 24)];
  };
  /** Letrero de cada quien: sobre su cabeza en la pantalla grande. */
  const cabeza = (id: string): CSSProperties => { const p = cabezas[id]; return p && escenario ? { ...ubicacion(id), "--rob-cx": `${p[0] * 100}%`, "--rob-cy": `${p[1] * 100}%` } as CSSProperties : ubicacion(id); };
  const ubicacion = (id: string | null): CSSProperties => { const p = posicion(id); return { left: `${p[0]}%`, top: `${p[1]}%` }; };
  const propios = (id: string | null) => t.regalos.filter(r => r.de === id);
  const mayor = Math.max(0, ...ids.map(id => propios(id).length));
  const mas = ids.filter(id => propios(id).length === mayor).map(id => nombreDe(v, id));
  const label = (r: EstadoRegalos["regalos"][number]) => `Regalo ${colorRegalo(r.color)} ${r.de === null ? "del centro" : `de ${nombreDe(v, r.de)}`}`;
  const tomables = t.regalos.filter(r => puedeTomar(t, r.id));
  const regalo = (r: EstadoRegalos["regalos"][number]) => <span key={r.id} className={volando === r.id ? "rob-regalo escondido" : "rob-regalo"} title={label(r)}><CajaRegalo color={r.color} /></span>;
  const regaloVuelo = volando ? t.regalos.find(r => r.id === volando) : null;
  const origen = posicion(u?.de ?? null), destino = posicion(u?.jugador ?? null);
  const mensaje = !u ? "Par: toma un regalo · Impar: te quedas igual" : u.que === "sin-regalos" ? `${nombreDe(v, u.jugador)}: no hay regalos que tomar; pasa el turno` : u.que === "tomo" ? `${nombreDe(v, u.jugador)} tomó un regalo` : u.valor % 2 === 0 ? "¡PAR! Toma un regalo" : "IMPAR, no tomas nada";
  const amplio = useAmplio();
  if (escenario && amplio) {
    // Si uno solo juntó más, él al frente.
    const punteros = ids.filter(id => propios(id).length === mayor), solo = mayor && punteros.length === 1 ? punteros[0] : undefined;
    const robo = volando && u?.de ? u : null, elige = !!controlar && t.etapa === "elegir" && !ocupado, fin = t.etapa === "final" && !ocupado, a = robo ? robo.jugador : fin ? solo : girando ? u!.jugador : t.activo ?? undefined;
    return <PantallaLamina v={v} miembros={miembros} ids={ids} escena={robo ? "duelo" : fin && !solo ? "votos" : elige ? "reto" : "asamblea"} a={a} de={robo?.de ?? undefined} clase=" regalos"
      momentos={robo ? [{ id: robo.jugador, cual: "victoria", n }, { id: robo.de!, cual: "derrota", n }] : fin ? ids.filter(id => propios(id).length === mayor).map(id => ({ id, cual: "victoria" as const, n: n + 1 })) : []}
      cada={id => { const suyos = propios(id); return { rol: robo ? (id === robo.jugador ? "¡Robó!" : id === robo.de ? "Se quedó sin él" : undefined) : undefined, globo: suyos.length && !elige && !robo ? <span className="rob-pila">{suyos.map(r => <CajaRegalo key={r.id} color={r.color} />)}</span> : undefined, dato: <b className="mf-pts">{suyos.length}</b> }; }}>
      {fin ? <Cabeza titulo={mayor ? `¡${mas.join(" y ")} ${mas.length === 1 ? "juntó" : "juntaron"} más!` : "Los regalos se quedaron en el centro"} sub="Cada quien se queda con sus regalos" />
        : elige ? <article className="tn-carta lm-carta"><header><b>Elige un regalo</b><span>{nombreDe(v, a)}</span></header>
          <div ref={elecciones} className="rob-elecciones lamina" data-mando="" data-equipo="" aria-label="Elige un regalo">{tomables.map(r => <button key={r.id} type="button" className="rob-elegir" disabled={ocupado || v.pausada} aria-label={label(r)} onClick={() => mandar("navidad-tomar", { regalo: r.id })}><CajaRegalo color={r.color} /><span>{r.de === null ? "Del centro" : `De ${nombreDe(v, r.de)}`}</span></button>)}</div></article>
        : !robo && <Cabeza titulo={girando ? "¡Ahí va el dado!" : t.etapa === "elegir" ? "¡Par! Toma un regalo" : u && u.que !== "eligiendo" && u.valor % 2 ? `Impar. ¡Tira, ${nombreDe(v, a)}!` : `¡Tira, ${nombreDe(v, a)}!`} sub={`Vuelta ${t.vuelta} de 3 · par toma un regalo, impar se queda igual`} />}
      {!robo && !fin && !elige && <><div className="rob-monton" aria-label={`Centro: ${propios(null).length} regalos`}>{propios(null).map(r => <CajaRegalo key={r.id} color={r.color} />)}</div>
        <Dado valor={u?.valor ?? 1} girando={girando} n={n} espera={t.etapa === "tirar" && !girando} /></>}
      {robo && regaloVuelo && <span className="rob-pasa" key={n}><CajaRegalo color={regaloVuelo.color} /></span>}
      {controlar && <div className="rob-botones" data-equipo="">
        {t.historial.length > 0 && <BotonMando b="o" disabled={ocupado || v.pausada} onClick={() => mandar("navidad-deshacer")}>Deshacer</BotonMando>}
        {t.etapa === "tirar" && <BotonMando b="x" grande className="pt-momento" disabled={ocupado || v.pausada} onClick={() => mandar("navidad-tirar")}>Tirar el dado</BotonMando>}
        {t.etapa === "final" && <BotonMando b="x" grande className="pt-momento" disabled={ocupado} onClick={() => mandar("siguiente")}>Resultados</BotonMando>}
      </div>}
    </PantallaLamina>;
  }
  return <section className={"rob-juego" + (tele ? " rob-mando" : "") + (escenario ? " rob-escenario" : "")} aria-label="Robo de regalos">
    <header className="rob-cabecera"><h2 className="dsp"><Ico id="regalo" color /> Robo de regalos</h2><span>Vuelta {t.vuelta} de 3 · {t.tiradas}/{ids.length * 3} tiradas</span></header>
    <p className="rob-turno dsp" role="status">{girando ? `${nombreDe(v, u!.jugador)} está tirando…` : lineaRegalos(v, t)}</p>
    {!tele && <div className="rob-mesa">
      <Escena3D modo="nave" figuras={ids.map((id, i) => ({ ...enEscena(id, miembros.find(m => m.id === id)?.figura), columna: i, foco: id === t.activo }))} columnas={ids.length} asientos={ids.map(id => colorDe(id, ids)?.base ?? "#4a5687")} boton="quieto" alCabezas={setCabezas} className="rob-escena" />
      <div className="rob-centro" style={ubicacion(null)}><span>Centro · {propios(null).length}</span><div className="rob-pila">{propios(null).map(regalo)}</div></div>
      <ul className="rob-jugadores" aria-label="Regalos por jugador">{ids.map(id => <li key={id} className={"rob-jugador" + (id === t.activo ? " activo" : "") + (cabezas[id] ? " con-cabeza" : "")} style={cabeza(id)}><b>{nombreDe(v, id)}</b><span>{propios(id).length} {propios(id).length === 1 ? "regalo" : "regalos"}</span><div className="rob-pila">{propios(id).map(regalo)}</div></li>)}</ul>
      <Dado valor={u?.valor ?? 1} girando={girando} n={n} espera={t.etapa === "tirar" && !girando} />
      {regaloVuelo && <div className="rob-vuelo" style={{ left: `${destino[0]}%`, top: `${destino[1]}%`, "--rob-dx": `${origen[0] - destino[0]}cqw`, "--rob-dy": `${origen[1] - destino[1]}cqh` } as CSSProperties}><CajaRegalo color={regaloVuelo.color} /></div>}
    </div>}
    <p className="rob-resultado" aria-live="polite">{girando ? "El dado decide…" : mensaje}</p>
    {t.etapa === "final" && !ocupado && <p className="rob-final"><b>{mayor ? `${mas.join(" y ")} ${mas.length === 1 ? "juntó" : "juntaron"} más: ${mayor}` : "Esta vez los regalos se quedaron en el centro"}.</b> ¡Todos celebramos!</p>}
    {controlar ? <>
      <div className="rob-acciones" data-equipo="">
        {t.etapa === "tirar" && <BotonMando b="x" grande className="pt-momento rob-tirar" disabled={ocupado || v.pausada} onClick={() => mandar("navidad-tirar")}>Tirar el dado</BotonMando>}
        {t.etapa === "elegir" && <div ref={elecciones} className="rob-elecciones" data-mando="" aria-label="Elige un regalo">{tomables.map(r => <button key={r.id} type="button" className="rob-elegir" disabled={ocupado || v.pausada} aria-label={label(r)} onClick={() => mandar("navidad-tomar", { regalo: r.id })}><CajaRegalo color={r.color} /><span>{r.de === null ? "Del centro" : `De ${nombreDe(v, r.de)}`}<small>{colorRegalo(r.color)}</small></span></button>)}</div>}
      </div>
      {t.etapa === "final" && <div className="rob-resultados"><BotonMando b="x" grande className="pt-momento" disabled={ocupado} onClick={() => mandar("siguiente")}>Resultados</BotonMando></div>}
      {t.historial.length > 0 && <div className="rob-deshacer"><BotonMando b="o" disabled={ocupado || v.pausada} onClick={() => mandar("navidad-deshacer")}>Deshacer</BotonMando></div>}
    </> : t.etapa !== "final" && <p className="rob-nota">El anfitrión lleva el juego.</p>}
  </section>;
}
function EstadoAnterior() {
  return <section className="rob-juego" role="status"><h2>Robo de regalos</h2><p>Esta partida usa las reglas anteriores. El anfitrión puede terminarla e iniciar otra con el dado.</p></section>;
}
export function TvRegalos({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  return esEstadoRegalos(v.navidad) ? <PartidaRegalos v={v} t={v.navidad} miembros={miembros} escenario /> : <EstadoAnterior />;
}
export function CelularRegalos({ v, miembros, controlar, escenario, tele }: { tele?: boolean; v: Publico; miembros: Miembro[]; controlar?: Controlar; escenario?: boolean }) {
  if (!esEstadoRegalos(v.navidad)) return <EstadoAnterior />;
  // Sin pantalla no existe un canal autorizado de controles para quien no es anfitrión.
  if (!controlar && !escenario) return <section className="rob-juego rob-espera" role="status"><span className="rob-kick">Robo de regalos</span><h2>{lineaRegalos(v, v.navidad)}</h2><p>El anfitrión lleva el juego. Tres vueltas; al final conservas lo que juntaste.</p></section>;
  return <PartidaRegalos v={v} t={v.navidad} miembros={miembros} controlar={controlar} escenario={escenario} tele={tele} />;
}
