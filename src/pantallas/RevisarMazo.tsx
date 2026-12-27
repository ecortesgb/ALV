// «Revisar mazo» (Elías, 16 dic): el anfitrión ve las cartas que pueden salir y quita las que no quiere para su grupo.
// Por páginas (sin bajar): se desliza o se usan las flechas. Lo quitado lo recuerda `app/cartasQuitadas.ts`.
import { BotonAtras, BotonMando, Gatillo } from "./azotea/Mando";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { leerCalificadas, malasDeTotales, malasLocales, quitarMalas } from "../app/cartasCalificadas";
import { leerVotosCartas, type TotalCarta } from "../servicios/votosCarta";
import { MIN_CARTAS, puedeQuitar, sinMazos } from "../app/cartasQuitadas";
import { EJE_DE_MAZO } from "../content/catalogo";
import type { Carta } from "../engine/types";
import "./revisarMazo.css";

const ALTO = 82, HUECO = 8;
const legible = (t: string) => t.replaceAll("{pareja}", "tu pareja").replaceAll("{alguien}", "alguien").replaceAll("|", " · ");
const ETIQUETA = { temperatura: "Pregunta", voltaje: "Reto" } as const;

const manita = (n: string) => <img decoding="async" className="rm-manita" src={`${import.meta.env.BASE_URL}arte/ui/partida/${n}.webp`} alt="" />;
const VOTO = { mas: manita("hb-buena"), menos: manita("hb-mala") };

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
  // Con nube: totales de todas las cuentas (👍 3 · 👎 5). Sin nube (o sin sesión) queda la marca de este aparato.
  const [totales, setTotales] = useState<Map<string, TotalCarta> | null>(null);
  const [peoresPrimero, setPeoresPrimero] = useState(false);
  useEffect(() => { let vivo = true; void leerVotosCartas().then(t => { if (vivo) setTotales(t); }); return () => { vivo = false; }; }, []);
  const idsMalos = totales ? malasDeTotales(totales) : malasLocales(calificadas);
  const malas = cartas.filter(c => idsMalos.has(c.id) && !quitadas.has(c.id)).length;
  const puntaje = (id: string) => { const t = totales?.get(id); return t ? t.menos - t.mas : -Infinity; };
  const orden = totales && peoresPrimero ? [...cartas].sort((a, b) => puntaje(b.id) - puntaje(a.id)) : cartas;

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

  const paginas = Math.max(1, Math.ceil(orden.length / porPagina));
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
    const q = quitarMalas(cartas, quitadas, idsMalos);
    const faltan = cartas.filter(c => idsMalos.has(c.id) && !q.has(c.id)).length;
    setNota(faltan ? `Quedaron ${faltan} cartas marcadas con «No» para no pasar de ${MIN_CARTAS} cartas mínimas.` : "");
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
        <div className="rm-fila">
          <BotonAtras onClick={alCerrar} />
          <h2 className="cz-tit"><span className="cz-tit-t">Revisa el mazo</span></h2>
        </div>
        <p aria-live="polite">{nota || `${salen} de ${cartas.length} cartas salen. Toca una para quitarla.`}{anterior && <> <button type="button" className="rm-deshacer" onClick={deshacer}>Deshacer</button></>}</p>
      </header>
      <ul className="rm-lista" ref={lista}
        onPointerDown={e => { x0.current = e.clientX; deslizo.current = false; }} onPointerUp={soltar} onPointerCancel={soltar}>
        {orden.slice(k * porPagina, (k + 1) * porPagina).map(c => {
          const fuera = quitadas.has(c.id), eje = EJE_DE_MAZO[c.mazo], tot = totales?.get(c.id);
          return (
            <li key={c.id}>
              <button type="button" className={"rm-carta" + (fuera ? " fuera" : "")} aria-pressed={fuera} onClick={() => tocar(c)}>
                <span className="rm-texto">{tot ? <i className="rm-votos" aria-label={`${tot.mas} a favor, ${tot.menos} en contra`}>{VOTO.mas} {tot.mas} · {VOTO.menos} {tot.menos}</i>
                  : !totales && calificadas.has(c.id) && <i aria-label={calificadas.get(c.id) === "menos" ? "Mala carta" : "Buena carta"}>{VOTO[calificadas.get(c.id) === "menos" ? "menos" : "mas"]}</i>}{conTipos && eje && <em>{ETIQUETA[eje]}</em>}{legible(c.opcionB ? `${c.texto} · ${c.opcionB}` : c.texto)}</span>
                <b aria-hidden="true">{fuera ? "✕" : "✓"}</b>
              </button>
            </li>
          );
        })}
      </ul>
      <footer className="rm-pie">
        <div className="rm-pags">
          <button type="button" className="mn-lr" data-b="l1" onClick={() => mover(-1)} disabled={k === 0} aria-label="Página anterior"><Gatillo b="l1" /></button>
          <span>{k + 1} / {paginas}</span>
          <button type="button" className="mn-lr" data-b="r1" onClick={() => mover(1)} disabled={k >= paginas - 1} aria-label="Página siguiente"><Gatillo b="r1" /></button>
        </div>
        {totales && <button type="button" className="rm-restaurar" aria-pressed={peoresPrimero} onClick={() => { setPeoresPrimero(!peoresPrimero); setPagina(0); }}>Peor calificadas primero</button>}
        {malas > 0 && <button type="button" className="rm-restaurar" onClick={quitarLasMalas}>Quitar las {VOTO.menos} ({malas})</button>}
        <button type="button" className="rm-restaurar" onClick={restaurar} disabled={salen === cartas.length && quitadas.size === 0}>Restaurar todas</button>
        <BotonMando b="x" grande className="cz-seguir rm-listo" onClick={alCerrar}>Listo</BotonMando>
      </footer>
    </div>
  );
}
