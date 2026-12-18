// La fila de personajes 3D de la TV de Físico (como la de El impostor): cada figura con su color, su nombre y sus puntos,
// y reacciona cuando el administrador da o quita puntos. También el aviso del castigo vigente.
import type { CSSProperties } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { Escena3D, enEscena, type EnEscena } from "../../app/figura3d";
import { NombreJugador } from "../../pantallas/comun";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { momentosFisico } from "./escenaFisicoDatos";
import { selFisico } from "./herramientas";
import "./fisico.css";

export { momentosFisico } from "./escenaFisicoDatos";

export function EscenaFisico({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const ids = v.jugadores.map(j => j.id);
  const figuras: EnEscena[] = ids.map((id, i) => ({ ...enEscena(id, miembros.find(m => m.id === id)?.figura), color: colorDe(id, ids)?.base, columna: i }));
  const estilo = { "--lugares": ids.length } as CSSProperties;
  const mov = momentosFisico(v);
  return (
    <div className={"fi-esc" + (ids.length > 5 ? " muchos" : "")} style={estilo}>
      <div className="fi-esc-cols" aria-hidden="true">
        {ids.map(id => <div key={id} className="fi-esc-col" style={varsColor(colorDe(id, ids))} />)}
      </div>
      <Escena3D modo="sala" figuras={figuras} columnas={ids.length} momentos={mov} className="fi-esc-3d" />
      <ul className="fi-esc-rot" aria-label="Jugadores">
        {ids.map(id => {
          const m = mov.find(x => x.id === id);
          return (
            <li key={id} className={"fi-esc-j" + (m ? ` ${m.cual}` : "")} style={varsColor(colorDe(id, ids))}>
              <span className="fi-esc-nom"><NombreJugador nombre={nombreDe(v, id)} figura={miembros.find(x => x.id === id)?.figura} /></span>
              <span className="fi-esc-pts dsp ol">{v.puntos[id] ?? 0}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** «Castigo para Beto: …» (y, si falta su permiso, que se espera). Nada si no hay castigo. */
export function AvisoCastigo({ v }: { v: Publico }) {
  const c = selFisico(v).castigo;
  if (!c) return null;
  const quien = nombreDe(v, c.jugador);
  return (
    <p className={"fi-castigo " + c.estado} role="status">
      <b>Castigo para {quien}:</b> {c.texto}
      {c.estado === "pregunta" && <small>Esperando que {quien} acepte</small>}
      {c.estado === "cambiado" && <small>Cambiado a uno sin contacto</small>}
    </p>
  );
}
