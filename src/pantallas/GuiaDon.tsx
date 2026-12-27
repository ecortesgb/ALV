// Don ALVur explica cada sección la primera vez que se abre; en las siguientes visitas saluda con una línea (una vez por sesión).
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNarrador } from "../app/narrador";
import { conBotones } from "../app/estiloBotones";
import { GUIA_DON, type TemaGuia } from "../content/guiaDon";
import { DonFigura } from "../juegos/navidad/DonFigura";
import { BotonMando } from "./azotea/Mando";
import "../juegos/navidad/don.css";
import "./guiaDon.css";

const CLAVE = "alv-guia-don", oyentes = new Set<() => void>();
const leer = (): string => { try { return localStorage.getItem(CLAVE) ?? ""; } catch { return ""; } };
const poner = (temas: string[]) => { try { localStorage.setItem(CLAVE, temas.join(",")); } catch { /* sin almacenamiento */ } oyentes.forEach(f => f()); };
const lista = () => leer().split(",").filter(Boolean);
/** Desde Configuración: vuelve a explicar todo. */
export const repetirGuia = () => poner([]);
const saludadas = new Set<TemaGuia>();

export function GuiaDon({ tema, dentro }: { tema: TemaGuia; /** Dentro de una caja (el mando girado), no de toda la ventana. */ dentro?: boolean }) {
  const vistas = useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, leer, () => tema), tono = useNarrador();
  const g = GUIA_DON[tema], nueva = !vistas.split(",").includes(tema), [paso, setPaso] = useState(0), [visita, setVisita] = useState("");
  useEffect(() => { setPaso(0); }, [tema]);
  useEffect(() => {
    setVisita("");
    if (nueva || tono === "apagado" || !g.visita || saludadas.has(tema)) return;
    const a = setTimeout(() => { saludadas.add(tema); setVisita(g.visita![Math.floor(Math.random() * g.visita!.length)]!); }, 900), b = setTimeout(() => setVisita(""), 6400);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [tema]); // eslint-disable-line react-hooks/exhaustive-deps
  if (tono === "apagado") return null;
  // Encima de todo: fuera del mando va en la raíz del documento, para que ninguna barra de la pantalla la tape.
  const encima = (n: ReactNode) => (dentro ? <>{n}</> : createPortal(<div className="alv D az gd-raiz">{n}</div>, document.body));
  if (!nueva) return visita ? encima(<div className={"gd-visita v-" + tema} role="status"><DonFigura className="gd-cara" cual="saludar" n={1} /><p><b>Don ALVur</b>{visita}</p></div>) : null;
  const cerrar = () => { saludadas.add(tema); poner([...lista(), tema]); }, ultimo = paso >= g.pasos.length - 1;
  return encima(
    <div className={"gd-velo" + (dentro ? " dentro" : "")} role="dialog" aria-modal="true" aria-label={`Don ALVur explica: ${g.titulo}`}>
      <div className="gd-caja">
        <DonFigura className="gd-figura" cual={paso % 2 ? "bailar" : "saludar"} n={paso + 1} />
        <div className="gd-globo">
          <small>Don ALVur</small><h2>{g.titulo}</h2><p aria-live="polite">{conBotones(g.pasos[paso]!)}</p>
          <div className="gd-botones">
            <BotonMando b="x" grande onClick={() => (ultimo ? cerrar() : setPaso(paso + 1))}>{ultimo ? "¡Entendido!" : "Sigue"}</BotonMando>
            <BotonMando b="o" onClick={() => poner(Object.keys(GUIA_DON))}>No me expliques más</BotonMando>
          </div>
        </div>
      </div>
    </div>
  );
}
