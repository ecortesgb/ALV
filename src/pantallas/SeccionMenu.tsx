// Armazón de las secciones del menú (ranking, logros, tienda, perfil y configuración; tanda 4, 23 dic 2026): cabecera de
// mando, título, sus propias pestañas y un cuerpo que ocupa lo que queda de la ventana. El fondo es la pared de piezas
// compartida (foro/ForoMenu.tsx). La página no se desliza: lo largo se desliza dentro de su panel.
import { useEffect, useRef, type ReactNode } from "react";
import { atras as regresar } from "../app/rutas";
import type { SeccionForo } from "../foro/dibujos";
import { Marco } from "./comun";
import { useRecursos } from "./Recursos";
import { RecursosAzotea } from "./azotea/Cabecera";
import { BotonAtras, PestanasMenu } from "./azotea/Mando";
import "./azotea/azotea.css";
import "./perfil/perfil.css";
import "./seccion.css";

export function SeccionMenu({ clase, activa, titulo, alAtras = regresar, enTienda, subs, extra, fijo, detras, children }: {
  clase: string; /** Pestaña del menú encendida (perfil y configuración no tienen). */ activa?: SeccionForo; titulo: string; alAtras?: () => void; enTienda?: boolean;
  /** Pestañas propias. */ subs?: ReactNode; /** A la derecha del título (avance, por ejemplo). */ extra?: ReactNode; /** Fuera de la caja: ventanas encima. */ fijo?: ReactNode;
  /** Entre la pared y los paneles: la figura del perfil. */ detras?: ReactNode; children: ReactNode;
}) {
  const r = useRecursos();
  return (
    <Marco clase={`az sm ${clase}`} fondo={<></>} fijo={fijo}>
      {detras}
      <div className="sm-caja" data-mando>
        <header className="sm-top">
          <BotonAtras onClick={alAtras} />
          <PestanasMenu className="en-cab" activa={activa} />
          <span className="sm-tit-top" aria-hidden="true">{titulo}</span>
          <RecursosAzotea monedas={r.monedas} puntos={r.puntos} enTienda={enTienda} />
        </header>
        <div className="sm-cab">
          <h1 className="sm-titulo">{titulo}</h1>
          {subs}
          {extra}
        </div>
        {children}
      </div>
    </Marco>
  );
}

export interface OpcionSub<T extends string> { id: T; texto: string; /** Para lector de pantalla, si el texto va corto. */ largo?: string; punto?: boolean }

/** Pestañas de una sección: placas inclinadas, la elegida en claro. Si no caben, se deslizan. */
export function SubPestanas<T extends string>({ opciones, valor, alElegir, etiqueta, chico, desactivado }: {
  opciones: readonly OpcionSub<T>[]; valor: T | null; alElegir: (v: T) => void; etiqueta: string; chico?: boolean; desactivado?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = caja.current, b = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (!c || !b) return;
    c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [valor]);
  return (
    <div ref={caja} className={"sm-subs" + (chico ? " chico" : "")} role="group" aria-label={etiqueta}>
      {opciones.map(o => (
        <button key={o.id} type="button" aria-pressed={o.id === valor} aria-label={o.largo} disabled={desactivado} onClick={() => alElegir(o.id)}>
          <span>{o.texto}</span>{o.punto && <i className="sm-punto" aria-label="nuevo" />}
        </button>
      ))}
    </div>
  );
}
