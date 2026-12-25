import { useState } from "react";
import { retoFiesta } from "../../content/fiestaVivo";
import { iniciarFiesta, pausarFiesta, rankingFiesta, registrarRonda, sortearFiesta, terminarRonda, type Fiesta } from "../../engine/fiestaVivo";
import { BotonMando } from "../azotea/Mando";
import { Elenco } from "../comun";
import type { Miembro } from "../../servicios/enlace";
import { Ico } from "../../ds/Ico";
import { Marcador, Presentacion, Enfrentamientos } from "./PantallaTV";
import type { EstadoFiesta } from "./persistencia";

export function Partida({ estado, ahora, cambiar, abrirTV, girar, otra, gente }: {
  estado: EstadoFiesta & { f: Fiesta }; ahora: number;
  cambiar: (c: Partial<EstadoFiesta>) => void; abrirTV: () => void; girar: () => void; otra: () => void; gente: Miembro[];
}) {
  const { f, podio, orden, sorpresa, fraseFinal } = estado;
  const [tab, setTab] = useState<"reto" | "marcador">("reto");
  const actualizar = (siguiente: Fiesta) => cambiar({ f: siguiente });
  const podioFinal = f.fase === "final" ? rankingFiesta(f).slice(0, 3) : [];
  return <div className="fv-partida" data-tab={tab}>
    <nav className="fv-tabs" aria-label="Pantallas de la copa">
      <button aria-pressed={tab === "reto"} onClick={() => setTab("reto")}>Reto</button>
      <button aria-pressed={tab === "marcador"} onClick={() => setTab("marcador")}>Marcador y premios</button>
      <button onClick={abrirTV}>TV</button>
    </nav>
    <section className="fv-panel fv-reto">
      <Presentacion f={f} ahora={ahora} fraseFinal={fraseFinal} gente={gente} />
      {podioFinal.length > 0 && <div className="fv-elenco">
        <Elenco gente={podioFinal.map(j => ({ id: "fiesta-" + j.id, figura: gente.find(g => g.nombre === j.nombre)?.figura }))}
          momentos={podioFinal.filter(j => f.puntos[j.id] === f.puntos[podioFinal[0]!.id]).map(j => ({
            id: "fiesta-" + j.id, cual: "victoria", n: 1,
          }))} alto="clamp(72px, 18vh, 150px)" />
      </div>}
      {f.fase === "preparar" && <Enfrentamientos f={f} orden={orden} />}
      {f.fase === "resultado" && <div className="fv-resultados">
        <h3>Selecciona primer, segundo y tercer lugar</h3>
        <p>Toca de nuevo para retirar. Para un empate, repitan o continúen sin puntos.</p>
        <div className="fv-podio">
          {f.jugadores.map(j => <button key={j.id} aria-pressed={podio.includes(j.id)}
            disabled={podio.length >= 3 && !podio.includes(j.id)} onClick={() =>
              cambiar({ podio: podio.includes(j.id) ? podio.filter(id => id !== j.id) : [...podio, j.id] })}>
            {podio.includes(j.id) ? (podio.indexOf(j.id)+1) + "º · " : ""}{j.nombre}
          </button>)}
        </div>
      </div>}
    </section>
    <aside className="fv-panel fv-lateral">
      <div className="fv-panel-head"><h2>Marcador</h2><button onClick={abrirTV}>Abrir TV</button></div>
      <Marcador f={f} />
      <button className="fv-premio" onClick={girar}><Ico id="estrella" color /> Sortear premio</button>
      {sorpresa && <p className="fv-sorpresa" role="status">{sorpresa}</p>}
      <h3>Rondas · {f.resultados.length}/{f.retos.length}</h3>
      <ol className="fv-lista">
        {f.retos.map((id,i) => <li key={id} title={retoFiesta(id)?.nombre}
          aria-label={(retoFiesta(id)?.nombre ?? id) + (i < f.resultados.length ? ", completada" : i === f.ronda ? ", actual" : ", pendiente")}
          data-estado={i < f.resultados.length ? "hecho" : i === f.ronda ? "ahora" : "pendiente"}>{i+1}</li>)}
      </ol>
    </aside>
    <footer className="fv-acciones">
      {tab === "marcador" && <button className="fv-volver-reto" onClick={() => setTab("reto")}>Volver al reto</button>}
      <div className="fv-accion-reto">
        {f.fase === "preparar" && <>
          <button onClick={() => cambiar({ orden: sortearFiesta(f.jugadores).map(j => j.id) })}>Sortear enfrentamientos</button>
          <BotonMando b="x" onClick={() => actualizar(iniciarFiesta(f, Date.now()))}>Iniciar reto</BotonMando>
        </>}
        {f.fase === "cuenta" && <span role="status">¡Prepárense!</span>}
        {(f.fase === "jugar" || f.fase === "pausa") && <>
          <button onClick={() => actualizar(terminarRonda(f))}>Terminar ronda</button>
          <BotonMando b="x" onClick={() => actualizar(pausarFiesta(f, Date.now()))}>{f.fase === "pausa" ? "Continuar" : "Pausar"}</BotonMando>
        </>}
        {f.fase === "resultado" && <BotonMando b="x" onClick={() =>
          cambiar({ f: registrarRonda(f, podio), podio: [], orden: [] })}>
          {podio.length ? "Guardar resultado" : "Continuar sin puntos"}
        </BotonMando>}
        {f.fase === "final" && <BotonMando b="x" onClick={otra}>{f.retos.length > 1 ? "Otra copa" : "Otro reto"}</BotonMando>}
      </div>
    </footer>
  </div>;
}
