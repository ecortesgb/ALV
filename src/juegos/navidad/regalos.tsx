// Robo de regalos en la TV y en el celular (Navidad en familia, 22 dic 2026). Lo lleva el anfitrión desde su celular:
// escribe qué regalo abrió quien está activo, o toca el regalo que roba. Los demás celulares solo miran.
import { Ico } from "../../ds/Ico";
import { BotonMando } from "../../pantallas/azotea/Mando";
import { useState, type FormEvent } from "react";
import { colorDe } from "../../app/colorJugador";
import { LARGO_DESC, MAX_ROBOS, puedeRobar, type EstadoRegalos } from "../../engine/navidad/regalos";
import { Burbuja } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import type { Controlar } from "./navidad";
import "./navidad.css";

const figura = (miembros: Miembro[], id: string) => miembros.find(m => m.id === id)?.figura;
/** Un candado por robo; al llegar al máximo, congelado. */
const Robos = ({ n }: { n: number }) => (n >= MAX_ROBOS ? <><Ico id="copo" /> Congelado</> : <span aria-label={`${n} ${n === 1 ? "robo" : "robos"}`}>{Array.from({ length: n }, (_, i) => <Ico key={i} id="candado" />)}</span>);

/** Qué está pasando, en una línea. */
export function lineaRegalos(v: Publico, t: EstadoRegalos): string {
  const a = t.activo ? nombreDe(v, t.activo) : "";
  if (t.etapa === "final") return "¡Todos tienen regalo! Feliz Navidad";
  if (t.etapa === "cambio-final") return `${a} puede cambiar su regalo o quedárselo`;
  return t.prohibido ? `A ${a} le robaron: abre otro o roba uno` : `${a}: abre un regalo o roba uno`;
}

/** La mesa de regalos: cada quien con el suyo (o «sin abrir»), el activo al frente. */
function Mesa({ v, t, miembros, compacta }: { v: Publico; t: EstadoRegalos; miembros: Miembro[]; compacta?: boolean }) {
  const ids = v.jugadores.map(j => j.id);
  const orden = t.activo ? [t.activo, ...t.orden.filter(j => j !== t.activo)] : t.orden;
  return (
    <ul className={"nv-mesa" + (compacta ? " compacta" : "")} aria-label="Regalos">
      {orden.map(id => {
        const r = t.regalos.find(x => x.de === id);
        return (
          <li key={id} className={"nv-lugar" + (id === t.activo ? " activo" : "") + (r && r.robos >= MAX_ROBOS ? " congelado" : "")}>
            <Burbuja p={{ id, nombre: nombreDe(v, id), figura: figura(miembros, id), color: colorDe(id, ids) }} tamano={compacta ? "2em" : "3.4em"} />
            <span className="nv-quien dsp">{nombreDe(v, id)}</span>
            {r ? <span className="nv-regalo"><b>{r.desc}</b>{r.robos > 0 && <small><Robos n={r.robos} /></small>}</span>
              : <span className="nv-regalo nv-sin"><Ico id="regalo" /> Sin abrir</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function TvRegalos({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const t = v.navidad as EstadoRegalos;
  return (
    <section className="nv-juego nv-tv" aria-label="Robo de regalos">
      <h2 className="nv-titulo dsp"><Ico id="regalo" color /> Robo de regalos</h2>
      <p className="nv-linea dsp" role="status">{lineaRegalos(v, t)}</p>
      <Mesa v={v} t={t} miembros={miembros} />
    </section>
  );
}

export function CelularRegalos({ v, miembros, controlar }: { v: Publico; miembros: Miembro[]; controlar?: Controlar }) {
  const t = v.navidad as EstadoRegalos;
  const [desc, setDesc] = useState("");
  if (!controlar) return (
    <section className="nv-juego nv-cel" aria-label="Robo de regalos">
      <p className="nv-linea dsp" role="status">{lineaRegalos(v, t)}</p>
      <Mesa v={v} t={t} miembros={miembros} compacta />
      <p className="a-suave nv-nota">El anfitrión lleva el juego.</p>
    </section>
  );
  const abrir = (ev: FormEvent) => { ev.preventDefault(); if (!desc.trim()) return; controlar("navidad-abrir", { desc }); setDesc(""); };
  const robables = t.regalos.filter(r => puedeRobar(t, r.id));
  const yaTiene = !!t.activo && t.regalos.some(r => r.de === t.activo);
  return (
    <section className="nv-juego nv-cel" data-equipo="" aria-label="Robo de regalos">
      <p className="nv-linea dsp" role="status">{lineaRegalos(v, t)}</p>
      {t.etapa === "jugando" && !yaTiene && (
        <form className="nv-abrir" onSubmit={abrir}>
          <label className="nv-et" htmlFor="nv-desc">¿Qué regalo abrió {t.activo ? nombreDe(v, t.activo) : ""}?</label>
          <div className="nv-fila">
            <input id="nv-desc" className="nv-campo" value={desc} maxLength={LARGO_DESC} placeholder="Ej. Taza de reno" onChange={e => setDesc(e.target.value)} autoComplete="off" />
            <BotonMando b="x" grande type="submit" className="pt-momento" disabled={!desc.trim()}>Abrir</BotonMando>
          </div>
        </form>
      )}
      {t.etapa !== "final" && robables.length > 0 && (
        <div className="nv-robar">
          <span className="nv-et">{t.etapa === "cambio-final" ? "Cambiar por…" : "…o robar:"}</span>
          <div className="nv-botones">{robables.map(r => (
            <button key={r.id} type="button" className="nv-btn" onClick={() => controlar("navidad-robar", { regalo: r.id })}>
              <b>{r.desc}</b><small>de {nombreDe(v, r.de)}{r.robos > 0 && <> · <Robos n={r.robos} /></>}</small>
            </button>
          ))}</div>
        </div>
      )}
      <Mesa v={v} t={t} miembros={miembros} compacta />
      <div className="nv-pie">
        {t.etapa === "cambio-final" && <BotonMando b="x" grande className="pt-momento" onClick={() => controlar("navidad-quedarse")}>Se queda con el suyo</BotonMando>}
        {t.historial.length > 0 && <BotonMando b="o" onClick={() => controlar("navidad-deshacer")}>Deshacer</BotonMando>}
      </div>
    </section>
  );
}
