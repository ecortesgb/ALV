// Reglas fijas de Robo de regalos: tres vueltas con dado, de 2 a 14 jugadores.
import { Ico } from "../../ds/Ico";
import "../impostor/opcionesNave.css";

export function OpcionesRegalos(p: { jugadores: number }) {
  return (
    <div className="onv">
      <section className="on-bloque on-reglas-b" aria-labelledby="orr-reglas">
        <header className="on-cab"><span id="orr-reglas" className="on-bt dsp">Reglas</span>
          <span className="on-elegida">{Math.max(2, Math.min(8, p.jugadores))} regalos</span></header>
        <div className="on-regla">
          <span className="on-regla-ico" aria-hidden="true"><Ico id="regalo" color /></span>
          <span className="on-regla-txt"><b className="dsp">Tres vueltas · 2 a 14 jugadores</b>
            <small>Cada quien tira tres veces. Par: elige un regalo del centro o de alguien más. Impar: no toma nada. Al final se quedan con los que juntaron.</small></span>
        </div>
      </section>
    </div>
  );
}
