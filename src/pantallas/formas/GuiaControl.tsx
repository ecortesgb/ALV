// «Mando» con un control de Xbox: dice cómo conectarlo, avisa cuando lo ve y qué hace cada botón (Elías, 27 dic 2026).
import { useEffect, useState } from "react";
import { controlVisto, type PadVisto } from "../../app/controlFisico";
import { FondoPartida } from "../../foro/FondoPartida";
import { BotonAtras, BotonMando, Ficha, Gatillo, type Simbolo } from "../azotea/Mando";
import { Marco } from "../comun";
import "../azotea/azotea.css";
import "./formas.css";

const LETRAS: { b: Simbolo; hace: string }[] = [{ b: "x", hace: "Aceptar · Saltar" }, { b: "o", hace: "Atrás · Golpe" }, { b: "c", hace: "Patada" }, { b: "t", hace: "Poder" }];
const ARRIBA = [{ b: "l1", hace: "Apuntar" }, { b: "r1", hace: "Cubrirse" }, { b: "l2", hace: "Segundo poder" }, { b: "r2", hace: "Agarrar" }] as const;

function useControl(): PadVisto | null {
  const [visto, setVisto] = useState<PadVisto | null>(null);
  useEffect(() => {
    const ver = () => { const n = controlVisto([...(navigator.getGamepads?.() ?? [])]); setVisto(a => (a?.nombre === n?.nombre && a?.estandar === n?.estandar ? a : n)); };
    ver(); const r = setInterval(ver, 250); return () => clearInterval(r);
  }, []);
  return visto;
}

export function GuiaControl({ alJugar, alVolver }: { alJugar: () => void; alVolver: () => void }) {
  const c = useControl(), hay = !!c, [listo, setListo] = useState(false);
  // El botón con el que aparece el control no cuenta como «Jugar»: primero se ve que ya se conectó, y ahí queda marcado.
  useEffect(() => { if (!hay) { setListo(false); return; } const t = setTimeout(() => setListo(true), 700); return () => clearTimeout(t); }, [hay]);
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="accion" />}>
      <main className="fj-caja fj-guia fj-xbox">
        <h1>Control de Xbox</h1>
        <p className={"fj-visto" + (c ? " si" : "")} role="status">{!c ? "Conéctalo y aprieta A" : c.estandar ? `${c.nombre} conectado` : `${c.nombre} conectado, pero sus botones pueden salir cambiados`}</p>
        <ol>
          <li>Conéctalo a este aparato, con cable USB o por Bluetooth.</li>
          <li>Por Bluetooth: deja apretado el botón de arriba hasta que el logo parpadee rápido y búscalo en los ajustes de Bluetooth.</li>
        </ol>
        <ul className="fj-letras" aria-label="Qué hace cada botón">{LETRAS.map(l => <li key={l.b}><Ficha b={l.b} /><span>{l.hace}</span></li>)}{ARRIBA.map(l => <li key={l.b}><Gatillo b={l.b} /><span>{l.hace}</span></li>)}</ul>
        <p className="fj-nota">Se ve y se juega en este aparato, con tu perfil. Los demás entran con el QR del lobby.</p>
        <div className="fj-pie"><BotonAtras onClick={alVolver} /><BotonMando key={String(listo)} b="x" grande autoFocus={listo} disabled={!listo} onClick={alJugar}>Jugar</BotonMando></div>
      </main>
    </Marco>
  );
}
