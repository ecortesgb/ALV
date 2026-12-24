// ALV Tablero en la Pantalla (TV o laptop). Solo la vista pública: la ciudad en 3D a pantalla completa, el marcador a
// la izquierda (coronas y monedas), arriba lo que pasa, la carta social en grande y, al final, los premios sorpresa y el podio.
import { Ico } from "../../ds/Ico";
import { useEffect, useState } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { FichaJugador } from "../../pantallas/lobby/Ficha";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { EscenaCiudad } from "./escena";
import { marcadorTablero, textoAviso, textoEtapa } from "./logica";
import "../impostor/mesaNave.css";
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
  const figura = (id: string) => miembros.find(m => m.id === id)?.figura;
  const aviso = useAviso(v);
  const final = t.etapa.e === "final";
  const { titulo, sub } = textoEtapa(t, nombre);
  const et = t.etapa;
  const carta = et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente" ? v.carta : undefined;
  const mucho = ids.length > 6;
  return (
    <div className={"tb-tv" + (mucho ? " mucho" : "")}>
      <EscenaCiudad v={v} miembros={miembros} />
      {!final && <header className="nm-tv-cab tb-cab">
        <span className="nv-kick">Ronda {Math.min(t.ronda, t.totalRondas)} de {t.totalRondas}{t.dado && <> · <IcoTb n="dado-doble" /> {t.dado.join(" + ")}</>}</span>
        <span className="nm-tv-t dsp ol">{et.e === "casilla" && <IcoTb n={et.tipo} grande />}{titulo}</span>
        {sub && <span className="nv-pant-sub">{sub}</span>}
      </header>}
      <ol className="tb-marcador" aria-label="Marcador">
        {marcadorTablero(t).map(f => <li key={f.id} className={(f.fuera ? "fuera " : "") + (f.id === t.orden[t.turno] && !final ? "turno" : "")} style={varsColor(colorDe(f.id, ids))}>
          <b className="tb-lugar dsp">{f.lugar}</b>
          <FichaJugador id={f.id} figura={figura(f.id)} nombre={nombre(f.id)} color={colorDe(f.id, ids)} tamano={mucho ? 40 : 50}>
            <span className="fj-datos"><span><IcoTb n="corona" /> <b>{f.coronas}</b></span><span><IcoTb n="moneda" /> <b>{f.monedas}</b></span>{f.objetos > 0 && <span><Ico id="mochila" color /> <b>{f.objetos}</b></span>}</span>
          </FichaJugador>
        </li>)}
      </ol>
      {carta && <div className="tb-carta d-pnl"><span className="nv-kick">{carta.tipo === "reto" ? "Reto" : "Verdad"}</span><p className="dsp">{carta.texto}</p></div>}
      {aviso && !carta && !final && <div className="tb-aviso d-pnl" role="status">{(() => { const x = textoAviso(aviso, nombre); return <><b className="dsp ol">{x.titulo}</b><span>{x.sub}</span></>; })()}</div>}
      {final && <FinTablero v={v} miembros={miembros} />}
    </div>
  );
}

/** Final: los dos premios sorpresa y el podio por coronas y monedas. */
export function FinTablero({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const t = v.tablero!;
  const ids = v.jugadores.map(j => j.id);
  const nombre = (id: string) => nombreDe(v, id);
  const p = t.premios;
  const lista = (xs: string[]) => (xs.length ? xs.map(nombre).join(" y ") : "Nadie");
  return (
    <div className="tb-fin d-pnl">
      <span className="nm-tv-t dsp ol">¡Se acabó la noche en la ciudad!</span>
      {p && <div className="tb-premios">
        <div><span className="nv-kick">Premio sorpresa · +1 <IcoTb n="corona" /></span><b>Rey de los minijuegos</b><span>{lista(p.masMj)}</span></div>
        <div><span className="nv-kick">Premio sorpresa · +1 <IcoTb n="corona" /></span><b>{t.op.social ? "El más atrevido" : "El que más juntó"}</b><span>{lista(p.masSociales)}</span></div>
      </div>}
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
