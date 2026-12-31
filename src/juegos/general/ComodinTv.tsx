// Animación especial al usar un comodín (Elías, 27 nov, Maestro v1.72): la figura de quien lo usó hace su movimiento
// especial (su poder) y en la TV sale la carta con su nombre. Es de adorno: no cambia puntos ni turnos.
import { Ico } from "../../ds/Ico";
import { useEffect, useRef, useState } from "react";
import { aplicarGestoRemoto, personajeDe } from "../../app/animaciones";
import { arteComodin, brilloComodin } from "../../app/portadas";
import { comodinPorId, rarezaComodin } from "../../content/tienda";
import { BrilloRareza } from "../../pantallas/BrilloRareza";
import { TEXTO_SUERTE } from "../../content/comodinesPartida";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "./texto";
import { destino } from "./SelectorComodines";
import { comodinEnTv } from "../../pantallas/mesaEstado";
import "./comodines.css";

const DURA_MS = 3600;

export function ComodinTv({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const u = v.cartaUsada;
  const clave = u ? `${u.ronda}-${u.n ?? 0}-${u.jugador}-${u.carta}` : "";
  const visto = useRef<string | null>(null);
  const [activo, setActivo] = useState<NonNullable<Publico["cartaUsada"]> | null>(null);
  useEffect(() => {
    // La primera vista (al abrir o recargar la TV) no repite el último comodín.
    if (visto.current === null) { visto.current = clave; return; }
    if (!u || clave === visto.current || u.ronda !== v.ronda) return;
    visto.current = clave;
    const figura = miembros.find(m => m.id === u.jugador)?.figura;
    // Solo en este aparato: la figura hace su especial (no se manda a la sala como gesto del jugador).
    aplicarGestoRemoto(u.jugador, "especial", Math.floor(Date.now() / 100), personajeDe(figura));
    setActivo(u);
    comodinEnTv.poner({ de: u.jugador, a: u.carta === "cuarta-pared" ? undefined : u.a });
    const t = setTimeout(() => { setActivo(null); comodinEnTv.poner(null); }, DURA_MS);
    return () => { clearTimeout(t); setActivo(null); comodinEnTv.poner(null); };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  // Mesero (Maestro v1.74): queda a la vista en la TV hasta que acaba el juego.
  const d = v.fase === "terminada" ? undefined : v.duraderos, reto = d?.reto;
  const mesero = (d?.mesero || d?.regla || d?.anillo || reto) && <div className="cm-tv-tiras">
    {reto && <p className="cm-tv-mesero cm-tv-reto dsp"><span>{comodinPorId(reto.tipo)?.nombre} · {reto.tipo === "penitencia" ? nombreDe(v, reto.para[0]) : "todos"}</span> <b>{reto.texto}</b>
      {reto.tipo !== "kraken" && <small>{reto.para.filter(j => j in reto.hechos).length} de {reto.para.length} ya contestaron en Tácticas</small>}</p>}
    {d?.regla && <p className="cm-tv-mesero dsp">Regla: <b>{destino(v, d.regla.id)}</b></p>}
    {d?.anillo && <p className="cm-tv-mesero dsp">El Anillo Único: <b>{nombreDe(v, d.anillo.de)}</b></p>}
    {d?.mesero && <p className="cm-tv-mesero dsp"><Ico id="vaso" color /> Mesero: <b>{nombreDe(v, d.mesero.jugador)}</b></p>}
  </div>;
  if (!activo) return mesero || null;
  // Pista extra en El impostor sale como «secreto»: nadie sabe qué carta fue.
  const c = activo.carta === "secreto" ? null : comodinPorId(activo.carta);
  const suya = c && arteComodin(c.id), regla = activo.carta === "cuarta-pared";
  const ayuda = activo.carta === "salvavidas" || activo.carta === "mano-amiga";
  return (<>{mesero}
    <div className="cm-tv" role="status" aria-live="polite">
      <div className={"cm-tv-carta" + (suya ? " cm-con-marco br-carta" : "")} data-rareza={c ? rarezaComodin(c) : undefined} data-revelado={suya ? "" : undefined}>
        {suya || c?.arte ? <img decoding="async" src={suya ?? `${import.meta.env.BASE_URL}arte/tienda/${c!.arte}`} alt="" /> : <span className="cm-tv-ico" aria-hidden="true"><Ico id="rayo" color /></span>}
        {c && suya && <BrilloRareza id={c.id} nivel={rarezaComodin(c)} mascara={brilloComodin(c.id)} />}
      </div>
      <p className="cm-tv-texto dsp ol"><b>{nombreDe(v, activo.jugador)}</b> usó {c?.nombre ?? (activo.carta === "secreto" ? "una táctica secreta" : "una táctica")}{activo.a && !regla ? <> {ayuda ? "con" : "contra"} <b>{nombreDe(v, activo.a)}</b></> : null}</p>
      {v.efectos?.bloqueo && v.efectos.bloqueo.de === activo.jugador && <p className="cm-tv-suerte dsp">¡El Campo de fuerza de {nombreDe(v, v.efectos.bloqueo.a)} lo paró!</p>}
      {activo.nota && <p className="cm-tv-suerte dsp">{activo.nota}</p>}
      {activo.carta === "duelo-dados" && v.efectos?.duelo && <p className="cm-tv-suerte dsp">{v.efectos.duelo.dados[0]} contra {v.efectos.duelo.dados[1]}: lo cumple {nombreDe(v, v.efectos.duelo.pierde)}</p>}
      {activo.suerte && <p className="cm-tv-suerte dsp">{TEXTO_SUERTE[activo.suerte]}{activo.suerte === "pasa" && v.efectos?.pasoA ? ` Le toca a ${nombreDe(v, v.efectos.pasoA)}.` : ""}</p>}
    </div>
  </>);
}
