// Sello de estilo y rango de un personaje principal: chico sobre su carta y completo en su ficha.
import { ESTILOS, RANGOS, selloDe } from "./estilos";
import { PODER } from "./minijuegos/arena-poderes";
import { FORMA } from "./minijuegos/arena-formas";
import { PROTA, protaDe } from "./minijuegos/arena-protagonistas";
import type { CSSProperties } from "react";
import "./sello.css";

const colorDe = (c: string) => ({ "--rango": c }) as CSSProperties;
const Dibujo = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export function SelloCarta({ id }: { id: string }) {
  const s = selloDe(id); if (!s) return null;
  const e = ESTILOS[s.estilo], r = RANGOS[s.rango];
  return <span className="sello-carta" style={colorDe(r.color)} role="img" aria-label={`${e.nombre}, rango ${r.nombre}`}><Dibujo d={e.icono} /><b aria-hidden="true">{r.letra}</b></span>;
}

export function FichaPelea({ id }: { id: string }) {
  const s = selloDe(id);
  if (!s) return <p className="sello-ficha sello-coleccion"><b>Colección</b> <span>Se elige en todos los juegos, con golpes y disparo genéricos.</span></p>;
  const e = ESTILOS[s.estilo], r = RANGOS[s.rango], pr = protaDe(id), p = pr && PROTA[pr];
  return <section className="sello-ficha" style={colorDe(r.color)} aria-label="Cómo pelea">
    <h3><Dibujo d={e.icono} />{e.nombre}<b>Rango {r.nombre}</b></h3>
    <dl>
      {p ? <><div><dt>{p.poder}</dt><dd>{PODER[p.clase].que}</dd></div><div><dt>{FORMA[p.forma].nombre}</dt><dd>{p.que ?? FORMA[p.forma].que}</dd></div></> : <div><dt>Pelea</dt><dd>{e.pelea}</dd></div>}
      {p && <div><dt>Ventaja</dt><dd>{p.rasgo}</dd></div>}
      <div><dt>Punto débil</dt><dd>{p ? p.debil : e.debil}</dd></div>
    </dl>
  </section>;
}
