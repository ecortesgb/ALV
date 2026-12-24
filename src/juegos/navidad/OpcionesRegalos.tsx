// Opciones de Robo de regalos en el configurador (Navidad en familia, 22 dic 2026): solo «El primero cambia al final».
import { Ico } from "../../ds/Ico";
import "../impostor/opcionesNave.css";

export function OpcionesRegalos(p: { jugadores: number; primeroCambia: boolean; alPrimeroCambia: (v: boolean) => void }) {
  return (
    <div className="onv">
      <section className="on-bloque on-reglas-b" aria-labelledby="orr-reglas">
        <header className="on-cab"><span id="orr-reglas" className="on-bt dsp">Reglas</span>
          <span className="on-elegida">{Math.max(3, p.jugadores)} regalos</span></header>
        <button type="button" role="switch" aria-checked={p.primeroCambia} className={"on-regla" + (p.primeroCambia ? " si" : "")} onClick={() => p.alPrimeroCambia(!p.primeroCambia)}>
          <span className="on-regla-ico" aria-hidden="true"><Ico id="regalo" color /></span>
          <span className="on-regla-txt"><b className="dsp">El primero cambia al final</b>
            <small>{p.primeroCambia ? "Quien abrió primero puede cambiar el suyo por cualquiera que no esté congelado" : "Termina cuando todos abrieron su regalo"}</small></span>
          <span className="on-sw" aria-hidden="true"><i /></span>
        </button>
      </section>
    </div>
  );
}
