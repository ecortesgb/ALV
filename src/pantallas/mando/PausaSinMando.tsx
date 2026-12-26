// En la pantalla: si a alguien se le cae el celular a media partida, el juego se pausa y espera (Elías, 26 dic 2026).
// Al volver, la partida sigue sola donde iba; quien quede con un mando puede decidir seguir sin esperar.
import { useEffect, useRef, useState } from "react";
import { usePantallaMando } from "../../app/pantallaMando";
import { enlaceSala } from "../../servicios/enlace";
import { BotonMando } from "../azotea/Mando";
import { Qr } from "../lobby/Cast";
import { faltantes } from "./faltantes";
import "./tele.css";

export function PausaSinMando({ pausada, puede, jugadores, miembros, codigo, pausar }: { pausada: boolean; /** La partida está corriendo (ni explicación ni final). */ puede: boolean; jugadores: string[]; miembros: { id: string; nombre: string }[]; codigo: string; pausar: (si: boolean) => void }) {
  const { celulares } = usePantallaMando(), vistos = useRef(new Set<string>()), [sin, setSin] = useState<ReadonlySet<string>>(new Set());
  celulares.forEach(id => vistos.current.add(id));
  const falta = faltantes({ vistos: vistos.current, celulares, jugadores, miembros: miembros.map(m => m.id), sin }), hay = falta.length > 0;
  // La pausa que puso esta pantalla: «pidiendo» hasta que la partida la confirma.
  const mia = useRef<"no" | "pidiendo" | "puesta">("no"), [, pintar] = useState(0);
  const poner = (x: typeof mia.current) => { mia.current = x; pintar(n => n + 1); };
  useEffect(() => { const vuelven = [...sin].filter(id => celulares.includes(id)); if (vuelven.length) setSin(s => new Set([...s].filter(id => !vuelven.includes(id)))); }, [celulares, sin]);
  useEffect(() => {
    if (pausada && mia.current === "pidiendo") poner("puesta");
    else if (!pausada && mia.current === "puesta") { poner("no"); if (hay) setSin(s => new Set([...s, ...falta])); } // alguien tocó «Seguir»
  }, [pausada]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (hay && puede && !pausada && mia.current === "no") { const t = setTimeout(() => { poner("pidiendo"); pausar(true); }, 800); return () => clearTimeout(t); }
    if (!hay && mia.current !== "no" && pausada) { const t = setTimeout(() => { poner("no"); pausar(false); }, 2000); return () => clearTimeout(t); }
  }, [hay, puede, pausada]); // eslint-disable-line react-hooks/exhaustive-deps
  if (mia.current === "no" || !pausada) return null;
  const nombres = falta.map(id => miembros.find(m => m.id === id)?.nombre ?? "alguien").join(", ");
  return <div className="sm-tapa sm-pausa" role="dialog" aria-modal="true" aria-label={hay ? "Juego en pausa" : "Seguimos"}>
    {hay ? <><div><h2>Se desconectó {nombres}</h2><p>El juego está en pausa. Vuelve a abrir ALV en tu celular y sigues donde ibas. Si no aparece, escanea el código.</p>
      <BotonMando b="x" grande className="pt-momento" onClick={() => { setSin(s => new Set([...s, ...falta])); poner("no"); pausar(false); }}>Seguir sin esperar</BotonMando></div>
      <Qr texto={enlaceSala(codigo)} etiqueta="Código QR para volver a la partida" /></> : <div><h2>¡Ya volvió!</h2><p>Seguimos donde íbamos.</p></div>}
  </div>;
}
