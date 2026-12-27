// Trivia ALV en la TV: pregunta grande, cuatro respuestas y, al revelar, la correcta y quién acertó.
import type { ReactNode } from "react";
import { RelojTurno } from "../general/RelojTurno";
import type { Publico } from "../general/texto";
import { Aciertos, Castigos, Cuenta, Opciones, opcionesTrivia, reveladoTrivia, temaTrivia } from "./comun";

export function TvTrivia({ v, espera }: { v: Publico; /** Quién falta por contestar. */ espera: ReactNode }) {
  const r = reveladoTrivia(v), tema = temaTrivia(v);
  return (
    <div className={"a-tv-escena tr-tv" + (r?.castigos ? " con-castigo" : "")}>
      <div className="tr-cab">
        <div className="tr-pregunta" key={v.ronda}><span className="tr-tema">{tema ? tema.nombre : "Trivia"}</span><p>{v.carta?.texto ?? "Sin preguntas para estos temas"}</p></div>
        <RelojTurno v={v} size="clamp(86px, 17vh, 200px)" />
      </div>
      <Opciones v={v} opciones={opcionesTrivia(v)} correcta={r?.correcta} elegidas={r?.elegidas} />
      {r ? <div className="tr-resultado"><Aciertos v={v} r={r} /><Castigos v={v} r={r} /></div> : <><Cuenta v={v} />{espera}</>}
    </div>
  );
}
