import { useState, type CSSProperties } from "react";
import { FotoFigura, semillaDe } from "../../app/figura3d";
import type { Miembro } from "../../servicios/enlace";
import { COPA_NAVIDENA, RETOS_FIESTA, retoFiesta } from "../../content/fiestaVivo";
import { BotonMando } from "../azotea/Mando";
import { LienzoReto } from "../../juegos/navidad/MesaReto";
import { COLORES, GRUPOS } from "./Demo";
import { DialogoFiesta } from "./DialogoFiesta";
import type { EstadoFiesta } from "./persistencia";

type Config = Pick<EstadoFiesta, "nombres" | "retos" | "premios" | "paso">;
export function Configurar({ estado, cambiar, comenzar, gente, alLobby }: {
  estado: Config; cambiar: (c: Partial<Config>) => void; comenzar: () => void; gente: Miembro[]; alLobby: () => void;
}) {
  const { nombres, retos, premios, paso } = estado;
  const [categoria, setCategoria] = useState("todos");
  const [materiales, setMateriales] = useState(false);
  const validos = nombres.map(n => n.trim()).filter(Boolean);
  const listo = validos.length >= 2 && new Set(validos.map(n => n.toLowerCase())).size === validos.length;
  return <div className="fv-config">
    <div className="fv-pasos" aria-label="Pasos de configuración">
      <button aria-pressed={paso === 1} onClick={() => cambiar({ paso: 1 })}>1 · Participantes</button>
      <button aria-pressed={paso === 2} onClick={() => cambiar({ paso: 2 })}>2 · Retos ({retos.length})</button>
    </div>
    {paso === 1 ? <section className="fv-panel fv-participantes">
      <div className="fv-personas">
        <h2>Quiénes juegan</h2>
        <div className="fv-gente">
          {gente.map((g, i) => { const va = nombres.includes(g.nombre); return <button key={g.id} type="button" aria-pressed={va} disabled={va && nombres.length <= 2}
            aria-label={g.nombre + (va ? ", juega" : ", no juega")} style={{ "--fc": COLORES[i] } as CSSProperties}
            onClick={() => cambiar({ nombres: gente.map(x => x.nombre).filter(n => n === g.nombre ? !va : nombres.includes(n)) })}>
            <FotoFigura figura={g.figura} semilla={g.figura ? undefined : semillaDe(g.id)} size={64} nombre={g.nombre} redondo encuadre="busto" /><b>{g.nombre}</b>
          </button>; })}
        </div>
        {gente.length < 8 && <button type="button" onClick={alLobby}>Agregar a alguien en el lobby</button>}
        {!listo && <p role="status">Hacen falta al menos dos en el lobby.</p>}
      </div>
      <div className="fv-premios-config">
        <h2>Premios opcionales</h2>
        <textarea aria-label="Premios, uno por línea" value={premios} maxLength={1500} rows={4}
          onChange={e => cambiar({ premios: e.target.value })} />
        <p>Un premio por línea. 3, 2 y 1 puntos por reto; sin XP ni apuestas.</p>
      </div>
    </section> : <section className="fv-panel fv-elegir-retos">
      <div className="fv-panel-head">
        <h2>Retos <small>{retos.length}/20</small></h2>
        <button onClick={() => cambiar({ retos: [...COPA_NAVIDENA] })}>Navideña</button>
        <button onClick={() => cambiar({ retos: RETOS_FIESTA.map(r => r.id) })}>Todos</button>
        <button onClick={() => cambiar({ retos: [] })}>Limpiar</button>
      </div>
      <div className="fv-filtros">
        {[["todos", "Todos"], ...Object.entries(GRUPOS)].map(([id, label]) =>
          <button key={id} aria-pressed={categoria === id} onClick={() => setCategoria(id!)}>{label}</button>)}
      </div>
      <div className="fv-grid">
        {RETOS_FIESTA.filter(r => categoria === "todos" || r.categoria === categoria).map(r =>
          <label key={r.id} className={"fv-card" + (retos.includes(r.id) ? " elegido" : "")}>
            <div className="fv-demo actuado"><LienzoReto id={r.id} /></div><strong>{r.nombre}</strong><small>{r.segundos} s · {GRUPOS[r.categoria]}</small>
            <input type="checkbox" checked={retos.includes(r.id)} aria-label={"Seleccionar " + r.nombre}
              onChange={() => cambiar({ retos: retos.includes(r.id) ? retos.filter(id => id !== r.id) : [...retos, r.id] })} />
          </label>)}
      </div>
    </section>}
    <footer className="fv-acciones">
      {paso === 1 ? <button onClick={() => cambiar({ paso: 2 })}>Elegir retos</button>
        : <button onClick={() => setMateriales(true)}>Qué preparar</button>}
      <BotonMando b="x" disabled={!listo || !retos.length} onClick={comenzar}>¡Comenzar copa!</BotonMando>
    </footer>
    {materiales && <DialogoFiesta titulo="Qué preparar" cerrar={() => setMateriales(false)}>
      <ul>{[...new Set(retos.flatMap(id => retoFiesta(id)?.materiales ?? []))].map(m => <li key={m}>{m}</li>)}</ul>
      {!retos.length && <p>Selecciona tus retos.</p>}
    </DialogoFiesta>}
  </div>;
}
