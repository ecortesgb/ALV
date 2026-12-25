// La pantalla se quedó sin celulares: en los menús pide volver a conectar uno; en plena partida solo lo avisa en una esquina.
// Sirve el celular de cualquiera de la sala: si el del anfitrión no está, manda el que haya.
import { useEffect, useState } from "react";
import { sirveDePantalla, usePantallaMando } from "../../app/pantallaMando";
import { darPase, quitarPase, seExige, usePase } from "../../app/puerta";
import { useRuta } from "../../app/rutas";
import { enlaceSala } from "../../servicios/enlace";
import { Qr } from "../lobby/Cast";
import "../azotea/azotea.css";
import "./tele.css";

/** Lo que tarda un celular en avisar que está al abrir o recargar. */
const GRACIA_MS = 5000;

export function SinMando() {
  const p = usePantallaMando(), { ruta } = useRuta(), pase = usePase(), [pide] = useState(() => sirveDePantalla() && seExige());
  const hay = p.celulares.length > 0, solo = pide && !!p.sala && !hay && ruta !== "tv", [falta, setFalta] = useState(false);
  useEffect(() => { if (pide && hay) darPase(); }, [pide, hay]);
  useEffect(() => { if (!solo) { setFalta(false); return; } const t = setTimeout(() => setFalta(true), GRACIA_MS); return () => clearTimeout(t); }, [solo]);
  // Se cerró la sala: ya no hay por dónde mandar, se vuelve a pedir el código.
  const sinSala = pide && pase && !p.sala && ruta !== "sala" && ruta !== "tv";
  useEffect(() => { if (!sinSala) return; const t = setTimeout(quitarPase, 2500); return () => clearTimeout(t); }, [sinSala]);
  if (!falta || !p.sala) return null;
  const qr = <Qr texto={enlaceSala(p.sala.codigo)} etiqueta="Código QR para volver a conectar un celular" />;
  if (p.ve !== "menu" && ruta === "sala") return <div className="D az"><aside className="sm-esquina" role="status">{qr}<p><b>Sin control</b>Abre ALV en tu celular o escanea</p></aside></div>;
  return (
    <div className="D az"><div className="sm-tapa" role="dialog" aria-modal="true" aria-label="Conecta un celular">
      <div><h2>Conecta un celular</h2><p>Aquí todo se mueve con el celular. Si ya estabas, desbloquéalo y vuelve a ALV. Si no, escanea el código.</p><p>Sala <b>{p.sala.codigo}</b></p></div>{qr}
    </div></div>
  );
}
