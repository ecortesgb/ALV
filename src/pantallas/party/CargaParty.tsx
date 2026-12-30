// Empezar un minijuego de ALV PARTY. Ya no hay tarjetas antes (Elías, 26 dic 2026: «mejor que solo se quede la segunda
// explicativa»): la página del juego enseña quién va llegando y ahí Don ALVur explica las reglas.
// El anfitrión avisa por la difusión de la sala («party-<sala>»); la Pantalla y los celulares lo oyen y cada quien abre su
// parte. Lo que llega se valida (leerAvisoParty); nunca decide nada del juego.
import { useEffect, useState } from "react";
import { abrirJuego } from "../../app/marco";
import { useSesion } from "../../app/sesion";
import { conVuelta, urlsParty, leerAvisoParty, type AvisoParty } from "../../content/party";
import { personajeDeFigura } from "../../personajes/integracion";
import { abrirDifusion } from "../../servicios/difusion";
import "./party.css";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;

/** El anfitrión avisa a la sala que empieza un minijuego. Se repite por si alguien se estaba conectando. */
export function avisarParty(salaId: string, aviso: AvisoParty) {
  const d = abrirDifusion(`party-${salaId}`), decir = () => d.enviar("abrir", { ...aviso });
  decir(); setTimeout(decir, 900); setTimeout(decir, 2500);
  setTimeout(() => d.cerrar(), 5000);
}

/** Oye los avisos de minijuego de la sala. */
export function useAvisoParty(salaId: string | undefined): AvisoParty | null {
  const [aviso, setAviso] = useState<AvisoParty | null>(null);
  useEffect(() => {
    if (!salaId) return;
    const d = abrirDifusion(`party-${salaId}`, (e, datos) => { if (e === "abrir") { const a = leerAvisoParty(datos); if (a) setAviso(a); } });
    return d.cerrar;
  }, [salaId]);
  return aviso;
}

/** Abre lo que le toca a este aparato: el juego (`tv`) o su mando. */
export function CargaParty({ aviso, rol, nombre, figura, soloMuestra = false, soyAnfitrion = false, volver }: { aviso: AvisoParty; soyAnfitrion?: boolean; /** Sala a la que se regresa al salir. */ volver?: string; /** Es la pantalla de todos: muestra el juego y nadie juega en ella. */ soloMuestra?: boolean; rol: "tv" | "mando"; nombre?: string; figura?: unknown }) {
  // Sin Pantalla, el aparato del anfitrión muestra el juego y además es su mando (botones encima).
  useEffect(() => abrirJuego(conVuelta(urlsParty(aviso, aviso.sala, BASE(), nombre, personajeDeFigura(figura), rol === "tv" && !soloMuestra, soyAnfitrion)[rol], volver)), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Para el lobby (celulares): si el anfitrión empieza un minijuego, abre su mando. */
export function EscuchaParty({ salaId, figura }: { salaId: string | undefined; figura?: unknown }) {
  const ses = useSesion(), aviso = useAvisoParty(salaId);
  return aviso ? <CargaParty key={aviso.sala} aviso={aviso} rol="mando" nombre={ses.nombre} figura={figura} /> : null;
}
