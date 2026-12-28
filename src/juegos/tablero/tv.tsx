// ALV Tablero en la Pantalla (TV o laptop). Solo la vista pública: la ciudad en 3D es el tablero y encima va la lámina de los juegos
// de mesa (27 dic 2026): a quien le toca de cuerpo entero, junto a su carta o frente a su rival; a la derecha, coronas y monedas.
import { Ico } from "../../ds/Ico";
import { useEffect, useState, type CSSProperties } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { FichaJugador } from "../../pantallas/lobby/Ficha";
import type { Miembro } from "../../servicios/enlace";
import { CentroAjustado } from "../../pantallas/FilaMesa";
import { PantallaLamina } from "../../pantallas/Lamina";
import { Cabeza } from "../general/Asamblea";
import { tamanoTexto } from "../general/TurnoTv";
import { nombreDe, type Publico } from "../general/texto";
import { EscenaCiudad } from "./escena";
import { marcadorTablero, textoAviso, textoEtapa } from "./logica";
import "./tablero.css";
import { IcoTb } from "./Icono";

/** El aviso de un evento o de un duelo se queda unos segundos y se va. */
function useAviso(v: Publico) {
  const a = v.tablero?.aviso;
  const clave = a ? JSON.stringify(a) + (v.tablero?.camino?.n ?? 0) : "";
  const [vivo, setVivo] = useState("");
  useEffect(() => { if (!clave) return; setVivo(clave); const k = setTimeout(() => setVivo(""), 5000); return () => clearTimeout(k); }, [clave]);
  return a && vivo === clave ? a : null;
}

export function TvTablero({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const t = v.tablero!;
  const ids = v.jugadores.map(j => j.id);
  const nombre = (id?: string) => (id ? nombreDe(v, id) : "alguien");
  const aviso = useAviso(v);
  const et = t.etapa, final = et.e === "final", turno = final ? undefined : t.orden[t.turno];
  const { titulo, sub } = textoEtapa(t, nombre), activos = ids.filter(id => !t.jugadores[id]?.fuera);
  const social = et.e === "casilla" && et.tipo === "social", carta = social && et.consentimiento !== "pendiente" ? v.carta : undefined, rival = et.e === "casilla" && et.tipo === "duelo" ? et.rival : undefined;
  // A quien le toca sale de cuerpo entero sobre la ciudad; con una carta o una compra, junto a ella; en un duelo, los dos.
  const conCarta = social || et.e === "moviendo" && !!et.pregunta, de = social ? et.receptor : rival, escena = final ? "fila" : rival ? "duelo" : "reto";
  const protagoniza = final ? ids : [turno, de].filter((id): id is string => !!id), camina = et.e === "moviendo" && !et.pregunta || et.e === "minijuego";
  return (
    <div className={"tb-tv" + (ids.length > 6 ? " mucho" : "") + (conCarta || rival || final ? " con-lamina" : "")}>
      <EscenaCiudad v={v} miembros={miembros} />
      <PantallaLamina v={v} miembros={miembros} ids={rival ? activos : camina ? [] : protagoniza} escena={escena} a={turno} de={de ?? undefined} clase=" tablero" /* sin carta, más chico: no tapa las casillas */ mover={l => (turno && l[turno] && !conCarta && !rival ? { ...l, [turno]: { x: 105, y: 24, h: 300, n: 26 } } : l)}
        momentos={final ? marcadorTablero(t).filter(f => f.lugar === 1).map(f => ({ id: f.id, cual: "victoria" as const, n: 1 })) : []}
        cada={id => { const f = t.jugadores[id]!; return { rol: rival && (id === turno || id === rival) ? "Duelo" : undefined, dato: rival && id !== turno && id !== rival ? <></> : <b className="mf-pts tb-dato"><IcoTb n="corona" />{f.coronas} <IcoTb n="moneda" />{f.monedas}</b> }; }}>
        {final ? <article className="tn-carta td lm-fin"><CentroAjustado><div className="td-cuerpo"><p className="td-fin">¡Ganó {marcadorTablero(t).filter(f => f.lugar === 1).map(f => nombre(f.id)).join(" y ")}!</p><Premios v={v} /></div></CentroAjustado></article>
          : conCarta ? <article className={"tn-carta " + (carta ? (carta.tipo === "reto" ? "reto" : "verdad") : "lm-carta")} key={titulo}>
            <header><b>{carta ? (carta.tipo === "reto" ? "Reto" : "Verdad") : <><IcoTb n={et.e === "casilla" ? et.tipo : et.e === "moviendo" && et.pregunta === "corona" ? "corona" : et.e === "moviendo" && et.pregunta === "desvio" ? "desvio" : "tienda"} grande /></>}</b><span>{sub || nombre(turno)}</span></header>
            <p style={{ "--f": tamanoTexto(carta?.texto ?? titulo).toFixed(2) } as CSSProperties}>{carta?.texto ?? titulo}</p>
          </article>
          : <Cabeza titulo={titulo} sub={[`Ronda ${Math.min(t.ronda, t.totalRondas)} de ${t.totalRondas}`, t.dado && `Dado ${t.dado.join(" + ")}`, sub].filter(Boolean).join(" · ")} />}
      </PantallaLamina>
      {!final && !conCarta && !rival && <ol className="tb-marcador" aria-label="Marcador">
        {marcadorTablero(t).map(f => <li key={f.id} className={(f.fuera ? "fuera " : "") + (f.id === turno ? "turno" : "")} style={varsColor(colorDe(f.id, ids))}>
          <b className="tb-lugar dsp">{f.lugar}</b>
          <FichaJugador id={f.id} figura={miembros.find(m => m.id === f.id)?.figura} nombre={nombre(f.id)} color={colorDe(f.id, ids)} tamano={ids.length > 6 ? 40 : 50}>
            <span className="fj-datos"><span><IcoTb n="corona" /> <b>{f.coronas}</b></span><span><IcoTb n="moneda" /> <b>{f.monedas}</b></span>{f.objetos > 0 && <span><Ico id="mochila" color /> <b>{f.objetos}</b></span>}</span>
          </FichaJugador>
        </li>)}
      </ol>}
      {aviso && !conCarta && !rival && !final && <div className="tb-aviso d-pnl" role="status">{(() => { const x = textoAviso(aviso, nombre); return <><b className="dsp ol">{x.titulo}</b><span>{x.sub}</span></>; })()}</div>}
    </div>
  );
}

/** Los dos premios sorpresa. */
function Premios({ v }: { v: Publico }) {
  const t = v.tablero!, p = t.premios, lista = (xs: string[]) => (xs.length ? xs.map(id => nombreDe(v, id)).join(" y ") : "Nadie");
  return p ? <div className="tb-premios">
    <div><span className="nv-kick">Premio sorpresa · +1 <IcoTb n="corona" /></span><b>Rey de los minijuegos</b><span>{lista(p.masMj)}</span></div>
    <div><span className="nv-kick">Premio sorpresa · +1 <IcoTb n="corona" /></span><b>{t.op.social ? "El más atrevido" : "El que más juntó"}</b><span>{lista(p.masSociales)}</span></div>
  </div> : null;
}

/** Final en el celular: los premios sorpresa y el podio por coronas y monedas. */
export function FinTablero({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const t = v.tablero!;
  const ids = v.jugadores.map(j => j.id);
  const nombre = (id: string) => nombreDe(v, id);
  return (
    <div className="tb-fin d-pnl">
      <span className="tb-tit dsp ol">¡Se acabó la noche en la ciudad!</span>
      <Premios v={v} />
      <ol className="tb-podio">
        {marcadorTablero(t).map(f => <li key={f.id} className={"l" + Math.min(4, f.lugar)} style={varsColor(colorDe(f.id, ids))}>
          <b className="tb-lugar dsp">{f.lugar}</b>
          <FichaJugador id={f.id} figura={miembros.find(m => m.id === f.id)?.figura} nombre={nombre(f.id)} color={colorDe(f.id, ids)} tamano={f.lugar === 1 ? 64 : 46}>
            <span className="fj-datos"><span><IcoTb n="corona" /> <b>{f.coronas}</b></span><span><IcoTb n="moneda" /> <b>{f.monedas}</b></span></span>
          </FichaJugador>
        </li>)}
      </ol>
    </div>
  );
}
