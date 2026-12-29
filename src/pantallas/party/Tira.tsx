// Las opciones de un ajuste del partido, para el configurador de minijuegos y el de Arena.
import { useEffect, useRef } from "react";
import { sonar } from "../../app/sonido";
import type { IcoId } from "../../ds/Ico";

export interface Ajuste { titulo: string; icono: IcoId; items: { id: string; nombre: string; fotos?: string[] }[]; puesto: string; poner: (x: string) => void }
/** Las opciones del ajuste abierto, con la elegida al centro. Se pasa con las flechas del mando, las de los lados o el dedo. */
export function Tira({ ajuste: a, mueve }: { ajuste: Ajuste; mueve: (d: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = ref.current, b = f?.querySelector<HTMLElement>("[aria-pressed=true]"); if (f && b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }, [a.puesto, a.titulo]);
  const lado = (d: number) => <button type="button" className="pp-lado" data-ir={d < 0 ? "izq" : "der"} aria-label={`${a.titulo}: ${d < 0 ? "anterior" : "siguiente"}`} onClick={() => mueve(d)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg></button>;
  return <section className={"pp-tira" + (a.items[0]?.fotos ? "" : " letras")} aria-label={a.titulo} data-tira="">{lado(-1)}
    <div key={a.titulo} ref={ref}>{a.items.map(x => <button key={x.id} type="button" tabIndex={-1} aria-pressed={x.id === a.puesto} aria-label={`${a.titulo}: ${x.nombre}`} onClick={() => { a.poner(x.id); sonar("clic"); }}>
      {x.fotos && (x.fotos.length > 1 ? <span className="pp-varias">{x.fotos.map(f => <img key={f} src={f} alt="" draggable={false} decoding="async" />)}</span> : <img src={x.fotos[0]} alt="" draggable={false} decoding="async" />)}<b>{x.nombre}</b></button>)}</div>{lado(1)}</section>;
}
