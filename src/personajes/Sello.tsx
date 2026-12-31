// Insignia de clase y nivel: chica sobre la carta; en la ficha va con su nombre y, si tiene, con su estilo de pelea.
import { ESTILOS, selloDe } from "./estilos";
import { insigniaDe } from "./insignias";
import { PODER } from "./minijuegos/arena-poderes";
import { FORMA } from "./minijuegos/arena-formas";
import { PROTA, protaDe } from "./minijuegos/arena-protagonistas";
import { useState, type CSSProperties } from "react";
import { LOGO_SUBSAGA } from "./subsagas";
import "./sello.css";

const colorDe = (c: string) => ({ "--rango": c }) as CSSProperties;
const Dibujo = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** Misma dirección que el resto del arte: relativa a donde esté publicada la app. */
export const arteInsignia = (arte: string) => `${import.meta.env.BASE_URL}arte/insignias/${arte}.webp`;

export function SelloCarta({ id }: { id: string }) {
  const i = insigniaDe(id); if (!i) return null;
  return <img className="sello-carta" decoding="async" loading="lazy" draggable={false} src={arteInsignia(i.arte)} alt={i.nombre} />;
}

export function FichaPelea({ id }: { id: string }) {
  const s = selloDe(id), i = insigniaDe(id), e = s && ESTILOS[s.estilo], pr = s && protaDe(id), p = pr && PROTA[pr];
  return <section className="sello-ficha" style={colorDe(i?.color ?? "#8a93ab")} aria-label="Cómo pelea">
    <h3>{i && <img src={arteInsignia(i.arte)} alt="" draggable={false} />}<span><b>{i?.nombre ?? "Colección"}</b>{e && <small><Dibujo d={e.icono} />{e.nombre}</small>}</span></h3>
    {e ? <dl>
      {p ? <><div><dt>{p.poder}</dt><dd>{PODER[p.clase].que}</dd></div><div><dt>{FORMA[p.forma].nombre}</dt><dd>{p.que ?? FORMA[p.forma].que}</dd></div></> : <div><dt>Pelea</dt><dd>{e.pelea}</dd></div>}
      {p && <div><dt>Ventaja</dt><dd>{p.rasgo}</dd></div>}
      <div><dt>Punto débil</dt><dd>{p ? p.debil : e.debil}</dd></div>
    </dl> : <p>Se elige en todos los juegos, con golpes y disparo genéricos.</p>}
  </section>;
}

/** El logo de la subsaga y, si no carga o no tiene, su nombre. */
export function Marca({ id, nombre }: { id: string; nombre: string }) {
  const [fallo, setFallo] = useState(false), logo = LOGO_SUBSAGA[id];
  return logo && !fallo ? <img className="sp-marca" src={`${import.meta.env.BASE_URL}arte/tienda/sagas/${logo}.webp`} alt="" draggable={false} onError={() => setFallo(true)} /> : <>{nombre}</>;
}
