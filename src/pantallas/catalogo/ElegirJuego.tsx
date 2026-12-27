// Un solo catálogo para toda la app (Elías, 25 dic 2026): primero el tema, luego el juego. Lo usan el lobby y «Juego rápido»;
// partidas, minijuegos y retos salen juntos porque a quien juega le da igual cómo estén hechos por dentro.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { textoPedido } from "../../app/pedidoJuego";
import { CATEGORIAS, type IdCategoria } from "../../content/categorias";
import { ARTE_CATEGORIAS } from "../../content/arteRetos";
import { Ico } from "../../ds/Ico";
import { FondoPartida } from "../../foro/FondoPartida";
import type { SeccionPartida } from "../../foro/partida";
import { Marco, aviso, useAncho } from "../comun";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { razonDe, tarjetasDe, type Tarjeta } from "../mando/catalogoMando";
import { srcArte } from "../TarjetasConfig";
import "../azotea/azotea.css";
import "./elegir-juego.css";

const PARED: Record<IdCategoria, SeccionPartida> = { familiares: "navidad", minijuegos: "accion", logica: "pregunta", engano: "podio", fisicos: "bosque", creativos: "teatro", fiesta: "fiesta", pareja: "duelo" };

export function ElegirJuego({ gente, titulo = "Elige el juego", volver = "Atrás", alVolver, alElegir, elegidos, extra, pie, encima, sirve, razon }: {
  /** Un cuadro sobre el catálogo; va dentro del marco para que tome su estilo. */ encima?: ReactNode;
  /** Los que no sirven para la modalidad no salen. */ sirve?: (t: Tarjeta) => boolean; /** Por qué uno que sí sale no se puede con esta gente. */ razon?: (t: Tarjeta, n: number) => string | null;
  /** Cuántos hay; null: se decide después (los candados no aplican). */ gente: number | null;
  titulo?: string; volver?: string; alVolver: () => void; alElegir: (t: Tarjeta) => void;
  /** Torneo y tablero: los que ya van en la lista, en orden. */ elegidos?: string[];
  /** A la derecha del título. */ extra?: ReactNode; pie?: ReactNode;
}) {
  const de = (c: string) => tarjetasDe(c).filter(t => !sirve || sirve(t)), temas = CATEGORIAS.filter(c => de(c.id).length);
  const ancho = useAncho(), [cat, setCat] = useState<IdCategoria | "todos" | null>(null), [mira, setMira] = useState<IdCategoria>("familiares");
  const lista = useMemo(() => (cat ? de(cat) : []), [cat]), [viendo, setViendo] = useState<Tarjeta | null>(null), [ficha, setFicha] = useState(false);
  const pista = useRef<HTMLDivElement>(null), no = (t: Tarjeta) => (gente === null ? null : razon ? razon(t, gente) : razonDe(t, gente));
  useEffect(() => { pista.current?.scrollTo({ left: 0 }); setViendo(lista[0] ?? null); setFicha(false); }, [lista]);
  // El control empieza en la primera carta, sin tener que buscarla.
  useEffect(() => { const t = setTimeout(() => { if (ancho) document.querySelector<HTMLElement>(".ej-cats button, .ej-pista button")?.focus({ preventScroll: true }); }, 60); return () => clearTimeout(t); }, [cat, ancho]);
  const cambiar = (d: number) => { const i = temas.findIndex(c => c.id === cat); setCat(temas[(Math.max(0, i) + d + temas.length) % temas.length]!.id); };
  const abrir = (t: Tarjeta) => { const c = no(t); if (c) { aviso(`${t.nombre}: ${c.toLowerCase()}.`); return; } alElegir(t); };
  const azar = () => { const l = (cat ? lista : de("todos")).filter(t => !no(t)); if (!l.length) { aviso("Aquí no hay ninguno para la gente que son."); return; }
    const t = l[Math.floor(Math.random() * l.length)]!; if (!cat) setCat("todos"); setTimeout(() => { setViendo(t); setFicha(true); document.querySelector<HTMLElement>(`[data-juego="${textoPedido(t.p)}"]`)?.focus(); }, 90); };
  const actual = CATEGORIAS.find(c => c.id === cat), pared = PARED[actual?.id ?? mira];
  const detalle = (t: Tarjeta) => <>
    <img src={srcArte(t.arte ?? "")} alt="" draggable={false} decoding="async" />
    <div className="ej-txt"><h2>{t.nombre}</h2>
      <p className="ej-datos"><span>{t.min} a {t.max} jugadores</span><span>{t.minutos} min</span>{t.equipos && <span>También por equipos</span>}</p>
      <p>{t.texto}</p></div>
  </>;
  const accion = (t: Tarjeta) => (elegidos ? (elegidos.includes(textoPedido(t.p)) ? "Quitar" : "Agregar") : "Jugar");
  return (
    <Marco clase="az ej" fondo={<FondoPartida escena={pared} paso={cat ? 1 : 0} />}>
      <div className="ej-caja" style={{ "--vc": actual?.color ?? "#ffcc33" } as CSSProperties}>
        <header className="ej-top">
          <BotonAtras onClick={() => (cat ? setCat(null) : alVolver())}>{cat ? "Temas" : volver}</BotonAtras>
          <h1 className="ej-titulo">{actual?.nombre ?? (cat ? "Todos los juegos" : titulo)}</h1>
          <div className="ej-extra">{extra}<BotonMando b="c" className="ej-azar" onClick={azar}>Elige por mí</BotonMando></div>
        </header>
        {!cat ? <div className={`ej-cats n${temas.length}`} data-mando role="list">
          {temas.map((c, i) => <div key={c.id} role="listitem"><button type="button" className="ej-cat" style={{ "--vc": c.color, "--i": i } as CSSProperties} onClick={() => setCat(c.id)}
            onPointerEnter={e => { if (e.pointerType === "mouse") setMira(c.id); }} onFocus={() => setMira(c.id)} aria-label={`${c.nombre}. ${c.lema}. ${de(c.id).length} juegos`}>
            <img src={srcArte(ARTE_CATEGORIAS[c.id] ?? "")} alt="" draggable={false} decoding="async" />
            <span><b>{c.nombre}</b><small>{c.lema}</small></span></button></div>)}
        </div> : <>
          <div className="ej-temas">
            <button type="button" className="mn-lr" data-b="l1" onClick={() => cambiar(-1)} aria-label="Tema anterior"><Gatillo b="l1" /></button>
            <nav aria-label="Temas">{temas.map(c => <button key={c.id} type="button" tabIndex={-1} aria-pressed={c.id === cat} style={{ "--vc": c.color } as CSSProperties} onClick={() => setCat(c.id)}
              ref={e => { if (e && c.id === cat) e.scrollIntoView({ inline: "center", block: "nearest" }); }}>{c.nombre}</button>)}</nav>
            <button type="button" className="mn-lr" data-b="r1" onClick={() => cambiar(1)} aria-label="Tema siguiente"><Gatillo b="r1" /></button>
          </div>
          <div className="ej-cuerpo">
            <div ref={pista} className={"ej-pista" + (lista.length <= 8 ? " pocas" : "")} data-mando role="list">
              {lista.map(t => { const c = no(t), k = elegidos?.indexOf(textoPedido(t.p)) ?? -1; return <div key={textoPedido(t.p)} role="listitem">
                <button type="button" data-juego={textoPedido(t.p)} className={"ej-carta" + (c ? " falta" : "") + (k >= 0 ? " puesta" : "")} aria-label={c ? `${t.nombre}. ${c}` : t.nombre}
                  onFocus={() => setViendo(t)} onPointerEnter={e => { if (e.pointerType === "mouse") setViendo(t); }} onClick={() => { setViendo(t); if (ancho) abrir(t); else setFicha(true); }}>
                  <img src={srcArte(t.arte ?? "")} alt="" loading="lazy" decoding="async" draggable={false} /><b>{t.nombre}</b>{c && <i>{c}</i>}{k >= 0 && <em>{k + 1}</em>}</button></div>; })}
            </div>
            {ancho && viendo && <aside className="ej-ficha" aria-live="polite">{detalle(viendo)}<button type="button" tabIndex={-1} className="ej-ya" disabled={!!no(viendo)} onClick={() => abrir(viendo)}>{no(viendo) ?? <><Ico id="play" /> {accion(viendo)}</>}</button></aside>}
          </div>
        </>}
        {pie}
      </div>
      {!ancho && ficha && viendo && <div className="ej-velo" onClick={() => setFicha(false)}><section className="ej-ficha hoja" role="dialog" aria-modal="true" aria-label={viendo.nombre} onClick={e => e.stopPropagation()}>
        {detalle(viendo)}<div className="ej-ficha-pie"><BotonAtras onClick={() => setFicha(false)} /><BotonMando b="x" autoFocus disabled={!!no(viendo)} onClick={() => { setFicha(false); abrir(viendo); }}>{no(viendo) ?? accion(viendo)}</BotonMando></div></section></div>}
      {encima}
    </Marco>
  );
}
