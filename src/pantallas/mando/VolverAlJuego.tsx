// En el celular: se cerró o se salió a media partida y el juego sigue en la pantalla. Un toque lo regresa a donde iba.
import { useEffect, useState } from "react";
import { abrirJuego } from "../../app/marco";
import { sirveDePantalla } from "../../app/pantallaMando";
import { ir, useRuta } from "../../app/rutas";
import { borrarVuelta, CAMBIO_VUELTA, vueltaGuardada, type Vuelta } from "../../app/volverJuego";
import { BotonMando } from "../azotea/Mando";
import { useSalaRecordada } from "./vista";
import "../azotea/azotea.css";
import "./tele.css";

export function VolverAlJuego() {
  const { ruta } = useRuta(), sala = useSalaRecordada(), [v, setV] = useState<Vuelta | null>(null);
  useEffect(() => {
    const ver = () => setV(sirveDePantalla() ? null : vueltaGuardada());
    // En la sala se espera a saber si la pantalla está ahí: si está, el juego ya terminó y no hay nada que ofrecer.
    const t = setTimeout(ver, ruta === "sala" ? 4000 : 0);
    document.addEventListener("visibilitychange", ver); addEventListener("pageshow", ver); addEventListener(CAMBIO_VUELTA, ver);
    return () => { clearTimeout(t); removeEventListener(CAMBIO_VUELTA, ver); document.removeEventListener("visibilitychange", ver); removeEventListener("pageshow", ver); };
  }, [ruta]);
  // Con la sala a la mano ya existe «Volver al mando»; estar en la sala es haber vuelto.
  if (!v || ruta === "tv" || "codigo" in v && (ruta === "sala" || !!sala)) return null;
  const volver = () => { setV(null); if ("url" in v) abrirJuego(v.url); else ir("sala", v.codigo); };
  return <div className="D az"><div className="sm-tapa sm-volver" role="dialog" aria-modal="true" aria-label="Volver al juego"><div>
    <h2>Tu juego sigue</h2><p>Está en la pantalla. Vuelve y sigues donde ibas.</p>
    <BotonMando b="x" grande className="pt-momento" onClick={volver}>Reconectar</BotonMando>
    <BotonMando b="o" className="pt-momento sec" onClick={() => { borrarVuelta(); setV(null); }}>Ya no</BotonMando>
  </div></div></div>;
}
