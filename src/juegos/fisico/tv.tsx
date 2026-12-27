// Juego físico en la Pantalla (TV o laptop). Solo la vista pública.
import type { Miembro } from "../../servicios/enlace";
import { conEstudioRisa, EstudioRisa } from "../navidad/EstudioRisa";
import type { Publico } from "../general/texto";
import { AvisoCastigo } from "./AvisoCastigo";
import { EscenarioFisico } from "./escenario";
import { risaDeVista } from "./risa";
import "./fisico.css";

export function TvFisico({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const r = risaDeVista(v);
  return r && conEstudioRisa(v) ? <><AvisoCastigo v={v} /><EstudioRisa v={v} r={r} miembros={miembros} /></> : <EscenarioFisico v={v} miembros={miembros} />;
}
