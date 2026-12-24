import type { RetoFiesta } from "../../content/fiestaVivo";
import { Ico } from "../../ds/Ico";

export const GRUPOS = { vasos: "Vasos y globos", pelotas: "Pelotas", premios: "Premios", reaccion: "Reacción y equipos" };
export const COLORES = ["#ef4855", "#4ddba5", "#4ca9f7", "#ffd33d", "#b997fd", "#ff9952", "#4bd7dd", "#f497d0"];

export function Demo({ reto }: { reto: RetoFiesta }) {
  return <div className={"fv-demo " + reto.demo} aria-hidden="true">
    <div className="fv-mesa" />
    {reto.demo === "rollo" ? <>
      <div className="fv-zonas"><i>1</i><i>2</i><i>3</i></div><span className="fv-rollo" />
    </> : reto.demo === "regalo" ? <div className="fv-regalos">
      {[0, 1, 2].map(i => <i key={i} style={{ background: COLORES[i] }}><Ico id="estrella" /></i>)}
    </div> : <>
      <div className="fv-vasos">
        {Array.from({ length: reto.demo === "torre" ? 6 : reto.demo === "reaccion" ? 1 : 4 }, (_, i) =>
          <i key={i} style={{ background: i % 2 ? "#0ead87" : "#e43951" }} />)}
      </div>
      {reto.demo === "pelota" && <span className="fv-pelota" />}
      {reto.demo === "globo" && <span className="fv-globo" />}
      {reto.demo === "reaccion" && <span className="fv-manos"><Ico id="mano" /><Ico id="mano" /></span>}
    </>}
  </div>;
}
