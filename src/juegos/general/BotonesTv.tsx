// Las opciones de quien tiene el turno, enormes en la pantalla con su ficha y su color (Elías, 26 dic 2026). Se aprietan en
// su mando (RespondeMando); aquí solo se ven.
import { Ficha } from "../../pantallas/azotea/Mando";
import { respuestasDe } from "./contestaMando";
import { nombreDe, type Publico } from "./texto";
import "./botonera.css";

/** `quien`: de quién son. `chicas`: en un renglón debajo de la carta. */
export function BotonesTv({ v, quien, chicas = false }: { v: Publico; quien: string | undefined; chicas?: boolean }) {
  const ops = quien ? respuestasDe(v, quien) : [];
  if (!ops.length) return null;
  return (
    <div className={"btv" + (chicas ? " chicas" : "")} aria-label={`Opciones de ${nombreDe(v, quien!)}`}>
      {ops.map(o => <div key={o.b} className={`btv-b bt4-color ${o.b}`}><Ficha b={o.b} /><span><b>{o.texto}</b>{o.sub && <small>{o.sub}</small>}</span></div>)}
    </div>
  );
}
