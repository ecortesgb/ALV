// La verdadera en la TV: el dato grande, luego las opciones sin decir de quién son y, al revelar, la verdadera y las trampas.
import type { ReactNode } from "react";
import type { Publico } from "../general/texto";
import { Dato, opcionesVerdadera, OpcionesVotar, reveladoVerdadera, Revelacion, temaVerdadera } from "./comun";

export function TvVerdadera({ v, espera }: { v: Publico; /** Quién falta por contestar. */ espera: ReactNode }) {
  const opciones = opcionesVerdadera(v), r = reveladoVerdadera(v), tema = temaVerdadera(v);
  return (
    <div className="a-tv-escena vd-tv">
      <div className="vd-arriba"><span className="dsp ol">{tema ? `${tema.emoji} ${tema.nombre}` : "La verdadera"} · Dato {v.ronda} de {v.totalRondas}</span></div>
      <Dato v={v} />
      {r ? <Revelacion v={v} r={r} />
        : opciones ? <><p className="dsp ol vd-aviso">¿Cuál es la verdadera? Voten en su celular</p><OpcionesVotar opciones={opciones} />{espera}</>
          : <><p className="dsp ol vd-aviso">Inventen una respuesta falsa en su celular</p>{espera}</>}
    </div>
  );
}
