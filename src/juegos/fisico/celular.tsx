// Juego físico en el celular. El administrador (quien tiene el control) da y quita puntos, usa herramientas
// (dados, ruleta, carta, orden, palabra, pregunta y cronómetro),
// cambia el reto sugerido y termina la ronda. Los demás ven el reto, la herramienta y sus puntos.
import { useState, type CSSProperties } from "react";
import { colorDe, varsColor } from "../../app/colorJugador";
import { Burbuja } from "../../pantallas/Identidad";
import { ArteCfg } from "../../pantallas/TarjetasConfig";
import type { Miembro } from "../../servicios/enlace";
import { desenlace, instruccion, nombreDe, resumenDeltas, type Publico } from "../general/texto";
import type { MiVista } from "../general/celular";
import { HERR_FISICO, ResultadoHerramienta, selFisico } from "./herramientas";
import type { HerramientaFisico } from "../../engine/partida";
import { BotonMando } from "../../pantallas/azotea/Mando";
import { useFlujo } from "./escenario";
import { CartaRisa, RelojCiego, RisaCelular, risaDeVista } from "./risa";
import { conEstudioRisa, EstudioRisa } from "../navidad/EstudioRisa";
import { AvisoCastigo } from "./AvisoCastigo";
import "./fisico.css";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;
const PASOS = [-1, 1, 2, 3];
const TIEMPOS = [30, 60, 120];

/** `escenario`: este aparato es la pantalla que todos ven (no hay TV). */
export function CelularFisico({ v, mi, miembros, mandar, escenario, presentar }: { /** Hay una pantalla donde se ve todo: aquí solo va lo secreto y los botones. */ presentar?: unknown; v: Publico; mi: MiVista; miembros: Miembro[]; mandar: Mandar; escenario?: boolean }) {
  const yo = mi.yo;
  const soyAdmin = v.esperados.includes(yo);
  const ids = v.jugadores.map(j => j.id);
  const s = selFisico(v);
  const [cerrando, setCerrando] = useState(false);
  const enviar = (valor: unknown) => mandar("contestar", { valor });
  const figura = (id: string) => miembros.find(m => m.id === id)?.figura;

  const r = risaDeVista(v);
  const tiempos = r ? [...new Set([Math.max(5, r.segundos), 30, 60])] : TIEMPOS;
  const reto = r ? <RisaCelular v={v} r={r} yo={yo} mio={mi.mio as { secreto?: string; respuesta?: string } | undefined} soyAdmin={soyAdmin} mandar={mandar} /> : (
    <div className="fi-reto">
      <span className="fi-kick">Reto sugerido</span>
      <b className="fi-reto-t">{v.carta?.texto ?? "Inventen el reto de esta ronda"}</b>
      {v.carta?.tipo && <p>{v.carta.tipo}</p>}
      {soyAdmin && v.fase === "contestando" && <button type="button" className="fi-chip" onClick={() => void enviar({ otro: true })}>Otro reto</button>}
    </div>
  );

  if (escenario && r && conEstudioRisa(v) && !s.castigo) return <EstudioRisa v={v} r={r} miembros={miembros} yo={yo} mio={mi.mio as { secreto?: string } | undefined} soyAdmin={soyAdmin} enviar={x => void enviar(x)} />;
  const cas = s.castigo, { pasos, manda } = useFlujo(v, soyAdmin && presentar ? enviar : undefined);
  // La persona castigada decide aunque no sea administradora ni tenga el turno (y aunque la ronda ya esté revelada).
  const pregunta = cas && cas.estado === "pregunta" && cas.jugador === yo ? (
    <div className="fi-pregunta" role="alertdialog" aria-label="Permiso para el castigo">
      <span className="fi-kick">Castigo para ti</span>
      <p className="fi-pregunta-t">{cas.texto}</p>
      <p className="fi-pregunta-q">¿Aceptas?</p>
      <div className="fi-pregunta-op">
        <button type="button" className="fi-si" onClick={() => void enviar({ consiento: true })}>Sí, va</button>
        <button type="button" className="fi-no" onClick={() => void enviar({ consiento: false })}>No, otro sin contacto</button>
      </div>
    </div>
  ) : null;
  const castigo = pregunta ?? <AvisoCastigo v={v} />;
  // El anfitrión espera la respuesta y puede cambiarlo él mismo a uno sin contacto.
  const esperando = soyAdmin && cas && cas.estado === "pregunta" && cas.jugador !== yo ? (
    <div className="fi-pregunta" role="status">
      <p className="fi-pregunta-q">Esperando a {nombreDe(v, cas.jugador)}</p>
      <button type="button" className="fi-chip" onClick={() => void enviar({ castigo: cas.jugador, sinContacto: true })}>Cambiar a uno sin contacto</button>
    </div>
  ) : null;

  if (v.fase === "revelada") {
    const d = desenlace(v);
    return (
      <section className="fi fi-cel a-entra">
        {castigo}
        <span className="fi-kick">Resultado de la ronda {v.ronda}</span>
        <b className="fi-titular">{d.titular}</b>
        {d.detalle && <p className="fi-detalle">{d.detalle}</p>}
        <p className="fi-nota">Llevas {v.puntos[yo] ?? 0} {(v.puntos[yo] ?? 0) === 1 ? "punto" : "puntos"}.{soyAdmin ? " Toca el botón de abajo para seguir." : ""}</p>
      </section>
    );
  }
  if (v.pausada) return <section className="fi fi-cel"><b className="fi-titular">En pausa</b><p className="fi-nota">El administrador detuvo la partida un momento.</p></section>;

  if (!soyAdmin) {
    const mio = s.deltas[yo] ?? 0;
    return (
      <section className="fi fi-cel a-entra">
        {castigo}
        <span className="fi-kick">{instruccion(v)}</span>
        {reto}
        <ResultadoHerramienta v={v} miembros={miembros} />
        <div className="fi-mio">
          <span>Tus puntos</span><b>{v.puntos[yo] ?? 0}</b>
          {mio !== 0 && <i className={mio > 0 ? "sube" : "baja"}>{mio > 0 ? "+" : "−"}{Math.abs(mio)} esta ronda</i>}
        </div>
      </section>
    );
  }

  if (presentar && r && !conEstudioRisa(v)) return (
    <section className="fi fi-cel ff-cel a-entra">
      {castigo}
      {r.muestra === "reloj" ? <><span className="fi-kick">{v.carta?.texto}</span><RelojCiego v={v} yo={yo} mandar={mandar} /></> : <>
        {v.turnoDe === yo && r.turno && <b className="fi-titular ri-tuyo">Te toca: {r.turno.rol.toLowerCase()}</b>}
        <CartaRisa v={v} r={r} mio={mi.mio as { secreto?: string; respuesta?: string } | undefined} />
        <ResultadoHerramienta v={v} miembros={miembros} />
        {pasos.map(p => <BotonMando key={p.b} b={p.b} grande={p.b === "x"} onClick={() => void manda(p.manda)}>{p.texto}</BotonMando>)}</>}
    </section>
  );

  // Administrador: herramientas, puntos por jugador (o por grupo) y terminar la ronda.
  const Fila = ({ id }: { id: string }) => {
    const c = colorDe(id, ids), d = s.deltas[id] ?? 0;
    return (
      <li className="fi-fila" style={varsColor(c)}>
        <Burbuja p={{ id, nombre: nombreDe(v, id), figura: figura(id), color: c }} tamano={40} />
        <span className="fi-nom">{nombreDe(v, id)}<small>{v.puntos[id] ?? 0} pts{d !== 0 && <i className={d > 0 ? "sube" : "baja"}> {d > 0 ? "+" : "−"}{Math.abs(d)}</i>}</small></span>
        <span className="fi-pasos">{PASOS.map(x => (
          <button key={x} type="button" className={"fi-paso" + (x < 0 ? " menos" : "")} onClick={() => void enviar({ puntos: { jugador: id, delta: x } })} aria-label={`${x > 0 ? "Dar" : "Quitar"} ${Math.abs(x)} a ${nombreDe(v, id)}`}>{x > 0 ? `+${x}` : `−${-x}`}</button>
        ))}</span>
        {r && <button type="button" className="fi-castigar" disabled={cas?.estado === "pregunta"} onClick={() => void enviar({ castigo: id })} aria-label={`Poner castigo a ${nombreDe(v, id)}`}>Castigo</button>}
      </li>
    );
  };
  // Orden fijo (A, B… o p1, p2…): si se ordenaran por puntos, los botones saltarían mientras el administrador toca.
  const grupos = v.grupos?.length ? [...v.grupos].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })) : null;
  const herramienta = (tipo: HerramientaFisico, segundos?: number) => void enviar({ herramienta: tipo, ...(segundos ? { segundos } : {}) });
  const resumen = resumenDeltas(v, s.deltas);
  return (
    <section className="fi fi-cel fi-admin a-entra">
      <span className="fi-kick">Ronda {v.ronda} de {v.totalRondas} · tú das los puntos</span>
      {castigo}
      {esperando}
      {reto}
      <div className="fi-herrs" role="group" aria-label="Herramientas">
        {(["dados", "ruleta", "carta", "orden", "palabra", "pregunta"] as const).map(t => (
          <button key={t} type="button" className="fi-herr" onClick={() => herramienta(t)}><ArteCfg nombre={HERR_FISICO[t].icono} className="fi-herr-ico" /><span>{HERR_FISICO[t].nombre}</span></button>
        ))}
        <div className="fi-herr fi-herr-crono"><ArteCfg nombre="herr-tiempo" className="fi-herr-ico" /><span className="fi-crono-ops">{tiempos.map(t => (
          <button key={t} type="button" onClick={() => herramienta("cronometro", t)} aria-label={`Cronómetro de ${t} segundos`}>{t < 60 ? `${t} s` : `${t / 60} min`}</button>
        ))}</span></div>
      </div>
      <ResultadoHerramienta v={v} miembros={miembros} />
      {grupos ? grupos.map(g => (
        <div key={g.id} className="fi-grupo" style={{ "--n": g.jugadores.length } as CSSProperties}>
          <div className="fi-grupo-cab"><b>{g.nombre}</b><span>{g.puntos} pts</span>
            <button type="button" className="fi-chip" onClick={() => { for (const j of g.jugadores) void enviar({ puntos: { jugador: j, delta: 1 } }); }}>+1 a cada quien</button></div>
          <ul className="fi-lista">{g.jugadores.map(id => <Fila key={id} id={id} />)}</ul>
        </div>
      )) : <ul className="fi-lista">{ids.map(id => <Fila key={id} id={id} />)}</ul>}
      <button type="button" className="fi-terminar" disabled={cerrando} onClick={async () => { setCerrando(true); if (!(await enviar("listo"))) setCerrando(false); }}>
        <b>{cerrando ? "Cerrando…" : "Terminar ronda"}</b><small>{resumen || "Nadie lleva puntos en esta ronda"}</small>
      </button>
    </section>
  );
}
