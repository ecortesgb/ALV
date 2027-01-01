// Armazón de las secciones del menú (ranking, logros, tienda, perfil y configuración; tanda 4, 23 dic 2026): cabecera de
// mando, título, sus propias pestañas y un cuerpo que ocupa lo que queda de la ventana. El fondo es la pared de piezas
// compartida (foro/ForoMenu.tsx). La página no se desliza: lo largo se desliza dentro de su panel.
import { useEffect, useRef, type ReactNode } from "react";
import { atras as regresar } from "../app/rutas";
import type { SeccionForo } from "../foro/dibujos";
import { Marco } from "./comun";
import { useRecursos } from "./Recursos";
import { useHayMas } from "./useHayMas";
import { RecursosAzotea } from "./azotea/Cabecera";
import { BotonAtras, Ficha, Gatillo, PestanasMenu, PistaEje, type Simbolo } from "./azotea/Mando";
import "./azotea/azotea.css";
import "./perfil/perfil.css";
import "./seccion.css";

export function SeccionMenu({ clase, activa, titulo, alAtras = regresar, enTienda, limpia, subs, extra, fijo, detras, children }: {
  clase: string; /** Pestaña del menú encendida (perfil y configuración no tienen). */ activa?: SeccionForo; titulo: string; alAtras?: () => void; enTienda?: boolean;
  /** Sin pestañas del menú, monedas, puntos ni ajustes: sección aparte, como el selector (colección; Elías, 31 dic). */ limpia?: boolean;
  /** Pestañas propias. */ subs?: ReactNode; /** A la derecha del título (avance, por ejemplo). */ extra?: ReactNode; /** Fuera de la caja: ventanas encima. */ fijo?: ReactNode;
  /** Entre la pared y los paneles: la figura del perfil. */ detras?: ReactNode; children: ReactNode;
}) {
  const r = useRecursos(), cabeza = <div className="sm-cab"><h1 className="sm-titulo">{titulo}</h1>{subs}{extra}</div>;
  return (
    <Marco clase={`az sm ${clase}`} fondo={<></>} fijo={fijo}>
      {detras}
      <div className="sm-caja" data-mando>
        <header className={"sm-top" + (limpia ? " sm-limpia" : "")}>
          <BotonAtras onClick={alAtras} />
          {limpia ? cabeza : <>
            <PestanasMenu className="en-cab" activa={activa} />
            <span className="sm-tit-top" aria-hidden="true">{titulo}</span>
            <RecursosAzotea monedas={r.monedas} puntos={r.puntos} enTienda={enTienda} /></>}
        </header>
        {!limpia && cabeza}
        {children}
      </div>
    </Marco>
  );
}

export interface OpcionSub<T extends string> { id: T; texto: string; /** Para lector de pantalla, si el texto va corto. */ largo?: string; punto?: boolean }

/** Pestañas de una sección: placas inclinadas, la elegida en claro. Si no caben, se deslizan. */
export function SubPestanas<T extends string>({ opciones, valor, alElegir, etiqueta, chico, desactivado, flechas, hombros, boton }: {
  opciones: readonly OpcionSub<T>[]; valor: T | null; alElegir: (v: T) => void; etiqueta: string; chico?: boolean; desactivado?: boolean;
  /** Con qué flechas (o palanca derecha, `v…`) se pasa a la anterior y a la siguiente, sin mover el foco. */ flechas?: readonly ["arr" | "izq" | "vizq", "aba" | "der" | "vder"]; /** Botón que pasa a la siguiente. */ boton?: Simbolo; /** L1 y R1 pasan a la de al lado. */ hombros?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = caja.current, b = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (!c || !b) return;
    c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [valor]);
  useHayMas(caja, opciones);
  const n = opciones.length, i = opciones.findIndex(o => o.id === valor), otra = (k: number, d: number) => n > 1 && i >= 0 && k === (i + d + n) % n;
  const tira = (
    <div ref={caja} data-tira={flechas || boton || hombros ? "" : undefined} className={"sm-subs" + (chico ? " chico" : "")} role="group" aria-label={etiqueta}>
      {opciones.map((o, k) => (
        <button key={o.id} type="button" data-b={boton && otra(k, 1) ? boton : undefined} data-ir={flechas && [otra(k, -1) && flechas[0], otra(k, 1) && flechas[1]].filter(Boolean).join(" ") || undefined} aria-pressed={o.id === valor} aria-label={o.largo} disabled={desactivado} onClick={() => alElegir(o.id)}>
          {boton && otra(k, 1) && <Ficha b={boton} />}<span>{o.texto}</span>{o.punto && <i className="sm-punto" aria-label="nuevo" />}
        </button>
      ))}
    </div>
  );
  if (flechas && n > 1) return <div className="sm-con-eje"><PistaEje con={flechas[0].startsWith("v") ? "palanca" : "cruz"} eje={flechas[0] === "arr" ? "v" : "h"} />{tira}</div>;
  if (!hombros || n < 2) return tira;
  const paso = (d: number) => alElegir(opciones[(Math.max(i, 0) + d + n) % n]!.id);
  return <div className="sm-hombros">
    <button type="button" className="mn-lr" data-b="l1" tabIndex={-1} onClick={() => paso(-1)} aria-label="Sección anterior"><Gatillo b="l1" /></button>
    {tira}
    <button type="button" className="mn-lr" data-b="r1" tabIndex={-1} onClick={() => paso(1)} aria-label="Sección siguiente"><Gatillo b="r1" /></button>
  </div>;
}
