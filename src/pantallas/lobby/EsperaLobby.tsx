// Lobby vacío (ruta #/jugar): cuando alguien elige En línea o Físico y el administrador todavía no abre el lobby.
// Sin códigos (Elías, 22 nov): en cuanto el lobby aparece, entra solo. Sin el administrador no se puede empezar.
import { useEffect } from "react";
import { ir } from "../../app/rutas";
import { useLobby, useLobbyAbierto } from "../../app/lobby";
import { Marco } from "../comun";
import { CUPO_LOBBY, foroDeLugares, lugaresLobby } from "../SalaEspera";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import "../azotea/azotea.css";
import "./lobby.css";
import { FondoLobby } from "../../foro/FondoLobby";
import { jugarEnEsteAparato } from "./Lobby";
import { useSesion } from "../../app/sesion";
import { usePuedeEmpezar } from "../../app/anfitrion";
import { figuraActiva, useCapsulas } from "../../app/figura3d";

const VACIO = foroDeLugares(lugaresLobby([]), .8);

export function EsperaLobby() {
  const info = useLobbyAbierto(), puede = usePuedeEmpezar();
  const anunciado = useLobby();
  const codigo = info?.codigo ?? anunciado;
  const ses = useSesion();
  const caps = useCapsulas(ses.uid);
  useEffect(() => { if (codigo) ir("sala", codigo); }, [codigo]);
  return (
    <Marco clase="az lb" fondo={<FondoLobby foro={VACIO} />}>
      <div className="lb-caja">
        <header className="lb-top">
          <BotonAtras onClick={() => ir("inicio")} />
          <div className="lb-banner" role="status"><span className="lb-banner-n">0/{CUPO_LOBBY}</span><span className="lb-banner-t">Lobby vacío</span></div>
          <span className="lb-top-der" />
        </header>
        <div className="lb-vacio">
          <b>{puede ? "No hay una sala abierta" : "Esperando al administrador"}</b>
          <p>{puede ? "Ábrela desde «¡Jugar!» o juega aquí." : "En cuanto abra su sala entras sin hacer nada. Sin él no se puede jugar."}</p>
          <span className="lb-puntitos" aria-hidden="true"><i /><i /><i /></span>
          {/* 053: sin esperar a nadie: todos juegan en este aparato y cada cuenta gana sus puntos. */}
          {puede ? <><BotonMando b="x" grande className="pt-momento" onClick={() => jugarEnEsteAparato({ id: ses.uid, nombre: ses.nombre, figura: figuraActiva(caps) })}>Jugar en este aparato</BotonMando>
          <BotonMando b="t" onClick={() => ir("solo")}>Jugar solo contra rivales</BotonMando></>
            : <BotonMando b="t" onClick={() => ir("personalizar")}>Cambiar personaje</BotonMando>}
        </div>
      </div>
    </Marco>
  );
}
