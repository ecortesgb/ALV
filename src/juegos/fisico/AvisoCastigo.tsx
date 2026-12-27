import { nombreDe, type Publico } from "../general/texto";
import { selFisico } from "./herramientas";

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
