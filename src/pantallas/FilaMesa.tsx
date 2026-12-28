// Los personajes en la TV durante los juegos de mesa (lámina aprobada por Elías, 27 dic 2026): de pie sobre la foto del foro, cada
// quien donde diga acomodo.ts, con su letrero bajo los pies. Desde 9 van en círculos y solo es personaje quien protagoniza.
// Todo sale de la vista pública. La vida de cada figura la decide la TV y no sale a la red.
import { Ico } from "../ds/Ico";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { emitirVidaEscena } from "../app/vidaPerfil";
import { useVidaVarios } from "../app/vidaVarios";
import { tocaExplicar } from "../juegos/general/ComoJugar";
import type { Publico } from "../juegos/general/texto";
import { momentosFisico } from "../juegos/fisico/escenaFisicoDatos";
import { Dado3D, Naipe3D, selFisico } from "../juegos/fisico/herramientas";
import { MAX_CUERPO, acomodo, type Escena } from "./acomodo";
import { Lamina, type MiembroFila } from "./Lamina";
import { GestoFicha } from "./GestoFicha";
import { FOCO_MS, GIRA_MS, asientos, comodinEnTv, conTurnoTv, enTurno, ganadoresRonda, juegaTodos, planoDe, revolver, escalaAjuste, estadoDe, momentosMesa, ordenFila, reaccionesRonda, type EstadoFicha, type PasoRonda, type Turno } from "./mesaEstado";

export type { MiembroFila } from "./Lamina";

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
  const alFrente = (id: string) => (plano === "reto" || plano === "centro" ? id === a || id === de && (plano === "reto" || ids.length > MAX_CUERPO) : plano !== "todos" && plano !== "gira" && !!turno && (id === a || id === de));
  const rol = (id: string) => (lanza ? (id === a ? "Lanza" : id === de ? "Le cae" : "") : plano === "centro" || plano === "reto" && !de ? "" : paso !== "foco" && paso !== "pregunta" || v.fase === "revelada" ? "" : id === turno?.de ? "Pregunta" : id === turno?.a ? (turno.de ? "Responde" : "Le toca") : "");
  // Antes de saber a quién le toca van alrededor de la botella; si contestan todos, en fila bajo la pregunta.
  const escena: Escena = plano === "duelo" || plano === "reto" || plano === "centro" ? plano : plano === "todos" ? (fisico || juegaTodos(v) ? "fila" : "rueda") : plano === "gira" ? "rueda" : fisico && plano === "pregunta" ? "orillas" : de ? "duelo" : "centro";
  const lugares = acomodo(ids, escena, a, de);
  const elige = plano === "gira" && (h === "ruleta" || h === "reloj") && a ? lugares[a] : undefined;
  return (
    <Lamina v={v} miembros={miembros} ids={ids} lugares={lugares} escena={escena} plano={plano} clase={nueva ? " mf-turno" : ""} de={de} a={a} momentos={momentos} alElegir={alElegir} frente={alFrente}
      /* En círculos, a quien le va a tocar se le va cargando su figura mientras gira la botella. */ precarga={[a, de]} cada={(id, i) => {
        const est = estadoDe(v, id, reac), /* no se adelanta a la botella */ estado = paso === "gira" && est === "turno" ? "" : est, r = reac[id];
        return { clase: estado + (elige && elige === lugares[id] ? " elegido" : ""), rol: rol(id), dentro: <>
          {tiro?.dados && <Dado3D valor={tiro.dados[id] ?? 1} anima semilla={v.ronda * 8 + i} retraso={i * 80} />}
          {tiro?.cartas?.[id] && <Naipe3D carta={tiro.cartas[id]!} mini anima retraso={i * 80} />}
          {!tiro && INSIGNIA[estado as EstadoFicha] && <span key={estado + v.ronda} className="ms-insignia" aria-hidden="true"><Ico id={INSIGNIA[estado as EstadoFicha]!} color /></span>}
          {r && r.delta !== 0 && !(nueva && alFrente(id)) && <span className={"ms-delta" + (r.delta < 0 ? " menos" : "")} aria-hidden="true">{r.delta > 0 ? "+" : "−"}{Math.abs(r.delta)}</span>}
          <GestoFicha id={id} />
        </> };
      }}>
      {/* La botella (o la manecilla) gira y se queda apuntando a quien le toca. */}
      {elige && <img key={v.ronda} className={"mf-gira " + (h === "reloj" ? "reloj" : "botella")} src={`${import.meta.env.BASE_URL}arte/ui/configurar/herr-${h === "reloj" ? "reloj" : "botella"}.webp`} alt="" style={{ "--fin": `${Math.round(Math.atan2(elige.x - 640, elige.y + elige.h / 2 - (ids.length > MAX_CUERPO ? 330 : 205)) * 180 / Math.PI)}deg` } as CSSProperties} />}
      {grupos.length > 0 && <div className="mf-grupos">{grupos.map(g => <span key={g.titulo + g.desde} className="mf-grupo"><b>{g.titulo}</b><i>{g.puntos}</i></span>)}</div>}
    </Lamina>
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
