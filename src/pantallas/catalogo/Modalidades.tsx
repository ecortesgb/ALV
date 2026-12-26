// La fila de modalidades bajo el catálogo y lo que se va escogiendo en torneo y tablero.
import { useState } from "react";
import { JUEGOS_TORNEO, type Pedido } from "../../app/pedidoJuego";
import { aviso } from "../comun";
import { razonDe, TARJETAS, type Tarjeta } from "../mando/catalogoMando";
import { MODALIDADES, alternar, elegirTorneo, pedidoDeLista, type Modalidad } from "./modalidad";
import "./elegir-juego.css";

export function useModalidad() {
  const [modo, setModo] = useState<Modalidad>("normal"), [lista, setLista] = useState<string[]>([]);
  const eligiendo = modo === "torneo" || modo === "tablero";
  return {
    modo, lista, eligiendo, setLista,
    poner: (m: Modalidad) => { setModo(m); setLista([]); },
    /** Se tocó un juego: devuelve el pedido si ya se puede abrir; en torneo y tablero solo lo marca. */
    tocar: (t: Tarjeta): Pedido | null => {
      if (modo === "normal") return t.p;
      if (modo === "mejor3") return { ...t.p, modo };
      const r = alternar(modo, lista, t.p);
      if (typeof r === "string") aviso(r); else setLista(r);
      return null;
    },
  };
}

export function Modalidades({ m, gente, motivo = null, sirve, alAbrir }: {
  m: ReturnType<typeof useModalidad>; /** Cuántos hay; null: se decide después. */ gente: number | null;
  /** Por qué no se puede abrir nada ahora. */ motivo?: string | null; /** Cuáles puede escoger «Elígelos por mí». */ sirve?: (t: Tarjeta) => boolean; alAbrir: (p: Pedido) => void;
}) {
  const p = m.eligiendo ? pedidoDeLista(m.modo, m.lista) : null, falta = gente !== null && m.modo === "tablero" && gente < 2 ? "Falta 1" : null;
  const azar = () => {
    const l = elegirTorneo(TARJETAS.filter(t => (gente === null || !razonDe(t, gente)) && (!sirve || sirve(t))));
    if (l.length < JUEGOS_TORNEO.min) { aviso("No hay suficientes para la gente que son."); return; }
    m.setLista(l);
  };
  return <div className="ej-pie ej-modos">
    <div className="ej-formato" role="group" aria-label="Cómo se juega">{MODALIDADES.map(x => <button key={x.id} type="button" aria-pressed={m.modo === x.id} onClick={() => m.poner(x.id)}>{x.nombre}</button>)}</div>
    <p aria-live="polite">{m.modo === "torneo" && m.lista.length ? `Van ${m.lista.length} de ${JUEGOS_TORNEO.max}. El último vale doble.`
      : m.modo === "tablero" ? (m.lista.length ? `Salen los ${m.lista.length} que escogiste.` : "Salen todos, o toca hasta 12. Dado y casillas.")
        : MODALIDADES.find(x => x.id === m.modo)!.texto}</p>
    {m.modo === "torneo" && <button type="button" className="ej-otro" onClick={azar}>Elígelos por mí</button>}
    {m.eligiendo && <button type="button" className="ej-empezar" data-b="t" disabled={!p || !!motivo || !!falta} onClick={() => p && alAbrir(p)}>
      {motivo ?? falta ?? (m.modo === "torneo" ? `Empezar torneo (${m.lista.length})` : "Abrir tablero")}</button>}
  </div>;
}
