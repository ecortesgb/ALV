// La pantalla se quedó sin celulares: en los menús pide volver a conectar uno; en plena partida solo lo avisa en una esquina.
// Sirve el celular de cualquiera de la sala: si el del anfitrión no está, manda el que haya.
import { useEffect, useState } from "react";
import { olvidarSala, sirveDePantalla, usePantallaMando } from "../../app/pantallaMando";
import { useForma } from "../../app/forma";
import { darPase, quitarPase, seExige, useAbriendoJuego, usePase } from "../../app/puerta";
import { ir, useRuta } from "../../app/rutas";
import { enlace, enlaceSala } from "../../servicios/enlace";
import { Qr } from "../lobby/Cast";
import "../azotea/azotea.css";
import "./tele.css";

/** Lo que tarda un celular en avisar que está al abrir o recargar. */
const GRACIA_MS = 5000, GRACIA_CARGA_MS = 12_000;

export function SinMando() {
  const p = usePantallaMando(), { ruta } = useRuta(), pase = usePase(), [deGrande] = useState(() => sirveDePantalla() && seExige()), forma = useForma();
  // Computadora en «solo» o «rápido»: se juega con ratón y teclado, no hace falta un celular.
  const pide = deGrande && (forma !== "solo" && forma !== "rapido" || p.activa);
  const abriendo = useAbriendoJuego(), hay = p.celulares.length > 0, solo = pide && !!p.sala && !hay && !abriendo && ruta !== "tv", [falta, setFalta] = useState(false);
  useEffect(() => { if (pide && hay) darPase(); }, [pide, hay]);
  useEffect(() => { if (!solo) { setFalta(false); return; } const t = setTimeout(() => setFalta(true), performance.now() < 20_000 ? GRACIA_CARGA_MS : GRACIA_MS); return () => clearTimeout(t); }, [solo]);
  // La cerraron desde el celular: el QR de esa sala ya no sirve. La pantalla vuelve a su código, listo para conectarse otra vez.
  const id = p.sala?.id, codigo = p.sala?.codigo, anfitrion = p.sala?.anfitrion;
  useEffect(() => {
    if (!solo || !id || !codigo || !anfitrion) return;
    let vivo = true;
    const ver = () => void enlace.miembros({ id, codigo, modo: "mesa", anfitrionId: anfitrion }).then(m => { if (!vivo || m !== null) return; olvidarSala(id); quitarPase(); ir("inicio"); });
    ver(); const r = setInterval(ver, 2500); return () => { vivo = false; clearInterval(r); };
  }, [solo, id, codigo, anfitrion]);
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
