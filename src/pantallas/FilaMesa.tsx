// Los personajes en la TV durante los juegos de mesa (lámina aprobada por Elías, 27 dic 2026): de pie sobre la foto del foro, cada
// quien donde diga acomodo.ts, con su letrero bajo los pies. Desde 9 van en círculos y solo es personaje quien protagoniza.
// Todo sale de la vista pública. La vida de cada figura la decide la TV y no sale a la red.
import { Ico } from "../ds/Ico";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { colorDe, varsColor } from "../app/colorJugador";
import { Escena3D, enEscena, type EnEscena } from "../app/figura3d";
import { emitirVidaEscena } from "../app/vidaPerfil";
import { useVidaVarios } from "../app/vidaVarios";
import type { FiguraV2 } from "../content/personaje";
import { tocaExplicar } from "../juegos/general/ComoJugar";
import type { Publico } from "../juegos/general/texto";
import { momentosFisico } from "../juegos/fisico/escenaFisicoDatos";
import { Dado3D, Naipe3D, selFisico } from "../juegos/fisico/herramientas";
import { MAX_CUERPO, acomodo, piesDe, type Escena } from "./acomodo";
import { FichaJugador } from "./lobby/Ficha";
import { NombreJugador } from "./comun";
import { GestoFicha } from "./GestoFicha";
import { FOCO_MS, GIRA_MS, asientos, comodinEnTv, conTurnoTv, enTurno, ganadoresRonda, juegaTodos, planoDe, revolver, escalaAjuste, estadoDe, momentosMesa, ordenFila, reaccionesRonda, type EstadoFicha, type PasoRonda, type Turno } from "./mesaEstado";

export interface MiembroFila { id: string; figura?: FiguraV2 | null }

/** Solo lo que sirve para jugar: quién ya contestó y quién está fuera. Sin caritas (Elías, 27 dic 2026). */
export const INSIGNIA: Partial<Record<EstadoFicha, "si" | "no">> = { listo: "si", fuera: "no" };

/** En qué va la ronda para la cámara. La TV que se abre a media ronda no repite el giro. */
export function usePaso(v: Publico): { paso: PasoRonda; turno: Turno | null } {
  const turno = enTurno(v), clave = turno ? `${v.juegoId}|${v.ronda}|${turno.herramienta}|${turno.de ?? ""}|${turno.a}` : "";
  const gira = !!turno && turno.herramienta !== "orden", abierta = v.fase === "contestando" && !tocaExplicar(v), activa = !!turno && abierta;
  const [et, setEt] = useState<{ c: string; p: PasoRonda } | null>(() => (v.contestaron.length || v.verdadReto && v.verdadReto.etapa !== "elegir" ? { c: clave, p: "pregunta" } : null));
  useEffect(() => {
    if (!activa || et?.c === clave) return;
    setEt({ c: clave, p: gira ? "gira" : "foco" });
    const a = gira ? setTimeout(() => setEt({ c: clave, p: "foco" }), GIRA_MS) : 0, b = setTimeout(() => setEt({ c: clave, p: "pregunta" }), (gira ? GIRA_MS : 0) + FOCO_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [activa, clave]); // eslint-disable-line react-hooks/exhaustive-deps
  if (v.fase === "revelada") {
    if (turno) return { paso: "pregunta", turno };
    // Ganaron uno o dos: pasan al frente.
    const g = ganadoresRonda(v);
    return g.length === 1 || g.length === 2 && v.jugadores.length > 2 ? { paso: "pregunta", turno: { herramienta: "orden", a: g[0]!, de: g[1] } } : { paso: "todos", turno: null };
  }
  return { paso: !activa ? "todos" : et?.c === clave ? et.p : gira ? "gira" : "foco", turno };
}

export function FilaMesa({ v, miembros, alElegir, paso, turno }: { v: Publico; miembros: MiembroFila[]; paso: PasoRonda; turno: Turno | null; /** Cada personaje es un botón (dar puntos en los juegos físicos). */ alElegir?: (id: string) => void }) {
  const todos = v.jugadores.map(j => j.id);
  const giro = useSyncExternalStore(asientos.oir, asientos.leer), fila = ordenFila(v), { grupos } = fila, ids = grupos.length ? fila.ids : revolver(fila.ids, giro); // por equipos cada quien se queda con los suyos
  const figuraDe = (id: string) => miembros.find(m => m.id === id)?.figura ?? null;
  // En los físicos los puntos llegan a media ronda: se festejan al momento.
  const fisico = v.motor === "fisico", reac = reaccionesRonda(v);
  if (fisico && v.fase === "contestando") for (const [id, delta] of Object.entries(selFisico(v).deltas)) if (delta) reac[id] = { tipo: delta > 0 ? "festeja" : "lamenta", delta };
  // Lo que ya había pasado cuando se abrió la TV (recargar a media ronda) no se vuelve a festejar ni a saludar.
  const mom = fisico ? momentosFisico(v) : momentosMesa(v, reac);
  const viejos = useRef<Set<string> | null>(null);
  if (viejos.current === null) viejos.current = new Set(mom.map(m => `${m.id}:${m.cual}:${m.n}`));
  const momentos = mom.filter(m => !viejos.current!.has(`${m.id}:${m.cual}:${m.n}`));
  useVidaVarios({ activo: true, contexto: "mesa", jugadores: ids.map(id => ({ id, figura: figuraDe(id) })), emitir: emitirVidaEscena });
  const h = turno?.herramienta, tiro = paso === "gira" ? turno?.tiro : undefined;
  // Pantalla de turno: con un comodín en la tele, pasan al frente quien lo lanza y a quien le cae.
  const nueva = conTurnoTv(v), usado = useSyncExternalStore(comodinEnTv.oir, comodinEnTv.leer), lanza = nueva && paso === "pregunta" ? usado : null;
  const plano = lanza ? (lanza.a ? "duelo" : "reto") : planoDe(v, paso), a = lanza ? lanza.de : turno?.a, de = lanza ? lanza.a : turno?.de;
  const alFrente = (id: string) => (plano === "reto" || plano === "centro" ? id === a : plano !== "todos" && plano !== "gira" && !!turno && (id === a || id === de));
  const rol = (id: string) => (lanza ? (id === a ? "Lanza" : id === de ? "Le cae" : "") : plano === "reto" || plano === "centro" ? "" : paso !== "foco" && paso !== "pregunta" || v.fase === "revelada" ? "" : id === turno?.de ? "Pregunta" : id === turno?.a ? (turno.de ? "Responde" : "Le toca") : "");
  // Antes de saber a quién le toca van alrededor de la botella; si contestan todos, en fila bajo la pregunta.
  const escena: Escena = plano === "duelo" || plano === "reto" || plano === "centro" ? plano : plano === "todos" ? (fisico || juegaTodos(v) ? "fila" : "rueda") : plano === "gira" ? "rueda" : fisico && plano === "pregunta" ? "orillas" : de ? "duelo" : "centro";
  const lugares = acomodo(ids, escena, a, de), cuerpos = ids.filter(id => lugares[id] && !lugares[id].cir);
  // En círculos, a quien le va a tocar se le va cargando su figura mientras gira la botella.
  const figuras: EnEscena[] = ids.filter(id => cuerpos.includes(id) || id === a || id === de).map(id => ({ ...enEscena(id, figuraDe(id)), color: colorDe(id, todos)?.base, columna: ids.indexOf(id) }));
  const alto = typeof innerHeight === "number" ? innerHeight / 720 : 1, elige = plano === "gira" && (h === "ruleta" || h === "reloj") && a ? lugares[a] : undefined;
  return (
    <section className={`mf ${plano} e-${escena}` + (nueva ? " mf-turno" : "") + (ids.length > MAX_CUERPO ? " en-circulos" : "")} aria-label="Jugadores">
      <Escena3D modo="ronda" figuras={figuras} columnas={ids.length} momentos={momentos} vida="mesa" className="mf-3d" fiesta={Object.values(v.puntos).reduce((s, n) => s + n, 0)}
        ronda={{ etapa: plano, centro: "nada", de, a, lugares: Object.fromEntries(cuerpos.map(id => { const l = lugares[id]!; return [id, [l.x / 1280, piesDe(l) / 720, l.h / 720, l.atras ? 1 : 0]]; })) }} />
      {/* La botella (o la manecilla) gira y se queda apuntando a quien le toca. */}
      {elige && <img key={v.ronda} className={"mf-gira " + (h === "reloj" ? "reloj" : "botella")} src={`${import.meta.env.BASE_URL}arte/ui/configurar/herr-${h === "reloj" ? "reloj" : "botella"}.webp`} alt="" style={{ "--fin": `${Math.round(Math.atan2(elige.x - 640, elige.y + elige.h / 2 - (ids.length > MAX_CUERPO ? 330 : 205)) * 180 / Math.PI)}deg` } as CSSProperties} />}
      {grupos.length > 0 && <div className="mf-grupos">{grupos.map(g => <span key={g.titulo + g.desde} className="mf-grupo"><b>{g.titulo}</b><i>{g.puntos}</i></span>)}</div>}
      <ul className="mf-rot">
        {ids.map((id, i) => {
          const l = lugares[id]; if (!l) return null;
          const est = estadoDe(v, id, reac), /* no se adelanta a la botella */ estado = paso === "gira" && est === "turno" ? "" : est, r = reac[id], frente = alFrente(id);
          const nombre = v.jugadores.find(j => j.id === id)?.nombre ?? "";
          return (
            <li key={id} className={"mf-j" + (estado ? " " + estado : "") + (frente ? " frente" : "") + (l.cir ? " cir" : "") + (l.atras ? " atras" : "") + (elige === l ? " elegido" : "")} style={{ ...varsColor(colorDe(id, todos)), left: `${l.x / 12.8}%`, bottom: `${l.y / 7.2}%`, "--n": `${(l.n / 7.2).toFixed(2)}vh`, "--h": `${(l.h / 7.2).toFixed(2)}vh` } as CSSProperties} aria-label={`${nombre}: ${v.puntos[id] ?? 0} puntos`}>
              {alElegir && <button type="button" className="mf-toca" aria-label={`Puntos de ${nombre}`} onClick={() => alElegir(id)} />}
              {rol(id) && <span className="mf-rol">{rol(id)}</span>}
              <span className="mf-cuerpo">
                {l.cir && <FichaJugador id={id} figura={figuraDe(id)} nombre={nombre} color={colorDe(id, todos)} tamano={Math.round(l.h * alto)} soloCara />}
                {tiro?.dados && <Dado3D valor={tiro.dados[id] ?? 1} anima semilla={v.ronda * 8 + i} retraso={i * 80} />}
                {tiro?.cartas?.[id] && <Naipe3D carta={tiro.cartas[id]!} mini anima retraso={i * 80} />}
                {!tiro && INSIGNIA[estado as EstadoFicha] && <span key={estado + v.ronda} className="ms-insignia" aria-hidden="true"><Ico id={INSIGNIA[estado as EstadoFicha]!} color /></span>}
                {r && r.delta !== 0 && !(nueva && frente) && <span className={"ms-delta" + (r.delta < 0 ? " menos" : "")} aria-hidden="true">{r.delta > 0 ? "+" : "−"}{Math.abs(r.delta)}</span>}
                <GestoFicha id={id} />
              </span>
              <span className="mf-nom"><NombreJugador nombre={nombre} figura={figuraDe(id)} /><b className="mf-pts">{v.puntos[id] ?? 0}</b></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Lo del juego, arriba de la fila: si no cabe (mucho texto, 8 opciones), se encoge lo justo en vez de bajar sobre los
 *  nombres. Se mide con lo que ocupa sin encoger, así que encoger no vuelve a disparar la medida. */
export function CentroAjustado({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), dentro = useRef<HTMLDivElement>(null);
  const [esc, setEsc] = useState(1);
  useLayoutEffect(() => {
    const c = caja.current, d = dentro.current;
    if (!c || !d || typeof ResizeObserver === "undefined") return;
    const medir = () => setEsc(escalaAjuste(c.clientHeight, d.scrollHeight));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c); ro.observe(d);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="ms-centro" ref={caja}>
      <div className="ms-ajuste" ref={dentro} style={esc < 1 ? { transform: `scale(${esc.toFixed(3)})` } : undefined}>{children}</div>
    </div>
  );
}
