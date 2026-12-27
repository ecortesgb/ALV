import { useState } from "react";
import { retoFiesta } from "../../content/fiestaVivo";
import { ajustarPuntos, anotarMarca, cambiarForma, enTurno, ganaLado, iniciarFiesta, pausarFiesta, podioTodos, rankingFiesta, repetirTurno, siguienteReto, sinEmpezar, sortearTanda, terminarReto, terminarRonda, type Fiesta, type FormaReto } from "../../engine/fiestaVivo";
import { BotonMando, Ficha, Gatillo } from "../azotea/Mando";
import { Elenco } from "../comun";
import type { Miembro } from "../../servicios/enlace";
import { Ico } from "../../ds/Ico";
import { Marcador, Presentacion, nombreDe, textoMarca } from "./PantallaTV";
import type { EstadoFiesta } from "./persistencia";

const FORMAS: Record<FormaReto, string> = { duelo: "Duelos", turnos: "Por turnos", equipos: "Dos equipos", todos: "Todos a la vez" };

export function Partida({ estado, ahora, cambiar, abrirTV, girar, otra, gente }: {
  estado: EstadoFiesta & { f: Fiesta }; ahora: number;
  cambiar: (c: Partial<EstadoFiesta>) => void; abrirTV: () => void; girar: () => void; otra: () => void; gente: Miembro[];
}) {
  const { f, podio, sorpresa, fraseFinal } = estado, r = retoFiesta(f.retos[f.ronda]!)!, forma = f.tanda.forma, copa = f.retos.length > 1;
  const [tab, setTab] = useState<"reto" | "marcador">("reto"), [corrige, setCorrige] = useState(false), [cuanto, setCuanto] = useState(0);
  const poner = (siguiente: Fiesta) => { setCuanto(0); cambiar({ f: siguiente, podio: [] }); };
  const corre = f.fase === "jugar" || f.fase === "pausa", dos = forma === "duelo" || forma === "equipos";
  const gana = (k: number) => poner(ganaLado(corre ? terminarRonda(f, Date.now()) : f, k));
  const podioFinal = f.fase === "final" ? rankingFiesta(f).slice(0, 3) : [];
  const quien = nombreDe(f, enTurno(f)[0]?.[0] ?? ""), porTiempo = r.mide === "tiempo", marca = porTiempo ? f.tanda.usado : cuanto;
  const empezado = !sinEmpezar(f) && f.fase !== "podio" && f.fase !== "final";
  return <div className="fv-partida" data-mando data-tab={tab}>
    <nav className="fv-tabs" aria-label="Pantallas del reto">
      <button data-b={tab === "reto" ? undefined : "l1"} aria-pressed={tab === "reto"} onClick={() => setTab("reto")}>{tab !== "reto" && <Gatillo b="l1" />}Reto</button>
      <button data-b={tab === "marcador" ? undefined : "r1"} aria-pressed={tab === "marcador"} onClick={() => setTab("marcador")}>{tab !== "marcador" && <Gatillo b="r1" />}Marcador y premios</button>
      <button data-b="sel" onClick={abrirTV}><Ficha b="sel" />TV</button>
    </nav>
    <section className="fv-panel fv-reto">
      {sinEmpezar(f) && r.formas.length > 1 && <div className="fv-formas" data-una="" role="group" aria-label="Cómo se juega">
        {r.formas.map(x => <button key={x} type="button" aria-pressed={forma === x} onClick={() => poner(cambiarForma(f, x))}>{FORMAS[x]}</button>)}
      </div>}
      <Presentacion f={f} ahora={ahora} fraseFinal={fraseFinal} gente={gente} actuado alGanar={dos && (corre || f.fase === "resultado") ? gana : undefined} />
      {podioFinal.length > 0 && <div className="fv-elenco">
        <Elenco gente={podioFinal.map(j => ({ id: "fiesta-" + j.id, figura: gente.find(g => g.nombre === j.nombre)?.figura }))}
          momentos={podioFinal.filter(j => f.puntos[j.id] === f.puntos[podioFinal[0]!.id]).map(j => ({ id: "fiesta-" + j.id, cual: "victoria", n: 1 }))} alto="clamp(72px, 18vh, 150px)" />
      </div>}
      {f.fase === "resultado" && dos && <p className="fv-pregunta" role="status">¿Quién ganó? Tócalo.</p>}
      {f.fase === "resultado" && forma === "turnos" && <div className="fv-marca" role="group" aria-label={`Resultado de ${quien}`}>
        {porTiempo ? <strong>{marca === null ? "Se acabó el tiempo" : textoMarca(marca, r.unidad)}</strong> : <>
          <button type="button" onClick={() => setCuanto(n => Math.max(0, n - 1))} aria-label="Uno menos">−</button>
          <strong>{cuanto} <small>{r.unidad}</small></strong>
          <button type="button" onClick={() => setCuanto(n => Math.min(999, n + 1))} aria-label="Uno más">+</button>
        </>}
      </div>}
      {f.fase === "resultado" && forma === "todos" && <div className="fv-resultados">
        <h3>Toca primer, segundo y tercer lugar</h3>
        <div className="fv-podio">
          {f.jugadores.map(j => <button key={j.id} aria-pressed={podio.includes(j.id)} disabled={podio.length >= 3 && !podio.includes(j.id)}
            onClick={() => cambiar({ podio: podio.includes(j.id) ? podio.filter(id => id !== j.id) : [...podio, j.id] })}>
            {podio.includes(j.id) ? (podio.indexOf(j.id) + 1) + "º · " : ""}{j.nombre}
          </button>)}
        </div>
      </div>}
    </section>
    <aside className="fv-panel fv-lateral">
      <div className="fv-panel-head"><h2>Marcador</h2><button aria-pressed={corrige} onClick={() => setCorrige(x => !x)}>{corrige ? "Listo" : "Corregir"}</button><button data-b="sel" onClick={abrirTV}><Ficha b="sel" />TV</button></div>
      <Marcador f={f} alAjustar={corrige ? (id, n) => cambiar({ f: ajustarPuntos(f, id, n) }) : undefined} />
      <button className="fv-premio" data-b="start" onClick={girar}><Ficha b="start" /><Ico id="estrella" color /> Sortear premio</button>
      {sorpresa && <p className="fv-sorpresa" role="status">{sorpresa}</p>}
      {copa && <ol className="fv-lista" aria-label="Retos de la copa">
        {f.retos.map((id, i) => <li key={id} title={retoFiesta(id)?.nombre}
          aria-label={(retoFiesta(id)?.nombre ?? id) + (i < f.resultados.length ? ", completado" : i === f.ronda ? ", actual" : ", pendiente")}
          data-estado={i < f.resultados.length ? "hecho" : i === f.ronda ? "ahora" : "pendiente"}>{i + 1}</li>)}
      </ol>}
    </aside>
    <footer className="fv-acciones">
      {tab === "marcador" && <button className="fv-volver-reto" onClick={() => setTab("reto")}>Volver al reto</button>}
      <div className="fv-accion-reto">
        {empezado && f.fase === "preparar" && <button data-b="c" onClick={() => poner(terminarReto(f, r.mide))}><Ficha b="c" />Terminar reto</button>}
        {f.fase === "preparar" && <>
          {sinEmpezar(f) && forma !== "todos" && <button data-b="c" onClick={() => poner(sortearTanda(f))}><Ficha b="c" />Sortear {forma === "equipos" ? "equipos" : "orden"}</button>}
          <BotonMando b="x" onClick={() => poner(iniciarFiesta(f, Date.now()))}>¡Empezar!</BotonMando>
        </>}
        {f.fase === "cuenta" && <span role="status">¡Prepárense!</span>}
        {corre && <>
          <button data-b="c" onClick={() => cambiar({ f: pausarFiesta(f, Date.now()) })}><Ficha b="c" />{f.fase === "pausa" ? "Continuar" : "Pausar"}</button>
          <BotonMando b="x" onClick={() => poner(terminarRonda(f, Date.now()))}>{forma === "turnos" ? "¡Terminó!" : "¡Alto!"}</BotonMando>
        </>}
        {f.fase === "resultado" && <>
          <button data-b="c" onClick={() => poner(repetirTurno(f))}><Ficha b="c" />{dos ? "Empate: repetir" : "Repetir"}</button>
          {forma === "turnos" && marca !== null && <button data-b="t" onClick={() => poner(anotarMarca(f, null, r.mide))}><Ficha b="t" />No lo logró</button>}
          {forma === "turnos" && <BotonMando b="x" onClick={() => poner(anotarMarca(f, marca, r.mide))}>{marca === null ? "No lo logró" : "Guardar"}</BotonMando>}
          {forma === "todos" && <BotonMando b="x" onClick={() => poner(podioTodos(f, podio))}>{podio.length ? "Guardar resultado" : "Nadie gana"}</BotonMando>}
        </>}
        {f.fase === "podio" && <BotonMando b="x" onClick={() => poner(siguienteReto(f, retoFiesta(f.retos[f.ronda + 1]!)!.formas[0]!))}>Siguiente reto</BotonMando>}
        {f.fase === "final" && <BotonMando b="x" onClick={otra}>{copa ? "Otra copa" : "Otro reto"}</BotonMando>}
      </div>
    </footer>
  </div>;
}
