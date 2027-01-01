// Las piezas del álbum que se repiten en sus páginas: argollas, avance, separadores de sección, la portada de cada sección y lo que se
// mueve al pasar de una página a otra (hojas en bloque e imagen del universo que crece).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { Edicion } from "../content/cartasV2";
import { sonar } from "../app/sonido";
import { anotar, desde, estaCompleto, reciente, sellosVistos } from "./albumMotion";

export type IdSeccion = "personajes" | "artes" | "comodines";
/** «comodines» es el nombre guardado; en pantalla se llaman Tácticas. */
export const SECCIONES_ALBUM: readonly { id: IdSeccion; nombre: string; color: string }[] = [
  { id: "personajes", nombre: "Personajes", color: "#2f63ff" }, { id: "artes", nombre: "Artes", color: "#d08a1c" }, { id: "comodines", nombre: "Tácticas", color: "#8a4bf0" },
];
export const colorSeccion = (id: IdSeccion) => SECCIONES_ALBUM.find(s => s.id === id)!.color;

export const Argollas = () => <span className="ab-argollas" aria-hidden="true"><i /><i /><i /></span>;
/** Cuántas van. Con cartas recién ganadas lo dice («+2»); con todas, lleva su sello. */
export const Avance = ({ mias, total, nombre, nuevas = 0 }: { mias: number; total: number; nombre: string; nuevas?: number }) => <span className="ab-avance" data-completo={estaCompleto(mias, total) || undefined}>
  <b>{nuevas > 0 && <i className="ab-mas" aria-label={`${nuevas} nuevas`}>+{nuevas}</i>}{mias}<small> / {total}</small></b><progress value={mias} max={total || 1} aria-label={`Avance de ${nombre}`} />{estaCompleto(mias, total) && <SelloChico />}</span>;
export const SelloChico = () => <span className="ab-sello chico" role="img" aria-label="Completo"><i aria-hidden="true">✓</i></span>;

const SELLOS = "alv-album-sellos";
/** Cae una sola vez por página o saga completa: el sello golpea y una luz recorre el borde. No tapa los controles ni detiene nada. */
export function SelloCompleto({ clave, mias, total }: { clave: string; mias: number; total: number }) {
  const [cae, setCae] = useState(false), completo = estaCompleto(mias, total);
  useEffect(() => {
    if (!completo) return;
    let vistos: string[] = []; try { vistos = sellosVistos(localStorage.getItem(SELLOS)); } catch { /* sin almacenamiento */ }
    if (vistos.includes(clave)) return;
    const a = setTimeout(() => { try { localStorage.setItem(SELLOS, JSON.stringify([...vistos, clave])); } catch { /* vale por esta visita */ } sonar("sello"); setCae(true); }, 750), b = setTimeout(() => setCae(false), 750 + 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [clave, completo]);
  return cae ? <div className="ab-completo" role="status"><span className="ab-borde" aria-hidden="true"><i /></span><span className="ab-sello"><b>¡Completo!</b><small>{total} de {total}</small></span></div> : null;
}

/** Separadores de libro, fijos en la orilla de todo el álbum. La palanca derecha, arriba y abajo, salta de uno a otro. */
export function Separadores({ activa, alIr, palanca = true }: { activa: IdSeccion; alIr: (id: IdSeccion) => void; /** En la ficha la palanca corre el texto. */ palanca?: boolean }) {
  const en = SECCIONES_ALBUM.findIndex(s => s.id === activa), n = SECCIONES_ALBUM.length;
  return <nav className="ab-separadores" aria-label="Secciones del álbum">{SECCIONES_ALBUM.map((s, k) => <button key={s.id} type="button" data-sin-clic aria-pressed={k === en} style={{ "--sep": s.color } as CSSProperties}
    data-ir={palanca ? k === (en - 1 + n) % n ? "varr" : k === (en + 1) % n ? "vaba" : undefined : undefined}
    onClick={() => { if (k !== en) { sonar("separador"); anotar("salto", { d: k > en ? 1 : -1, hojas: 3, color: s.color }); } alIr(s.id); }}><b>{s.nombre}</b></button>)}</nav>;
}

/** Hojas que pasan en bloque al llegar de otra sección o de la saga de al lado. Van encima del contenido nuevo, que ya está puesto. */
export function Rafaga() {
  const [s] = useState(() => reciente("salto")), [ya, setYa] = useState(!s);
  useEffect(() => { if (ya) return; const r = setTimeout(() => setYa(true), 620); return () => clearTimeout(r); }, [ya]);
  if (ya || !s) return null;
  return <div className="ab-rafaga" data-d={s.d} style={{ "--sep": s.color } as CSSProperties} aria-hidden="true">{Array.from({ length: s.hojas }, (_, k) => <i key={k} style={{ "--k": k, zIndex: s.hojas - k } as CSSProperties} />)}</div>;
}

/** La imagen del universo que se tocó crece desde su ventana y se queda de fondo de la página. */
export function Crece() {
  const [u] = useState(() => reciente("universo")), [ya, setYa] = useState(!u), foto = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const e = foto.current; if (ya || !u || !e) return;
    const a = desde(e, u.rect, { dura: 480, cubrir: true }), b = e.animate([{ opacity: 1, offset: .62 }, { opacity: 0 }], { duration: 700, easing: "ease-out", fill: "forwards" }), r = setTimeout(() => setYa(true), 720);
    return () => { a?.cancel(); b.cancel(); clearTimeout(r); };
  }, [ya, u]);
  return ya || !u ? null : <div className="ab-crece" aria-hidden="true"><img ref={foto} src={u.src} alt="" draggable={false} /></div>;
}

/** La carta que se tocó crece desde su bolsa hasta la vitrina y da una vuelta. Devuelve si viene volando. */
export function useLlegada(caja: RefObject<HTMLElement>, giro: RefObject<HTMLElement>): boolean {
  const [v] = useState(() => reciente("carta"));
  useEffect(() => {
    if (!v || !caja.current) return;
    const a = desde(caja.current, v.rect, { dura: 550 }), b = giro.current?.animate?.([{ transform: "rotateY(-360deg)" }, { transform: "rotateY(0deg)" }], { duration: 550, easing: "cubic-bezier(.3, .6, .25, 1)" });
    return () => { a?.cancel(); b?.cancel(); };
  }, [v, caja, giro]);
  return !!v;
}

/** El brillo de la carta elegida según su edición. Común y poco común no brillan; las demás cartas de la página se quedan quietas. */
export const BrilloVivo = ({ nivel }: { nivel: Edicion }) => nivel === "comun" || nivel === "poco" ? null : <span className="ab-vivo" data-nivel={nivel} aria-hidden="true">
  <span className="barre"><i /></span>{(nivel === "legendaria" || nivel === "unica") && [8, 24, 47, 66, 83, 94].map((x, k) => <b key={x} style={{ left: x + "%", animationDelay: -k * .53 + "s" }} />)}</span>;
export const AuraViva = ({ nivel }: { nivel: Edicion }) => nivel === "legendaria" || nivel === "unica" ? <span className="ab-aura" data-nivel={nivel} aria-hidden="true"><i /></span> : null;

/** Portada interior de una sección: su color, su arte y su avance. */
export function PortadaSeccion({ id, mias, total, nuevas = 0, arte, children }: { id: IdSeccion; mias: number; total: number; nuevas?: number; arte: ReactNode; children?: ReactNode }) {
  const s = SECCIONES_ALBUM.find(x => x.id === id)!;
  return <div className="ab-interior" data-seccion={id} style={{ "--sep": s.color } as CSSProperties}>
    <h2>{s.nombre}</h2>
    <div className="ab-interior-arte" aria-hidden="true">{arte}</div>
    <div className="ab-global"><strong>{mias}<small> / {total}</small>{nuevas > 0 && <i className="ab-mas" aria-label={`${nuevas} nuevas`}>+{nuevas}</i>}</strong><progress value={mias} max={total || 1} aria-label={`Avance de ${s.nombre}`} />{estaCompleto(mias, total) && <SelloChico />}</div>
    {children}
  </div>;
}
