// Avisos a pantalla completa del flujo de juego (sala cerrada, te sacaron, entrando…) sobre una pared de piezas quieta:
// son pantallas de paso y no vale la pena prender el 3D.
import type { ReactNode } from "react";
import { Marco } from "../comun";
import "../azotea/azotea.css";
import "./lobby.css";
import "./partida.css";
import "../../foro/foro.css";

export const FondoPared = () => <div className="fp" aria-hidden="true"><div className="fr-foro" data-esc="aviso" /></div>;

export function AvisoCuarto({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <Marco clase="az lb pt-aviso" fondo={<FondoPared />}>
      <div className="lb-vacio" role="status">
        <b>{titulo}</b>
        {texto && <p>{texto}</p>}
        {children ?? <span className="lb-puntitos" aria-hidden="true"><i /><i /><i /></span>}
      </div>
    </Marco>
  );
}
