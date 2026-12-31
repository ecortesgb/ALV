// Lo que comparten El impostor y Aldeanos en la TV: el título, los votos sobre cada quien y el final con castigos.
import { colorDe } from "../../app/colorJugador";
import { CentroAjustado } from "../../pantallas/FilaMesa";
import { FichaJugador } from "../../pantallas/lobby/Ficha";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "./texto";
import "./asamblea.css";

export const Cabeza = ({ titulo, sub }: { titulo?: string; sub?: string }) => <div className="lm-cab">{titulo && <p className="tn-titulo">{titulo}</p>}{sub && <p className="lm-sub">{sub}</p>}</div>;

/** Votos de alguien: con votos a la vista, las caras de quienes votaron; secretos, solo cuántos (al revelar). */
export function Votos({ v, miembros, de, n }: { v: Publico; miembros: Miembro[]; de: string[] | null; n: number }) {
  const cuantos = de ? de.length : n, ids = v.jugadores.map(j => j.id);
  if (!cuantos) return null;
  return <span className="lm-votos" aria-label={`${cuantos} ${cuantos === 1 ? "voto" : "votos"}`}><b key={cuantos}>{cuantos}</b>
    {de?.slice(0, 5).map(id => <FichaJugador key={id} id={id} figura={miembros.find(m => m.id === id)?.figura} nombre={nombreDe(v, id)} color={colorDe(id, ids)} tamano={Math.round((typeof innerHeight === "number" ? innerHeight : 720) * .052)} soloCara />)}</span>;
}

/** El final: quién ganó y, si se jugó con castigos, el de cada quien. */
export function CastigosTv({ v, titulo, detalle, castigos = {} }: { v: Publico; titulo: string; detalle?: string; castigos?: Record<string, { texto: string; anulado?: boolean; doble?: boolean; mitad?: boolean; de?: string }> }) {
  const l = Object.entries(castigos);
  return <article className="tn-carta td lm-fin">
    <CentroAjustado><div className="td-cuerpo"><p className="td-fin">{titulo}</p>{detalle && <p className="td-detalle">{detalle}</p>}
      {l.length > 0 && <ul className="lm-castigos">{l.map(([id, c]) => <li key={id} className={c.anulado ? "anulado" : ""}><b>{nombreDe(v, id)}</b> <span>{c.texto}</span>
        {(c.anulado || c.doble || c.mitad || c.de) && <small>{c.anulado ? "Cancelado con una táctica" : [c.de && `Era de ${nombreDe(v, c.de)}`, c.doble && "Va dos veces", c.mitad && "Va a la mitad"].filter(Boolean).join(" · ")}</small>}</li>)}</ul>}
      {l.length > 0 && <p className="lm-nota">Quien no quiera hacerlo, no lo hace.</p>}
    </div></CentroAjustado>
  </article>;
}
