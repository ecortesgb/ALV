// La insignia de un logro: marco por rareza (o bloqueado) y su dibujo encima. Aparte de la galería: también la usan el aviso y el perfil.
import { useState } from "react";
import type { FilaLogro } from "../../servicios/logros";
import { arteHub } from "../azotea/Cabecera";
import "./logros.css";

const BASE = import.meta.env.BASE_URL;
const faltan = new Set<string>();
export function Arte({ nombre, alterno, className = "" }: { nombre: string; alterno?: string; className?: string }) {
  const [falta, setFalta] = useState(() => faltan.has(nombre));
  if (falta && !alterno) return null;
  return <img decoding="async" className={className} src={falta ? alterno : `${BASE}arte/ui/logros/${nombre}.webp`} alt="" draggable={false}
    onError={() => { if (!falta) { faltan.add(nombre); setFalta(true); } }} />;
}

export function Insignia({ l, grande }: { l: Pick<FilaLogro, "clave" | "rareza" | "ganado"> & { oculto?: boolean }; grande?: boolean }) {
  const ganado = !!l.ganado, secreto = !!l.oculto && !ganado;
  return (
    <span className={`lg-insignia r-${l.rareza}` + (ganado ? " ganado" : " bloqueado") + (secreto ? " secreto" : "") + (grande ? " grande" : "")} aria-hidden="true">
      <Arte nombre={ganado ? `insignia-${l.rareza}` : secreto ? "insignia-oculta" : "insignia-bloqueada"} className="lg-marco" />
      {secreto ? <span className="lg-interroga">?</span> : <Arte nombre={`logro-${l.clave}`} alterno={arteHub("icono-logros")} className="lg-dibujo" />}
    </span>
  );
}
