// La página que abre una saga, ya adentro del álbum: a la izquierda su gente y su avance; a la derecha sus secciones, cada una con su
// lugar y su contador. También lo que comparte con las demás páginas: las lengüetas de sección y el pase con el dedo.
import { useEffect, useRef, type CSSProperties, type PointerEvent, type MouseEvent } from "react";
import { reintentarFoto } from "../../app/portadas";
import { nombreSaga } from "../../personajes/integracion";
import { fondoDe, logoSaga, urlArte } from "../../personajes/niveles/paraAlbum";
import { Marca } from "../../personajes/Sello";
import { estaCompleto } from "../albumMotion";
import { Argollas, SelloChico, SelloCompleto } from "../AlbumPiezas";
import { Gatillo } from "../azotea/Mando";
import { SeccionMenu } from "../SeccionMenu";
import { ambienteDe } from "./ambientes";
import type { Vecina } from "./Bolsas";
import { PasaHoja } from "./hoja";

/** Cuántas cartas hay, de todos los tipos. */
export interface Cuenta { mias: number; total: number; nuevas: number }
export const Global = ({ mias, total, nuevas, nombre }: Cuenta & { nombre: string }) => <div className="ab-global"><strong>{mias}<small> / {total}</small>{nuevas > 0 && <i className="ab-mas" aria-label={`${nuevas} nuevas`}>+{nuevas}</i>}</strong><progress value={mias} max={total || 1} aria-label={`Avance de ${nombre}`} />{estaCompleto(mias, total) && <SelloChico />}</div>;

/** Pasar la hoja con el dedo en las páginas sin bolsas; el toque que arrastró no cuenta como clic. */
export function useDedo(pasar: (d: 1 | -1) => void) {
  const x = useRef<number | null>(null), fue = useRef(false);
  return { onPointerDown: (e: PointerEvent) => { x.current = e.clientX; fue.current = false; }, onPointerCancel: () => { x.current = null; },
    onPointerUp: (e: PointerEvent) => { const d = x.current === null ? 0 : e.clientX - x.current; x.current = null; if (Math.abs(d) > 45) { fue.current = true; pasar(d < 0 ? 1 : -1); } },
    onClickCapture: (e: MouseEvent) => { if (fue.current) { fue.current = false; e.stopPropagation(); e.preventDefault(); } } };
}
/** Las páginas de al lado, abajo del libro. */
export const Pie = ({ antes, despues, oculto }: { antes?: Vecina; despues?: Vecina; oculto?: boolean }) => <nav className="co-hojas" aria-label="Hojas" style={oculto ? { visibility: "hidden" } : undefined}>
  {antes && <button type="button" className="sm-b" data-sin-clic onClick={antes.ir}>‹ {antes.nombre}</button>}{despues && <button type="button" className="sm-b" data-sin-clic onClick={despues.ir}>{despues.nombre} ›</button>}</nav>;

export interface Lengueta { id: string; nombre: string; color: string }
/** Las secciones de una saga, arriba; LB y RB pasan de una a otra. */
export function Lenguetas({ lista, en, alIr }: { lista: readonly Lengueta[]; en: number; alIr: (k: number) => void }) {
  const tira = useRef<HTMLDivElement>(null), n = lista.length, paso = (d: number) => alIr((en + d + n) % n);
  useEffect(() => { const c = tira.current, e = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (c && e) c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: "smooth" }); }, [en]);
  return <nav className="ab-lenguetas" aria-label="Secciones">
    <button type="button" className="mn-lr" data-b="l1" onClick={() => paso(-1)} aria-label="Sección anterior"><Gatillo b="l1" /></button>
    <div ref={tira}>{lista.map((l, k) => <button key={l.id} type="button" aria-pressed={k === en} aria-label={l.nombre} style={{ "--sg": l.color } as CSSProperties} onClick={() => alIr(k)}>{l.id ? <Marca id={l.id} nombre={l.nombre} /> : l.nombre}</button>)}</div>
    <button type="button" className="mn-lr" data-b="r1" onClick={() => paso(1)} aria-label="Sección siguiente"><Gatillo b="r1" /></button>
  </nav>;
}

export interface Tramo extends Cuenta { clave: string; /** Id de su logo. */ marca: string; nombre: string; fondo: string; color: string; foto: string | null; abrir: () => void }
/** En qué sección se estuvo la última vez: ahí empieza el control al volver. */
const quedo = new Map<string, string>();
export function PortadaSaga({ saga, cuenta, tramos, antes, despues, alAtras }: { saga: string; cuenta: Cuenta; tramos: readonly Tramo[]; antes: Vecina; despues?: Vecina; alAtras: () => void }) {
  const a = ambienteDe(saga), nombre = nombreSaga(saga), dedo = useDedo(d => (d > 0 ? despues : antes)?.ir()), ultimo = tramos.some(t => t.clave === quedo.get(saga)) ? quedo.get(saga) : tramos[0]?.clave;
  return <SeccionMenu limpia clase="t-coleccionador ab ab-dentro" activa="coleccion" titulo={nombre} alAtras={alAtras}>
    <div className="ab-mesa" style={{ "--sg": a.color, "--sg2": a.color2, "--papel": a.papel } as CSSProperties}><div className="ab-libro ab-portada ab-seccion abierto" {...dedo}>
      <section className="ab-hoja izq ab-presenta" aria-label={nombre} style={{ "--lugar": `url("${fondoDe(a.fondo)}")` } as CSSProperties}>
        <img className="ab-presenta-logo" src={urlArte(logoSaga(saga))} alt={nombre} draggable={false} />
        <div className="ab-presenta-gente" aria-hidden="true">{tramos.flatMap(t => t.foto ?? []).slice(0, 5).map(f => <img key={f} src={f} alt="" decoding="async" draggable={false} onError={reintentarFoto} />)}</div>
        <Global {...cuenta} nombre={nombre} />
      </section>
      <Argollas />
      <section className="ab-hoja der" aria-label="Secciones"><div className="ab-tramos">
        {tramos.map((t, k) => <button key={t.clave} type="button" data-sin-clic className="ab-tramo" data-primero={t.clave === ultimo ? "" : undefined} onClick={() => { quedo.set(saga, t.clave); t.abrir(); }}
          style={{ "--sg": t.color, "--k": k, "--lugar": `url("${fondoDe(t.fondo, true)}")` } as CSSProperties} aria-label={`${t.nombre}, ${t.mias} de ${t.total}${t.nuevas ? `, ${t.nuevas} nuevas` : ""}`}>
          <i className="lugar" aria-hidden="true" />{t.foto && <img className="quien" src={t.foto} alt="" draggable={false} onError={reintentarFoto} />}
          <span className="logo"><Marca id={t.marca} nombre={t.nombre} /></span><span className="van"><b>{t.mias}</b>/{t.total}</span>
          <progress value={t.mias} max={t.total || 1} aria-hidden="true" />{t.nuevas > 0 ? <i className="ab-mas" aria-hidden="true">+{t.nuevas}</i> : estaCompleto(t.mias, t.total) && <SelloChico />}
        </button>)}</div></section>
      <SelloCompleto clave={"s." + saga} mias={cuenta.mias} total={cuenta.total} />
    </div><PasaHoja /></div>
    <Pie antes={antes} despues={despues} />
  </SeccionMenu>;
}
