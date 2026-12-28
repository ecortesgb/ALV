// La pantalla que todos ven en los juegos en persona que llenan el centro: la hoja de Dibújalo y el reto actuado de Globos y
// vasos. Los demás usan el escenario de siempre (fisico/escenario.tsx). Sale en la TV o en el aparato del anfitrión. Todo cabe sin bajar: quién sigue, lo del juego al centro, y los puntos abajo.
import { useEffect, useState } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import type { Momento } from "../../app/figura3d";
import { JUEGOS_NAVIDAD } from "../../content/configurar";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { RISA, type JuegoRisa } from "../../content/risa";
import { Ico } from "../../ds/Ico";
import { Elenco } from "../../pantallas/comun";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { ResultadoHerramienta, selFisico } from "../fisico/herramientas";
import { segundoVista } from "../fisico/flujo";
import { Secreto } from "../fisico/risa";
import { MesaReto } from "./MesaReto";
import { Pizarra } from "./Pizarra";
import "./estudioRisa.css";

export const conEstudioRisa = (v: Pick<Publico, "juegoId" | "motor">) => v.motor === "fisico" && !!RISA[v.juegoId]?.escena;
/** Se lleva completo en la pantalla: los celulares solo mandan botones (salvo quien tiene algo secreto en su turno). */
export const soloEnPantalla = (v: Pick<Publico, "juegoId" | "motor" | "navidad">) => !!v.navidad || v.motor === "fisico" && JUEGOS_NAVIDAD.includes(v.juegoId);
const ACTUA: Momento[] = ["bailar", "saludar", "punto", "bailar"], ADIVINA: Momento[] = ["espera", "saludar", "espera", "punto"];
type Mio = { secreto?: string; respuesta?: string } | undefined;
interface P { v: Publico; r: JuegoRisa; miembros: Miembro[]; yo?: string; mio?: Mio; /** Sin esto (TV) solo se mira. */ enviar?: (valor: unknown) => void; soyAdmin?: boolean }

/** El reto actuado por dos personajes, con sus pasos al lado. */
function Reto({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const reto = RETOS_FIESTA.find(x => x.nombre === v.carta?.texto);
  if (!reto) return <b className="er2-palabra">{v.carta?.texto ?? "Ya no hay retos"}</b>;
  return <div className="er2-reto">
    <MesaReto id={reto.id} gente={miembros.filter(m => v.jugadores.some(j => j.id === m.id))} />
    <div className="er2-pasos"><b className="dsp">{reto.nombre}</b>
      <ol>{reto.pasos.map(p => <li key={p}>{p}</li>)}</ol>
      <p><Ico id="vaso" /> {reto.materiales.join(" · ")}</p><p><Ico id="trofeo" /> {reto.gana}</p><p className="chica"><Ico id="escudo" /> {reto.seguridad}</p></div>
  </div>;
}

export function EstudioRisa({ v, r, miembros, yo, mio, enviar, soyAdmin }: P) {
  const s = selFisico(v), jugando = v.fase === "contestando", ids = v.jugadores.map(j => j.id), turno = r.turno ? v.turnoDe : undefined, otro = r.turno?.segundo ? segundoVista(v) : undefined;
  const miTurno = !!turno && turno === yo, manda = !!enviar && jugando && (soyAdmin || miTurno), abierto = v.fase === "revelada" ? (v.revelado as { oculto?: string } | undefined)?.oculto : s.mostrar;
  const grupo = v.grupos?.find(g => g.jugadores.includes(turno ?? "")), grupos = v.grupos ? [...v.grupos].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })) : null;
  const [cerrando, setCerrando] = useState(false);
  useEffect(() => setCerrando(false), [v.ronda, v.fase]);
  const gente = [turno, otro].filter((x): x is string => !!x);
  // Actúan toda la ronda; al ganar o perder un punto, quien lo hizo lo festeja unos segundos.
  const [paso, setPaso] = useState(0), [recien, setRecien] = useState(false), nUltimo = s.ultimo?.n;
  useEffect(() => { if (!jugando || v.pausada) return; const t = setInterval(() => setPaso(x => x + 1), 2600); return () => clearInterval(t); }, [jugando, v.pausada]);
  useEffect(() => { if (!nUltimo) return; setRecien(true); const t = setTimeout(() => setRecien(false), 3500); return () => clearTimeout(t); }, [nUltimo]);
  const momentos: { id: string; cual: Momento; n: number }[] = !recien && jugando ? gente.map((id, i) => ({ id, cual: (i ? ADIVINA : ACTUA)[paso % 4]!, n: 1000 + paso })) : s.ultimo ? gente.filter(id => id === s.ultimo!.jugador).map(id => ({ id, cual: s.ultimo!.delta > 0 ? "victoria" : "derrota", n: s.ultimo!.n })) : [];
  const dar = (jugador: string, delta: number) => enviar?.({ puntos: { jugador, delta } });
  let centro: JSX.Element;
  if (r.escena === "mesa") centro = <Reto v={v} miembros={miembros} />;
  else centro = <div className="er2-dibujo">
    {miTurno && mio?.secreto && !abierto ? <Secreto key={v.carta?.id} texto={mio.secreto} etiqueta="Tu palabra" /> : abierto ? <b className="er2-era">Era: {abierto}</b> : null}
    <Pizarra clave={v.carta?.id ?? "sin"} dibuja={miTurno && jugando} /></div>;
  const conPiso = gente.length > 0;
  return (
    <section className={"er2" + (enviar ? " mando" : " tv") + (r.escena ? ` con-${r.escena}` : "") + (conPiso ? " con-piso" : "")} aria-label="El juego">
      <div className="er2-quien">
        {grupo && <span className="er2-ficha eq">{grupo.nombre}</span>}
        {gente.map((id, i) => <span key={id} className="er2-ficha" style={varsColor(colorDe(id, ids))}><small>{i ? r.turno!.segundo : r.turno!.rol}</small><b>{nombreDe(v, id)}</b></span>)}
        {!gente.length && <span className="er2-ficha"><b>{grupos ? "Pasa uno por equipo" : "Juegan todos"}</b></span>}
        {(s.vuelta ?? 1) > 1 && <span className="er2-ficha"><small>{r.etiqueta}</small><b>{s.vuelta}</b></span>}
        {s.herr?.tipo === "cronometro" && jugando && <ResultadoHerramienta v={v} miembros={miembros} />}
      </div>
      <div className="er2-centro">{centro}</div>
      {conPiso && <div className="er2-gente" aria-hidden="true"><Elenco gente={gente.map(id => ({ id, figura: miembros.find(m => m.id === id)?.figura }))} momentos={momentos} alto="100%" /></div>}
      {manda && <div className="er2-ctrl" role="group" aria-label="Controles">
        {r.muestra !== "publica" && !abierto && <button type="button" className="fuerte" onClick={() => enviar!({ mostrar: true })}>Decir qué era</button>}
        <button type="button" onClick={() => enviar!({ herramienta: "cronometro", segundos: r.segundos })}><Ico id="crono" /> {r.segundos} s</button>
        <button type="button" onClick={() => enviar!({ otro: true })}>{`Siguiente ${r.etiqueta.toLowerCase()}`}</button>
        {soyAdmin && <button type="button" className="fin" disabled={cerrando} onClick={() => { setCerrando(true); enviar!("listo"); setTimeout(() => setCerrando(false), 4000); }}>{r.turno ? "Terminar turno" : "Terminar ronda"}</button>}
      </div>}
      <ul className={"er2-puntos" + ((grupos ? grupos.length > 2 : ids.length > 4) ? " muchos" : "")} aria-label="Puntos">
        {grupos ? grupos.map(g => { const a = turno && g.jugadores.includes(turno) ? turno : g.jugadores[0]!; return <li key={g.id} className={g === grupo ? "toca" : ""} style={varsColor(colorDe(g.jugadores[0]!, ids))}>
          <span>{grupos.length > 2 ? g.nombre.replace(/^(Los|Las) /i, "") : g.nombre}</span><b>{g.puntos}</b>{enviar && soyAdmin && jugando && <><button type="button" aria-label={`Quitar 1 a ${g.nombre}`} onClick={() => dar(a, -1)}>−1</button><button type="button" className="mas" aria-label={`Dar 1 a ${g.nombre}`} onClick={() => dar(a, 1)}>+1</button></>}</li>; })
        : ids.map(id => <li key={id} className={id === turno ? "toca" : ""} style={varsColor(colorDe(id, ids))}>
          <span>{nombreDe(v, id)}</span><b>{v.puntos[id] ?? 0}</b>{enviar && soyAdmin && jugando && <button type="button" className="mas" aria-label={`Dar 1 a ${nombreDe(v, id)}`} onClick={() => dar(id, 1)}>+1</button>}</li>)}
      </ul>
    </section>
  );
}
