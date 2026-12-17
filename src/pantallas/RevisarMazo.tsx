// «Revisar mazo» (Elías, 16 dic): el anfitrión ve las cartas que pueden salir y quita las que no quiere para su grupo.
// Por páginas (sin bajar): se desliza o se usan las flechas. Lo quitado lo recuerda `app/cartasQuitadas.ts`.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { leerCalificadas, quitarMalas } from "../app/cartasCalificadas";
import { MIN_CARTAS, puedeQuitar, sinMazos } from "../app/cartasQuitadas";
import { EJE_DE_MAZO } from "../content/catalogo";
import type { Carta } from "../engine/types";
import "./revisarMazo.css";

const ALTO = 82, HUECO = 8;
const legible = (t: string) => t.replaceAll("{pareja}", "tu pareja").replaceAll("{alguien}", "alguien").replaceAll("|", " · ");
const ETIQUETA = { temperatura: "Pregunta", voltaje: "Reto" } as const;

export function RevisarMazo({ cartas, quitadas, alCambiar, alCerrar }: {
  cartas: Carta[]; quitadas: ReadonlySet<string>; alCambiar: (q: Set<string>) => void; alCerrar: () => void;
}) {
  const lista = useRef<HTMLUListElement>(null);
  const x0 = useRef<number | null>(null), deslizo = useRef(false);
  const [porPagina, setPorPagina] = useState(6);
  const [pagina, setPagina] = useState(0);
  const [nota, setNota] = useState("");
  /** Lo quitado justo antes de «Restaurar todas» o «Quitar las 👎», para poder deshacerlo. */
  const [anterior, setAnterior] = useState<Set<string> | null>(null);
  const calificadas = useRef(leerCalificadas()).current;
  const malas = cartas.filter(c => calificadas.get(c.id) === "menos" && !quitadas.has(c.id)).length;

  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    const medir = () => {
      const columnas = el.clientWidth >= 700 ? 2 : 1;
      setPorPagina(Math.max(1, Math.floor((el.clientHeight + HUECO) / (ALTO + HUECO))) * columnas);
    };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const paginas = Math.max(1, Math.ceil(cartas.length / porPagina));
  const k = Math.min(pagina, paginas - 1);
  const salen = cartas.filter(c => !quitadas.has(c.id)).length;
  const conTipos = new Set(cartas.map(c => c.mazo)).size > 1;
  const mover = (d: number) => { setNota(""); setPagina(Math.max(0, Math.min(paginas - 1, k + d))); };

  function tocar(c: Carta) {
    if (deslizo.current) return;
    const q = new Set(quitadas);
    if (q.has(c.id)) q.delete(c.id);
    else if (!puedeQuitar(cartas, quitadas, c)) { setNota(`Deja al menos ${MIN_CARTAS} cartas de este tipo.`); return; }
    else q.add(c.id);
    setNota("");
    setAnterior(null);
    alCambiar(q);
  }

  // Calificar cartas: las 👎 de la mesa se quitan de una vez (el mínimo por mazo se respeta).
  function quitarLasMalas() {
    const q = quitarMalas(cartas, quitadas, calificadas);
    const faltan = cartas.filter(c => calificadas.get(c.id) === "menos" && !q.has(c.id)).length;
    setNota(faltan ? `Quedaron ${faltan} 👎 para no pasar de ${MIN_CARTAS} cartas mínimas.` : "");
    setAnterior(new Set(quitadas));
    alCambiar(q);
  }

  function restaurar() {
    // Todo lo quitado de los mazos de este juego, también lo de otros niveles.
    setNota("");
    setAnterior(new Set(quitadas));
    alCambiar(sinMazos(quitadas, [...new Set(cartas.map(c => c.mazo))]));
  }

  function deshacer() {
    if (!anterior) return;
    setNota("");
    alCambiar(anterior);
    setAnterior(null);
  }

  const soltar = (e: PointerEvent) => {
    const dx = x0.current === null ? 0 : e.clientX - x0.current;
    x0.current = null;
    if (Math.abs(dx) > 50) { deslizo.current = true; mover(dx < 0 ? 1 : -1); }
  };

  return (
    <div className="rm" role="dialog" aria-modal="true" aria-label="Revisar mazo">
      <header className="rm-cab">
        <h2 className="dsp">Revisa el mazo</h2>
        <p aria-live="polite">{nota || `${salen} de ${cartas.length} cartas salen. Toca una para quitarla.`}{anterior && <> <button type="button" className="rm-deshacer" onClick={deshacer}>Deshacer</button></>}</p>
      </header>
      <ul className="rm-lista" ref={lista}
        onPointerDown={e => { x0.current = e.clientX; deslizo.current = false; }} onPointerUp={soltar} onPointerCancel={soltar}>
        {cartas.slice(k * porPagina, (k + 1) * porPagina).map(c => {
          const fuera = quitadas.has(c.id), eje = EJE_DE_MAZO[c.mazo];
          return (
            <li key={c.id}>
              <button type="button" className={"rm-carta" + (fuera ? " fuera" : "")} aria-pressed={fuera} onClick={() => tocar(c)}>
                <span className="rm-texto">{calificadas.has(c.id) && <i aria-label={calificadas.get(c.id) === "menos" ? "Mala carta" : "Buena carta"}>{calificadas.get(c.id) === "menos" ? "👎" : "👍"}</i>}{conTipos && eje && <em>{ETIQUETA[eje]}</em>}{legible(c.opcionB ? `${c.texto} · ${c.opcionB}` : c.texto)}</span>
                <b aria-hidden="true">{fuera ? "✕" : "✓"}</b>
              </button>
            </li>
          );
        })}
      </ul>
      <footer className="rm-pie">
        <div className="rm-pags">
          <button type="button" onClick={() => mover(-1)} disabled={k === 0} aria-label="Página anterior">‹</button>
          <span>{k + 1} / {paginas}</span>
          <button type="button" onClick={() => mover(1)} disabled={k >= paginas - 1} aria-label="Página siguiente">›</button>
        </div>
        {malas > 0 && <button type="button" className="rm-restaurar" onClick={quitarLasMalas}>Quitar las 👎 ({malas})</button>}
        <button type="button" className="rm-restaurar" onClick={restaurar} disabled={salen === cartas.length && quitadas.size === 0}>Restaurar todas</button>
        <button type="button" className="rm-listo dsp" onClick={alCerrar}>Listo</button>
      </footer>
    </div>
  );
}
