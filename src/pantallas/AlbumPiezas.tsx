// Las piezas del álbum que se repiten en sus páginas: argollas, avance, sello de completado, el vuelo de una carta a
// su ficha y el brillo de la elegida.
import { useEffect, useState, type RefObject } from "react";
import type { Edicion } from "../content/cartasV2";
import { sonar } from "../app/sonido";
import { desde, estaCompleto, reciente, sellosVistos } from "./albumMotion";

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
