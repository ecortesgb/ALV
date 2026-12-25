// Trivia ALV en la TV: pregunta grande, cuatro respuestas y, al revelar, la correcta y quién acertó.
import type { ReactNode } from "react";
import { RelojTurno } from "../general/RelojTurno";
import type { Publico } from "../general/texto";
import { Aciertos, Castigos, Cuenta, Opciones, opcionesTrivia, reveladoTrivia, temaTrivia } from "./comun";

export function TvTrivia({ v, espera }: { v: Publico; /** Quién falta por contestar. */ espera: ReactNode }) {
  const r = reveladoTrivia(v), tema = temaTrivia(v);
  return (
    <div className={"a-tv-escena tr-tv" + (r?.castigos ? " con-castigo" : "")}>
      <div className="tr-arriba"><span className="dsp ol">{tema ? `${tema.emoji} ${tema.nombre}` : "Trivia ALV"} · Pregunta {v.ronda} de {v.totalRondas}</span><RelojTurno v={v} size="3.4em" /></div>
      <p className="tr-pregunta">{v.carta?.texto ?? "Sin preguntas para estos temas"}</p>
      <Opciones v={v} opciones={opcionesTrivia(v)} correcta={r?.correcta} elegidas={r?.elegidas} />
      {r ? <div className="tr-resultado"><Aciertos v={v} r={r} /><Castigos v={v} r={r} /></div> : <><Cuenta v={v} />{espera}</>}
    </div>
  );
}
