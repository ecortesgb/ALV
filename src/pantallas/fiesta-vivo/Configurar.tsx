// Elegir un reto (Elías, 24 dic 2026: «igual a los demás, cada juego individual, no solo torneo»). Categorías con abanico y
// vitrinas giratorias, como los otros modos; «¡Este!» empieza ese reto solo. La copa (varios retos seguidos) es una tarjeta más.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FotoFigura, semillaDe } from "../../app/figura3d";
import { CUPO_LOBBY } from "../../app/cupo";
import { sonar } from "../../app/sonido";
import type { Miembro } from "../../servicios/enlace";
import { COPA_NAVIDENA, RETOS_FIESTA, retoFiesta, type CategoriaFiesta, type RetoFiesta } from "../../content/fiestaVivo";
import { BotonMando, Gatillo, Ficha } from "../azotea/Mando";
import { LienzoReto, MesaReto } from "../../juegos/navidad/MesaReto";
import { COLORES, GRUPOS } from "./Demo";
import { AbanicoRetos } from "./TarjetaRetos";
import { DialogoFiesta } from "./DialogoFiesta";
import type { EstadoFiesta } from "./persistencia";
import "../vitrinas.css";

type Config = Pick<EstadoFiesta, "nombres" | "retos" | "premios" | "paso">;
export type VistaRetos = null | "todos" | CategoriaFiesta | "copa";
const TONO: Record<CategoriaFiesta, string> = { vasos: "#e0313b", pelotas: "#2f7fd6", premios: "#2f9e5b", reaccion: "#8e5bd8" };
const de = (v: VistaRetos) => RETOS_FIESTA.filter(r => v === "todos" || r.categoria === v);

function Categorias({ alElegir }: { alElegir: (v: VistaRetos) => void }) {
  const cats: { id: Exclude<VistaRetos, null>; nombre: string; color: string; ids: string[]; dato: string }[] = [
    { id: "todos", nombre: "Todos los retos", color: "#e8a417", ids: ["piramide", "derriba", "pong"], dato: String(RETOS_FIESTA.length) },
    ...(Object.keys(GRUPOS) as CategoriaFiesta[]).map(c => ({ id: c, nombre: GRUPOS[c], color: TONO[c], ids: de(c).map(r => r.id), dato: String(de(c).length) })),
    { id: "copa", nombre: "Copa de retos", color: "#ff7a1a", ids: ["gato", "rollo", "acuatica"], dato: "Varios" },
  ];
  return <div className="vt-cats" data-mando role="list">
    {cats.map((c, i) => <button key={c.id} type="button" role="listitem" className="vt-cat" style={{ "--vc": c.color, "--i": i } as CSSProperties} onClick={() => alElegir(c.id)} aria-label={`${c.nombre}: ${c.dato}`}>
      <AbanicoRetos ids={c.ids} />
      <span className="vt-cat-txt"><b>{c.nombre}</b><small>{c.dato}</small></span>
    </button>)}
  </div>;
}

/** Las vitrinas: la del centro enseña a dos personajes haciendo el reto; las de lado, solo la mesa. */
function Selector({ retos, color, gente, puede, alElegir }: { retos: RetoFiesta[]; color: string; gente: Miembro[]; puede: boolean; alElegir: (id: string) => void }) {
  const n = retos.length, [i, setI] = useState(0), [quieto, setQuieto] = useState(-1);
  const girar = (k: number) => { sonar("clic"); setI(x => (((x + k) % n) + n) % n); };
  useEffect(() => { const t = setTimeout(() => setQuieto(i), 550); return () => clearTimeout(t); }, [i]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "ArrowRight") { e.preventDefault(); girar(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); girar(-1); } };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  });
  const toque = useRef<number | null>(null), movido = useRef(false), r = retos[i]!;
  return <div className="vt" data-giro style={{ "--vc": color } as CSSProperties}>
    <div className="vt-cab" key={r.id} aria-live="polite">
      <b className="vt-nombre">{r.nombre}</b>
      <span className="vt-datos"><span>{r.segundos} s</span><span>{r.materiales.join(" · ")}</span></span>
      <p className="vt-desc">{r.pasos.join(" ")} <b>Gana:</b> {r.gana}</p>
    </div>
    <div className="vt-escena"
      onPointerDown={e => { toque.current = e.clientX; movido.current = false; }}
      onPointerMove={e => { if (toque.current !== null && Math.abs(e.clientX - toque.current) > 12) movido.current = true; }}
      onPointerUp={e => { const x = toque.current; toque.current = null; if (x === null) return; const dx = e.clientX - x; if (Math.abs(dx) > 40) girar(dx < 0 ? 1 : -1); }}>
      <span className="vt-plataforma" aria-hidden="true" />
      {retos.map((x, k) => {
        let d = k - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        if (Math.abs(d) > 3) return null; // cada vitrina se mueve: solo las que se ven
        return <button key={x.id} type="button" tabIndex={d === 0 ? 0 : -1} aria-hidden={d !== 0} className={"vt-caja" + (d === 0 ? " centro" : "") + (Math.abs(d) > 2 ? " lejos" : "")}
          style={{ "--d": d, "--ad": Math.abs(d) } as CSSProperties} aria-label={d === 0 ? `Jugar ${x.nombre}` : `Ver ${x.nombre}`}
          onClick={() => { if (movido.current) return; if (d) girar(d); else if (puede) alElegir(x.id); }}>
          <span className="vt-cristal vt-reto">{d === 0 && quieto === i ? <MesaReto id={x.id} gente={gente} /> : <LienzoReto id={x.id} />}</span>
        </button>;
      })}
    </div>
    <div className="vt-mando">
      <button type="button" className="mn-lr" data-b="l1" onClick={() => girar(-1)} aria-label="Reto anterior"><Gatillo b="l1" /></button>
      <BotonMando b="x" grande className="cz-seguir" disabled={!puede} onClick={() => alElegir(r.id)}>{puede ? "¡Este!" : "Faltan jugadores"}</BotonMando>
      <button type="button" className="mn-lr" data-b="r1" onClick={() => girar(1)} aria-label="Siguiente reto"><Gatillo b="r1" /></button>
    </div>
  </div>;
}

export function Configurar({ estado, cambiar, comenzar, gente, alLobby, vista, alVista }: {
  estado: Config; cambiar: (c: Partial<Config>) => void; /** Empieza con estos retos: uno solo, o los de la copa. */ comenzar: (retos: string[]) => void; gente: Miembro[]; alLobby: () => void;
  vista: VistaRetos; alVista: (v: VistaRetos) => void;
}) {
  const { nombres, retos, premios } = estado;
  const [abre, setAbre] = useState<"materiales" | "gente" | null>(null);
  const validos = nombres.map(n => n.trim()).filter(Boolean);
  const listo = validos.length >= 2 && new Set(validos.map(n => n.toLowerCase())).size === validos.length;
  return <div className="fv-config" data-mando>
    {vista === null ? <Categorias alElegir={alVista} />
      : vista !== "copa" ? <Selector key={vista} retos={de(vista)} color={vista === "todos" ? "#e8a417" : TONO[vista]} gente={gente.filter(g => nombres.includes(g.nombre))} puede={listo} alElegir={id => comenzar([id])} />
      : <section className="fv-panel fv-elegir-retos">
        <div className="fv-panel-head">
          <h2>Arma tu copa <small>{retos.length}/20</small></h2>
          <button onClick={() => cambiar({ retos: [...COPA_NAVIDENA] })}>Navideña</button>
          <button onClick={() => cambiar({ retos: RETOS_FIESTA.map(r => r.id) })}>Todos</button>
          <button onClick={() => cambiar({ retos: [] })}>Limpiar</button>
        </div>
        <div className="fv-grid">
          {RETOS_FIESTA.map(r =>
            <label key={r.id} className={"fv-card" + (retos.includes(r.id) ? " elegido" : "")}>
              <div className="fv-demo actuado"><LienzoReto id={r.id} /></div><strong>{r.nombre}</strong><small>{r.segundos} s · {GRUPOS[r.categoria]}</small>
              <input type="checkbox" checked={retos.includes(r.id)} aria-label={"Seleccionar " + r.nombre}
                onChange={() => cambiar({ retos: retos.includes(r.id) ? retos.filter(id => id !== r.id) : [...retos, r.id] })} />
            </label>)}
        </div>
      </section>}
    <footer className="fv-acciones">
      <button data-b="c" onClick={() => setAbre("gente")}><Ficha b="c" />Juegan {validos.length}</button>
      {vista === "copa" && <><button data-b="t" onClick={() => setAbre("materiales")}><Ficha b="t" />Qué preparar</button>
        <BotonMando b="x" disabled={!listo || !retos.length} onClick={() => comenzar(retos)}>¡Comenzar copa!</BotonMando></>}
    </footer>
    {abre === "gente" && <DialogoFiesta titulo="Quiénes juegan" cerrar={() => setAbre(null)}>
      <div className="fv-gente">
        {gente.map((g, i) => { const va = nombres.includes(g.nombre); return <button key={g.id} type="button" aria-pressed={va} disabled={va && nombres.length <= 2}
          aria-label={g.nombre + (va ? ", juega" : ", no juega")} style={{ "--fc": COLORES[i] } as CSSProperties}
          onClick={() => cambiar({ nombres: gente.map(x => x.nombre).filter(n => n === g.nombre ? !va : nombres.includes(n)) })}>
          <FotoFigura figura={g.figura} semilla={g.figura ? undefined : semillaDe(g.id)} size={64} nombre={g.nombre} redondo encuadre="busto" /><b>{g.nombre}</b>
        </button>; })}
      </div>
      {gente.length < CUPO_LOBBY && <button type="button" onClick={alLobby}>Agregar a alguien en el lobby</button>}
      {!listo && <p role="status">Hacen falta al menos dos en el lobby.</p>}
      <label className="fv-premios-lb">Premios, uno por línea (opcional)
        <textarea value={premios} maxLength={1500} rows={3} onChange={e => cambiar({ premios: e.target.value })} /></label>
    </DialogoFiesta>}
    {abre === "materiales" && <DialogoFiesta titulo="Qué preparar" cerrar={() => setAbre(null)}>
      <ul>{[...new Set(retos.flatMap(id => retoFiesta(id)?.materiales ?? []))].map(m => <li key={m}>{m}</li>)}</ul>
      {!retos.length && <p>Selecciona tus retos.</p>}
    </DialogoFiesta>}
  </div>;
}
