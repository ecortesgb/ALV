// Dos páginas (una en celular) con las bolsas que quepan. La usan las secciones de cada saga y las páginas especiales.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { sonar } from "../../app/sonido";
import { Argollas } from "../AlbumPiezas";
import { hojaDe, inclina, paginasDelGiro, primeraDe, type Papel } from "../albumMotion";
import { acomodo } from "../coleccionDatos";
import { PasaHoja } from "./hoja";

export interface MandoBolsas { hoja: number; ir: (hoja: number) => void }
/** En qué hoja se abre una sección al llegar pasando páginas: la primera si se avanza, la última si se regresa. */
export const abrirEn = (clave: string, d: 1 | -1) => { try { sessionStorage.setItem("alv-hoja-" + clave, d > 0 ? "-1" : "99999"); } catch { /* nada */ } };
export interface Bolsa { clave: string; /** Qué carta va aquí; se lee en el hueco. */ tipo: string; rareza: string; etiqueta: string; cara: ReactNode; /** Cuántas cartas hay detrás. */ pila?: number; marca?: string; nueva?: boolean; /** Descubierta: se inclina y brilla. La que falta se queda mate y quieta. */ mia: boolean; /** Recién ganada: cae en su lugar. */ llega?: boolean; /** Su ilustración, para tenerla lista antes de pasar la hoja. */ foto?: string; abrir: (e: HTMLElement) => void; /** Con el control o el teclado: al llegar a ella. */ alEnfocar?: () => void; /** La que se está viendo al lado. */ elegida?: boolean; /** Aún no existe: su lugar apartado. */ pronto?: boolean; /** De las que arman la serie de la página. */ serie?: boolean }

let ultimoRoce = 0;
/** Un roce suave al pasar el cursor o el foco (del teclado o del control) sobre una carta; nunca en ráfaga ni con el dedo. */
const roza = (e: { type: string; currentTarget: HTMLElement; pointerType?: string }) => {
  if (e.type === "focus" ? !e.currentTarget.matches(":focus-visible") : e.pointerType !== "mouse") return;
  const t = performance.now(); if (t - ultimoRoce > 70) { ultimoRoce = t; sonar("roce"); }
};
/** La página de al lado, al acabarse las hojas. */
export interface Vecina { nombre: string; ir: () => void }
/** Dos páginas (una en celular) con las bolsas que quepan; se pasa de hoja con el dedo, los botones o las flechas. */
export function Bolsas({ lista, vacio, clave, portada, cierre, antes, despues, encima, mando }: { /** Va sobre el libro: el sello o el festejo. */ encima?: ReactNode; lista: readonly Bolsa[]; vacio: string; /** Recuerda en qué hoja se quedó. */ clave: string;
  /** Lo que abre la primera página, al lado de sus primeras cartas. */ portada?: ReactNode; /** La última página, después de las cartas. */ cierre?: ReactNode; antes?: Vecina; despues?: Vecina; /** Para ir a una hoja desde fuera. */ mando?: MutableRefObject<MandoBolsas | null> }) {
  const caja = useRef<HTMLDivElement>(null), toque = useRef<number | null>(null), deslizo = useRef(false), previas = portada ? 1 : 0;
  const [m, setM] = useState({ columnas: 1, filas: 1, carta: 0, dos: false }), [primera, setPrimera] = useState(() => { const l = lista.findIndex(b => b.llega); return l >= 0 ? l : Number(sessionStorage.getItem("alv-hoja-" + clave) ?? -1); });
  /** La hoja que va girando: de cuál a cuál. Cada vuelta empieza de nuevo, aunque la anterior no haya acabado. */
  const [giro, setGiro] = useState<{ de: number; a: number } | null>(null), [entra, setEntra] = useState(true);
  useLayoutEffect(() => {
    const c = caja.current; if (!c) return;
    const medir = () => { const dos = c.clientWidth >= 760, ancho = dos ? (c.clientWidth - 64) / 2 : c.clientWidth; setM({ ...acomodo(ancho - 32, c.clientHeight - 30, dos ? 148 : 92, 12), dos }); };
    medir(); const ro = new ResizeObserver(medir); ro.observe(c); return () => ro.disconnect();
  }, []);
  useEffect(() => { if (!lista.some(b => b.llega)) return; const r = setTimeout(() => sonar("guardar"), 420); return () => clearTimeout(r); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const r = setTimeout(() => setEntra(false), 700); return () => clearTimeout(r); }, []);
  useEffect(() => { if (!giro) return; const r = setTimeout(() => setGiro(null), 450); return () => clearTimeout(r); }, [giro]);
  // Con portada, las primeras cartas van en su misma página: una columna a su lado o, en celular, dos filas abajo.
  const conPortada = portada ? m.dos ? m.filas : m.columnas * Math.min(2, m.filas) : 0, resto = Math.max(0, lista.length - conPortada);
  const porPagina = m.columnas * m.filas, deCartas = Math.ceil(resto / porPagina) + previas, paginas = deCartas + (cierre ? 1 : 0), hojas = Math.max(1, Math.ceil(paginas / (m.dos ? 2 : 1))), hoja = Math.min(hojaDe(primera < 0 ? -1 : Math.max(-1, primera - conPortada), porPagina, previas, m.dos), hojas - 1);
  const enfocar = useRef<"primera" | "ultima" | null>(null);
  const pasar = (d: number) => {
    const h = hoja + d; if (h < 0) return antes?.ir(); if (h >= hojas) return despues?.ir();
    const q = primeraDe(h, porPagina, previas, m.dos), p = q < 0 ? -1 : q + conPortada;
    sonar(d > 0 ? "hoja" : "hojaAtras"); setEntra(false); setGiro(movimientoReducido() ? null : { de: hoja, a: h }); setPrimera(p); try { sessionStorage.setItem("alv-hoja-" + clave, String(p)); } catch { /* nada */ }
    if (caja.current?.contains(document.activeElement)) enfocar.current = d > 0 ? "primera" : "ultima";
  };
  useEffect(() => { const l = caja.current?.querySelectorAll<HTMLElement>(".ab-hoja:not([inert]) .ab-bolsa > button"), e = enfocar.current; enfocar.current = null; if (e && l?.length) l[e === "primera" ? 0 : l.length - 1]!.focus({ preventScroll: true }); }, [hoja]);
  // Con la hoja quieta se bajan las ilustraciones de la siguiente: al pasarla ya están.
  useEffect(() => { const r = setTimeout(() => { const i = conPortada + Math.max(0, primeraDe(hoja + 1, porPagina, previas, m.dos)); for (const b of lista.slice(i, i + porPagina * (m.dos ? 2 : 1))) if (b.foto) new Image().src = b.foto; }, 500); return () => clearTimeout(r); }, [hoja, porPagina, m.dos]); // eslint-disable-line react-hooks/exhaustive-deps
  if (mando) mando.current = { hoja, ir: h => { if (h !== hoja) pasar(h - hoja); } };
  const conElegida = lista.slice(hoja ? conPortada : 0).some(b => b.elegida);
  const bolsa = (b: Bolsa | undefined, k: number, i: number) => <li key={b?.clave ?? "v" + k} className={"ab-bolsa" + (b ? "" : " vacia")} data-llega={b?.llega || undefined} data-pronto={b?.pronto || undefined} data-serie={b?.serie || undefined} style={{ "--k": Math.min(8, k) } as CSSProperties} {...(b?.mia ? inclina : undefined)}>
    {b?.pronto ? <span className="ab-pronto"><small>{b.tipo}</small><b>{b.etiqueta}</b><em>Próximamente</em></span> : b && <button type="button" data-sin-clic aria-pressed={b.elegida} data-primero={(conElegida ? b.elegida : !i) ? "" : undefined} data-mia={b.mia || undefined} onPointerEnter={roza} onFocus={e => { roza(e); if (e.currentTarget.matches(":focus-visible")) b.alEnfocar?.(); }} data-rareza={b.rareza} data-pila={b.pila && b.pila > 1 ? Math.min(3, b.pila) : undefined} aria-label={b.etiqueta} onClick={e => { if (!deslizo.current) b.abrir(e.currentTarget); deslizo.current = false; }}>
      <span className="ab-cara">{b.cara}{b.mia && <i className="ab-brillo" aria-hidden="true" />}</span>
      {!b.mia && <span className="ab-tipo" aria-hidden="true">{b.tipo}</span>}{b.marca && <span className="ab-marca" aria-hidden="true">{b.marca}</span>}
      {b.nueva && <span className="t-cuantas nueva" aria-hidden="true">¡Nueva!</span>}
    </button>}
  </li>;
  const pagina = ({ n, papel, vieja }: { n: number; papel: Papel; vieja: boolean }) => {
    const lado = m.dos ? n % 2 ? "der" : "izq" : "sola", comun = { "data-papel": papel, ...(vieja ? { inert: "", "aria-hidden": true } : {}) }, ini = conPortada + (n - previas) * porPagina, medidas = { "--cw": `${m.carta}px`, "--cc": m.columnas, "--cf": m.filas } as CSSProperties;
    if (portada && !n) return <div key={n} className={"ab-hoja ab-bolsas con-portada " + lado} {...comun}>{portada}<ul className="ab-junto" style={medidas}>{Array.from({ length: conPortada }, (_, k) => bolsa(lista[k], k, k))}</ul></div>;
    if (cierre && n === deCartas) return <div key={n} className={"ab-hoja ab-bolsas con-cierre " + lado} {...comun}>{cierre}</div>;
    return <ul key={n} className={"ab-hoja ab-bolsas " + lado} {...comun} style={medidas}>
      {Array.from({ length: porPagina }, (_, k) => bolsa(lista[ini + k], k + (m.dos && n % 2 ? m.columnas : 0), ini + k - Math.max(conPortada, primera)))}</ul>;
  };
  const vistas = giro && giro.a === hoja ? paginasDelGiro(giro.de, giro.a, m.dos) : (m.dos ? [hoja * 2, hoja * 2 + 1] : [hoja]).map(n => ({ n, papel: "quieta" as const, vieja: false }));
  const alFin = hoja === hojas - 1, alInicio = hoja === 0;
  return <>
    <div className="ab-mesa"><div ref={caja} className="ab-libro abierto ab-paginas" data-hojas onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; }} onPointerCancel={() => { toque.current = null; }}
      onPointerUp={e => { const d = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(d) > 45) { deslizo.current = true; pasar(d < 0 ? 1 : -1); } }}>
      {!lista.length ? <div className="co-nada" role="status"><p>{vacio}</p></div> : m.carta > 0 && <div className={"ab-pliego" + (m.dos ? "" : " una")} data-entra={entra || undefined}>{vistas.map(pagina)}{m.dos && <Argollas />}</div>}
      {encima}
    </div><PasaHoja /></div>
    <nav className="co-hojas" aria-label="Hojas" style={{ visibility: hojas > 1 || antes || despues ? undefined : "hidden" }}>
      <button type="button" className="sm-b" data-sin-clic data-orilla={alInicio ? undefined : "izq"} disabled={alInicio && !antes} onClick={() => pasar(-1)}>{alInicio && antes ? `‹ ${antes.nombre}` : "Anterior"}</button>
      <span aria-live="polite">{hoja + 1} / {hojas}</span>
      <button type="button" className="sm-b" data-sin-clic data-orilla={alFin ? undefined : "der"} disabled={alFin && !despues} onClick={() => pasar(1)}>{alFin && despues ? `${despues.nombre} ›` : "Siguiente"}</button>
    </nav>
  </>;
}
