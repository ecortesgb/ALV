// Don ALVur explica cada sección la primera vez que se abre; en las siguientes visitas saluda con una línea (una vez por sesión).
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNarrador } from "../app/narrador";
import { conBotones } from "../app/estiloBotones";
import { useForma } from "../app/forma";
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

const OCUPAN = "button, a[href], input, select, textarea, label, img, li, tr, article, h1, h2, h3, p, small, b, strong, span, [role=button], [role=row], [role=listitem]";
/** El primer hueco libre (de abajo hacia arriba) donde la visita no tapa nada. */
function hueco(yo: HTMLElement): { x: number; y: number } | null {
  const w = yo.offsetWidth, h = yo.offsetHeight, m = 6;
  const cajas = [...document.body.querySelectorAll<HTMLElement>(OCUPAN)].filter(e => !e.closest(".gd-raiz, [hidden], [inert]") && getComputedStyle(e).visibility !== "hidden")
    .map(e => e.getBoundingClientRect()).filter(r => r.width > 1 && r.height > 1 && (r.width < innerWidth * .9 || r.height < innerHeight * .5));
  for (let y = innerHeight - h - m; y >= m; y -= 16) for (let i = 0; i <= 12; i++) {
    // Orillas primero: derecha, izquierda y hacia el centro.
    const paso = Math.ceil(i / 2) / 12, x = m + (innerWidth - w - 2 * m) * (i % 2 ? paso : 1 - paso);
    if (!cajas.some(r => x < r.right + m && x + w > r.left - m && y < r.bottom + m && y + h > r.top - m)) return { x, y };
  }
  return null;
}
/** La visita corta busca su lugar libre, primero grande y luego chica; si la pantalla está llena, no sale. No recibe toques. */
function Visita({ texto }: { texto: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const poner = () => {
      const e = caja.current; if (!e) return;
      for (const talla of innerWidth >= 900 ? ["", "chica", "mini"] : ["chica", "mini"]) {
        e.dataset.talla = talla;
        const p = hueco(e);
        if (p) { e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; e.style.visibility = "visible"; return; }
      }
      e.style.visibility = "hidden";
    };
    poner();
    const cada = setInterval(poner, 500); addEventListener("resize", poner);
    return () => { clearInterval(cada); removeEventListener("resize", poner); };
  }, [texto]);
  return <div ref={caja} className="gd-visita" role="status"><DonFigura className="gd-cara" cual="saludar" n={1} /><p><b>Don ALVur</b>{texto}</p></div>;
}

export function GuiaDon({ tema, dentro }: { tema: TemaGuia; /** Dentro de una caja (el mando girado), no de toda la ventana. */ dentro?: boolean }) {
  const vistas = useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, leer, () => tema), tono = useNarrador(), forma = useForma();
  const g = GUIA_DON[tema], nueva = !vistas.split(",").includes(tema), [paso, setPaso] = useState(0), [visita, setVisita] = useState("");
  useEffect(() => { setPaso(0); }, [tema]);
  useEffect(() => {
    setVisita("");
    if (nueva || tono === "apagado" || !g.visita || saludadas.has(tema)) return;
    const a = setTimeout(() => { saludadas.add(tema); setVisita(g.visita![Math.floor(Math.random() * g.visita!.length)]!); }, 900), b = setTimeout(() => setVisita(""), 6400);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [tema]); // eslint-disable-line react-hooks/exhaustive-deps
  // En «¿Cómo quieren jugar?» todavía no hay menú que explicar y la caja tapaba las tres tarjetas.
  if (tono === "apagado" || tema === "inicio" && !forma) return null;
  // Encima de todo: fuera del mando va en la raíz del documento, para que ninguna barra de la pantalla la tape.
  const encima = (n: ReactNode) => (dentro ? <>{n}</> : createPortal(<div className="alv D az gd-raiz">{n}</div>, document.body));
  if (!nueva) return visita ? encima(<Visita texto={visita} />) : null;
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
