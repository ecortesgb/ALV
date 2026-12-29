// Lo primero al salir del lobby (Elías, 26 dic 2026): cómo se va a jugar. El juego se escoge después, ya con eso puesto.
import { useEffect, useState, type CSSProperties } from "react";
import { FondoPartida } from "../../foro/FondoPartida";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { Marco, aviso, useAncho } from "../comun";
import { srcArte } from "../TarjetasConfig";
import { MODALIDADES, VENTAJAS, falta, type Modalidad } from "./modalidad";
import "../azotea/azotea.css";
import { ARENA } from "../../content/party";
import "./elegir-juego.css";
import "../arena/arena.css";

/** Las tarjetas solas: las usan la pantalla y la hoja del celular. `gente` null: se decide después. */
export function TarjetasModalidad({ gente, sin = [], alElegir, alArena }: { alArena: () => void; gente: number | null; sin?: readonly Modalidad[]; alElegir: (m: Modalidad) => void }) {
  const l = MODALIDADES.filter(m => !sin.includes(m.id));
  return <div className="ej-con-arena" data-mando>
    <button type="button" className="ej-cat arena" style={{ "--vc": ARENA.color, "--i": 0 } as CSSProperties} onClick={alArena}><img src={srcArte(ARENA.portada)} alt="" draggable={false} decoding="async" /><i>Nuevo</i><span><b>Arena</b><small>Salta de la nave y quédate en pie.</small></span></button>
    <div className={`ej-cats ej-mods n${l.length}`} role="list">{l.map((m, i) => {
    const no = gente === null ? null : falta(m.id, gente);
    return <div key={m.id} role="listitem"><button type="button" className={"ej-cat" + (no ? " falta" : "")} data-modo={m.id} style={{ "--vc": m.color, "--i": i } as CSSProperties} aria-label={`${m.nombre}. ${m.texto}${no ? ` ${no}.` : ""}`}
      onClick={() => { if (no) aviso(`${m.nombre}: ${no.toLowerCase()}.`); else alElegir(m.id); }}>
      <img src={srcArte(m.arte)} alt="" draggable={false} decoding="async" /><span><b>{m.nombre}</b><small>{m.texto}</small></span>{no && <i>{no}</i>}</button></div>;
  })}</div></div>;
}

export function ElegirModalidad({ gente, volver, alVolver, sin, alElegir, alArena }: { alArena: () => void; gente: number | null; volver: string; alVolver: () => void; sin?: readonly Modalidad[]; alElegir: (m: Modalidad) => void }) {
  const ancho = useAncho();
  useEffect(() => { const t = setTimeout(() => { if (ancho) document.querySelector<HTMLElement>(".ej-mods button")?.focus({ preventScroll: true }); }, 60); return () => clearTimeout(t); }, [ancho]);
  return <Marco clase="az ej" fondo={<FondoPartida escena="duelo" />}>
    <div className="ej-caja">
      <header className="ej-top"><BotonAtras onClick={alVolver}>{volver}</BotonAtras><h1 className="ej-titulo">¿Cómo juegan?</h1><span /></header>
      <TarjetasModalidad gente={gente} sin={sin} alElegir={alElegir} alArena={alArena} />
    </div>
  </Marco>;
}

/** Hándicap: a quién se le da ventaja. Se juega a ganar 3 y cada quien puede empezar con 0, 1 o 2 ganadas. */
export function Ventajas({ gente, juego, alVolver, alEmpezar }: { gente: { id: string; nombre: string }[]; juego: string; alVolver: () => void; alEmpezar: (v: Record<string, number>) => void }) {
  const [v, setV] = useState<Record<string, number>>({}), da = gente.filter(g => v[g.id]).length, no = !da ? "Dale ventaja a alguien" : da === gente.length ? "Alguien debe empezar en 0" : null;
  return <div className="ej-velo"><section className="ej-ventajas" role="dialog" aria-modal="true" aria-label="Hándicap">
    <h2>¿Quién empieza con ventaja?</h2><p>{juego}. Gana quien junte 3 partidas. Toca a alguien para que empiece con 1 o 2 ya ganadas.</p>
    <div className={"ej-vent" + (gente.length > 6 ? " muchos" : "")} data-mando>{gente.map(g => { const n = v[g.id] ?? 0; return <button key={g.id} type="button" data-n={n} aria-label={`${g.nombre}: empieza con ${n}`} onClick={() => setV({ ...v, [g.id]: (n + 1) % (VENTAJAS + 1) })}>
      <b>{g.nombre}</b><span aria-hidden="true">{[0, 1, 2].map(k => <i key={k} className={k < n ? "si" : ""} />)}</span></button>; })}</div>
    <div className="ej-ficha-pie"><BotonAtras onClick={alVolver} /><BotonMando b="x" disabled={!!no} onClick={() => alEmpezar(v)}>{no ?? "Empezar"}</BotonMando></div>
  </section></div>;
}
