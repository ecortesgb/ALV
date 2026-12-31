// Piezas del estilo de videojuego (aprobado por Elías, 23 dic 2026): fichas redondas (A B X Y o ✕ ○ □ △), botones inclinados, «Atrás» y las
// pestañas del menú con L2/R2. El data-b de cada botón es lo que aprieta el control o el teclado (app/mando.ts).
import { Children, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { href, ir, type Ruta } from "../../app/rutas";
import { alCambiarEstilo, estiloBotones, nombreGatillo, type Gatillos } from "../../app/estiloBotones";
import type { SeccionForo } from "../../foro/dibujos";
import "./mando.css";

export type Simbolo = "x" | "o" | "c" | "t" | "sel" | "start";
/** Ficha redonda con el símbolo del botón (adorno: el texto del botón dice qué hace). */
export const Ficha = ({ b }: { b: Simbolo }) => <span className={`mn-f ${b}`} aria-hidden="true" />;
/** LB, RB, LT y RT, o L1, R1, L2 y R2, según el estilo. */
export const Gatillo = ({ b }: { b: Gatillos }) => { useSyncExternalStore(alCambiarEstilo, estiloBotones, estiloBotones); return <span className={"mn-g " + b}>{nombreGatillo(b)}</span>; };

/** Con qué se mueve una fila de opciones: la cruceta o la palanca derecha, y hacia dónde (adorno). */
export const PistaEje = ({ con, eje }: { con: "cruz" | "palanca"; eje: "v" | "h" }) => <span className={`mn-eje ${eje}`} aria-hidden="true"><i className={con} /></span>;

export function BotonMando({ b, children, className = "", grande, ...resto }: { b: Simbolo; children: ReactNode; grande?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" data-b={b} className={`mn-b${grande ? " ya" : ""} ${className}`.trim()} {...resto}><Ficha b={b} />{Children.toArray(children).every(c => typeof c !== "object") ? <b>{children}</b> : children}</button>;
}

/** Qué se abre con L1 o R1, con la tecla de las pestañas del menú. Sin `onClick` solo avisa: se abre en el celular. */
export function PistaMando({ b, onClick, children }: { b: "l1" | "r1"; onClick?: () => void; children: ReactNode }) {
  const dentro = <><kbd className="mn-lr"><Gatillo b={b} /></kbd><b>{children}</b></>;
  return onClick ? <button type="button" className="mn-pista" data-b={b} data-firme="" onClick={onClick}>{dentro}</button> : <span className="mn-pista">{dentro}</span>;
}

/** «Atrás» de todas las cabeceras: ○, Esc o el dedo. */
export const BotonAtras = ({ onClick, children = "Atrás", className = "", ...resto }: { children?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button type="button" data-b="o" className={`mn-b mn-atras ${className}`.trim()} onClick={onClick} {...resto}><Ficha b="o" /><b>{children}</b></button>;

export const PESTANAS: { id: SeccionForo; ruta: Ruta; texto: string }[] = [
  { id: "jugar", ruta: "inicio", texto: "Jugar" }, { id: "personaje", ruta: "personalizar", texto: "Personaje" }, { id: "tienda", ruta: "tienda", texto: "Tienda" },
  { id: "coleccion", ruta: "coleccion", texto: "Colección" },
  { id: "ranking", ruta: "ranking", texto: "Ranking" }, { id: "logros", ruta: "logros", texto: "Logros" },
];

/** Pasar de una sección a otra no se acumula: «Atrás» regresa de una vez a donde estabas antes de entrar al menú. */
export const irPestana = (r: Ruta, activa?: SeccionForo) => { if (activa && activa !== "jugar") location.replace(href(r)); else ir(r); };

/** Pestañas del menú. `alAsomar`: el cursor o el foco está sobre una (el inicio cambia la pared del foro). */
export function PestanasMenu({ activa, alAsomar, className = "" }: { activa?: SeccionForo; className?: string;
  alAsomar?: (s: SeccionForo | null, caja?: DOMRect) => void }) {
  const nav = useRef<HTMLElement>(null), marca = useRef<HTMLSpanElement>(null);
  const n = PESTANAS.findIndex(p => p.id === activa);
  const cambia = (r: Ruta) => irPestana(r, activa);
  const paso = (d: number) => cambia(PESTANAS[((n < 0 ? 0 : n) + d + PESTANAS.length) % PESTANAS.length]!.ruta);
  const medir = () => {
    const b = nav.current?.querySelector<HTMLElement>("[aria-current]"), m = marca.current; if (!m) return;
    if (b && !b.offsetWidth) return; // cabecera escondida: se mide al volver a verse
    m.style.width = b ? `${b.offsetWidth}px` : "0"; if (b) m.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  useLayoutEffect(medir); // en cada pintado: el inicio vuelve a pintarse al salir de estar escondido
  useEffect(() => {
    void document.fonts?.ready.then(medir);
    if (!nav.current || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir); ro.observe(nav.current); nav.current.querySelectorAll("button").forEach(b => ro.observe(b)); return () => ro.disconnect();
  }, []);
  const asoma = (id: SeccionForo, e: Element) => alAsomar?.(id === activa ? null : id, e.getBoundingClientRect());
  return (
    <div className={`mn-menu ${className}`.trim()}>
      <button type="button" className="mn-lr" data-b="l2" onClick={() => paso(-1)} aria-label="Pestaña anterior del menú"><Gatillo b="l2" /></button>
      <nav ref={nav} data-tira="" className="mn-tabs" aria-label="Secciones" onPointerLeave={() => alAsomar?.(null)}>
        <span ref={marca} className="mn-marca" aria-hidden="true" />
        {PESTANAS.map((p, i) => (
          <button key={p.id} type="button" style={{ "--i": i } as CSSProperties} aria-current={p.id === activa ? "page" : undefined} onClick={() => cambia(p.ruta)}
            onPointerEnter={e => { if (e.pointerType === "mouse") asoma(p.id, e.currentTarget); }}
            onFocus={e => { if (e.currentTarget.matches(":focus-visible")) asoma(p.id, e.currentTarget); }} onBlur={() => alAsomar?.(null)}>{p.texto}</button>
        ))}
      </nav>
      <button type="button" className="mn-lr" data-b="r2" onClick={() => paso(1)} aria-label="Pestaña siguiente del menú"><Gatillo b="r2" /></button>
    </div>
  );
}
