// Jeopardy navideño en la TV y en el celular. Desde el 24 dic 2026 es un programa de concursos: Don ALVur de anfitrión, una
// familia de cada lado y el tablero al centro. Él comenta con sus frases grabadas;
// quien lleva el juego toca la casilla y marca quién acertó o falló (los demás pueden robar). La respuesta va tapada.
import { useEffect, useRef, useState } from "react";
import { Ico } from "../../ds/Ico";
import { BotonMando } from "../../pantallas/azotea/Mando";
import { colorDe, varsColor } from "../../app/colorJugador";
import type { Momento } from "../../app/figura3d";
import { useNarrador } from "../../app/narrador";
import { callarVoz, decirVoz } from "../../app/vozNarrador";
import { fraseJeopardy, type HechoJeopardy } from "../../content/jeopardyDon";
import { lugaresJeopardy, type EstadoJeopardy } from "../../engine/navidad/jeopardy";
import { Elenco } from "../../pantallas/comun";
import { tocaExplicar } from "../general/ComoJugar";
import { DonFigura } from "./DonFigura";
import type { Miembro } from "../../servicios/enlace";
import type { MiVista } from "../general/celular";
import type { Publico } from "../general/texto";
import type { Controlar } from "./navidad";
import "./navidad.css";
import "./estudio.css";

const nombreP = (t: EstadoJeopardy, id: string | null | undefined) => t.participantes.find(p => p.id === id)?.nombre ?? "Nadie";

/** Marcador: participantes con sus puntos; quien elige, marcado. */
function Marcador({ t }: { t: EstadoJeopardy }) {
  const eligiendo = t.etapa.e === "elegir" ? t.participantes[t.turno]?.id : undefined;
  return (
    <ul className="nv-marcador" aria-label="Puntos">
      {t.participantes.map(p => <li key={p.id} className={p.id === eligiendo ? "elige" : ""}>
        <span className="dsp">{p.nombre}</span><b>{t.puntos[p.id] ?? 0}</b></li>)}
    </ul>
  );
}

/** El tablero de 5×5. Con `alElegir`, las casillas libres son botones. */
function Tablero({ t, alElegir }: { t: EstadoJeopardy; alElegir?: (i: number) => void }) {
  return (
    <div className="nv-tablero" data-equipo={alElegir ? "" : undefined} role="grid" aria-label="Tablero" style={{ gridTemplateColumns: `repeat(${t.categorias.length}, minmax(0, 1fr))` }}>
      {t.categorias.map(c => <span key={c} className="nv-cat dsp" role="columnheader">{c}</span>)}
      {[0, 1, 2, 3, 4].flatMap(fila => t.categorias.map(c => {
        const i = t.casillas.findIndex(x => x.categoria === c && x.valor === (fila + 1) * 100);
        const cas = t.casillas[i];
        if (!cas) return <span key={`${c}-${fila}`} className="nv-cas usada" />;
        return alElegir && !cas.usada
          ? <button key={cas.id} type="button" className="nv-cas dsp" onClick={() => alElegir(i)}>{cas.valor}</button>
          : <span key={cas.id} className={"nv-cas dsp" + (cas.usada ? " usada" : "")}>{cas.usada ? "" : cas.valor}</span>;
      }))}
    </div>
  );
}

/** La pregunta abierta o ya contestada (con la respuesta). */
function Pregunta({ t, grande }: { t: EstadoJeopardy; grande?: boolean }) {
  const et = t.etapa;
  if (et.e !== "pregunta" && et.e !== "visto") return null;
  const cas = t.casillas[et.casilla]!;
  return (
    <div className={"nv-pregunta" + (grande ? " grande" : "")}>
      <span className="nv-cab dsp">{cas.categoria} · {cas.valor}</span>
      <p className="nv-texto dsp">{cas.pregunta}</p>
      {et.e === "visto" && <p className="nv-resultado dsp" role="status">{et.acerto ? `¡Punto para ${nombreP(t, et.acerto)}! +${cas.valor}` : "Nadie acertó"}</p>}
      {et.e === "visto" && et.respuesta && <p className="nv-respuesta">Respuesta: <b>{et.respuesta}</b></p>}
    </div>
  );
}

const linea = (t: EstadoJeopardy) =>
  t.etapa.e === "elegir" ? `Turno de ${nombreP(t, t.participantes[t.turno]?.id)}: ¡escojan casilla!` : t.etapa.e === "final" ? "¡Se acabó el tablero!" : "";

/** Lo que dice Don ALVur al acertar, al fallar y al final. Solo su voz grabada, nunca la del navegador (Elías, 24 dic). `suena`: solo en la pantalla que todos ven. */
function useDon(t: EstadoJeopardy, suena: boolean) {
  const tono = useNarrador(), [dice, setDice] = useState<string | null>(null), ultima = useRef("");
  const et = t.etapa, cas = et.e === "pregunta" || et.e === "visto" ? t.casillas[et.casilla] : undefined;
  const fallos = et.e === "pregunta" ? et.fallaron?.length ?? 0 : 0;
  const clave = `${et.e}|${cas?.id ?? ""}|${fallos}|${et.e === "visto" ? et.acerto ?? "-" : ""}`;
  useEffect(() => {
    const hecho: HechoJeopardy | null = et.e === "visto" ? (et.acerto ? "acierto" : "nadie") : fallos ? "fallo" : et.e === "final" ? "final" : null;
    if (tono === "apagado") { setDice(null); return; }
    const g = hecho ? fraseJeopardy(hecho, tono, ultima.current) : null;
    if (g) ultima.current = g.v;
    setDice(g?.t ?? null);
    if (!suena) return;
    // Con una pequeña espera: en desarrollo React monta dos veces y así solo suena la que se queda.
    const r = setTimeout(() => { if (g) decirVoz(g.v, g.d); }, 80);
    return () => clearTimeout(r);
  }, [clave, tono, suena]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => callarVoz(), []);
  return tono === "apagado" ? null : dice;
}

/** La familia de un lado del estudio: su letrero con puntos y sus personajes parados. */
function Familia({ t, v, miembros, quienes, lado }: { t: EstadoJeopardy; v: Publico; miembros: Miembro[]; quienes: EstadoJeopardy["participantes"]; lado: "izq" | "der" }) {
  const et = t.etapa, ids = v.jugadores.map(j => j.id), usadas = t.casillas.filter(c => c.usada).length;
  const genteDe = (id: string) => v.grupos?.find(g => g.id === id)?.jugadores ?? [id];
  const gente = quienes.flatMap(p => genteDe(p.id).map(id => ({ id, de: p.id })));
  const fallaron = et.e === "pregunta" ? et.fallaron ?? [] : [];
  const momentos: { id: string; cual: Momento; n: number }[] = gente.flatMap(g => { const cual: Momento | null = et.e === "visto" && et.acerto === g.de ? "victoria" : fallaron.includes(g.de) ? "derrota" : null; return cual ? [{ id: g.id, cual, n: usadas + 1 }] : []; });
  const eligiendo = et.e === "elegir" ? t.participantes[t.turno]?.id : undefined;
  return (
    <div className={"je-familia " + lado}>
      <ul className="je-letreros">
        {quienes.map(p => <li key={p.id} style={quienes.length > 1 || genteDe(p.id)[0] === p.id ? varsColor(colorDe(p.id, ids)) : undefined}
          className={(p.id === eligiendo ? "elige " : "") + (fallaron.includes(p.id) ? "fallo " : "") + (et.e === "visto" && et.acerto === p.id ? "acerto" : "")}>
          <span>{p.nombre}</span><b>{t.puntos[p.id] ?? 0}</b></li>)}
      </ul>
      {gente.length > 0 && <div className="je-gente" aria-hidden="true"><Elenco gente={gente.map(g => ({ id: g.id, figura: miembros.find(m => m.id === g.id)?.figura }))} momentos={momentos} alto="100%" /></div>}
    </div>
  );
}

/** Los botones de quien lleva el juego con la pregunta abierta: a quién le toca, si acertó o falló, y la respuesta tapada. */
function Jueces({ t, respuesta, controlar }: { t: EstadoJeopardy; respuesta?: string; controlar: Controlar }) {
  const et = t.etapa, [ver, setVer] = useState(false);
  if (et.e !== "pregunta") return null;
  const fallaron = et.fallaron ?? [];
  return (
    <div className="je-jueces">
      <ul className={t.participantes.length > 4 ? "muchos" : ""}>
        {t.participantes.map(p => { const f = fallaron.includes(p.id); return <li key={p.id} className={f ? "fallo" : ""}>
          <span>{p.nombre}</span>
          <button type="button" className="si" disabled={f} aria-label={`${p.nombre} acertó`} onClick={() => controlar("navidad-acerto", { quien: p.id })}><Ico id="si" /></button>
          <button type="button" className="no" disabled={f} aria-label={`${p.nombre} falló`} onClick={() => controlar("navidad-fallo", { quien: p.id })}><Ico id="no" /></button></li>; })}
      </ul>
      <div className="je-extra">
        <button type="button" aria-expanded={ver} onClick={() => setVer(x => !x)}>{ver && respuesta ? respuesta : "Ver respuesta"}</button>
        <button type="button" onClick={() => controlar("navidad-nadie")}>Nadie supo</button>
      </div>
    </div>
  );
}

/** ¿Cabe el estudio con las dos familias? En celular va la versión corta, sin figuras. */
function useAmplio(): boolean {
  const q = "(min-width: 900px) and (min-height: 560px)";
  const [si, setSi] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => setSi(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return si;
}

/** El estudio: tablero o pregunta al centro, Don ALVur de anfitrión y una familia de cada lado. */
function Estudio({ v, miembros, suena, respuesta, controlar }: { v: Publico; miembros: Miembro[]; suena: boolean; respuesta?: string; controlar?: Controlar }) {
  const t = v.navidad as EstadoJeopardy, et = t.etapa, dice = useDon(t, suena), amplio = useAmplio();
  const mitad = Math.ceil(t.participantes.length / 2), abierta = et.e === "pregunta" || et.e === "visto", fallos = et.e === "pregunta" ? et.fallaron?.length ?? 0 : 0;
  const usadas = t.casillas.filter(c => c.usada).length;
  const linea2 = et.e === "elegir" ? `Turno de ${nombreP(t, t.participantes[t.turno]?.id)}: ¡escojan casilla!` : et.e === "final" ? "¡Se acabó el tablero!" : et.e === "pregunta" ? (fallos ? "¿Quién se la roba?" : "¿Quién contesta?") : "";
  return (
    <section className={"je-estudio" + (amplio ? "" : " corto")} aria-label="Jeopardy navideño">
      <div className="je-centro">
        {abierta ? <Pregunta t={t} grande /> : et.e === "elegir" ? <Tablero t={t} alElegir={controlar ? i => controlar("navidad-elegir", { casilla: i }) : undefined} />
          : <div className="je-fin dsp"><Ico id="trofeo" color /> {lugaresJeopardy(t).filter(x => x.lugar === 1).map(x => nombreP(t, x.id)).join(" y ")}</div>}
        {fallos > 0 && <div key={fallos} className="je-taches" aria-hidden="true">{Array.from({ length: fallos }, (_, i) => <Ico key={i} id="no" />)}</div>}
        {controlar && et.e === "pregunta" && <Jueces key={et.casilla} t={t} respuesta={respuesta} controlar={controlar} />}
        {controlar && et.e === "visto" && <BotonMando b="x" grande className="pt-momento" onClick={() => controlar("navidad-seguir")}>Seguir</BotonMando>}
      </div>
      <p className="je-dice" role="status"><b>Don ALVur</b><span>{[dice, linea2].filter(Boolean).join(" ")}</span></p>
      {amplio ? <div className="je-piso">
        <Familia t={t} v={v} miembros={miembros} quienes={t.participantes.slice(0, mitad)} lado="izq" />
        <DonFigura className="je-don" cual={et.e === "visto" ? (et.acerto ? "victoria" : "derrota") : fallos ? "derrota" : "saludar"} n={usadas * 10 + fallos + 1} />
        <Familia t={t} v={v} miembros={miembros} quienes={t.participantes.slice(mitad)} lado="der" />
      </div> : <Marcador t={t} />}
    </section>
  );
}

export function TvJeopardy({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  return <Estudio v={v} miembros={miembros} suena={!tocaExplicar(v)} />;
}

/** `escenario`: este aparato es la pantalla que todos ven (no hay TV): ahí va el estudio, con los botones de quien lo lleva. */
export function CelularJeopardy({ v, mi, miembros, controlar, escenario }: { v: Publico; mi: MiVista; miembros: Miembro[]; controlar?: Controlar; escenario?: boolean }) {
  const t = v.navidad as EstadoJeopardy;
  const et = t.etapa;
  const respuesta = (mi.mio as { respuesta?: string } | null)?.respuesta;
  if (controlar && escenario) return <Estudio v={v} miembros={miembros} suena={!tocaExplicar(v)} respuesta={respuesta} controlar={controlar} />;
  if (!controlar) return (
    <section className="nv-juego nv-cel" aria-label="Jeopardy navideño">
      {et.e === "pregunta" || et.e === "visto" ? <Pregunta t={t} /> : <><p className="nv-linea dsp" role="status">{linea(t)}</p><Tablero t={t} /></>}
      <Marcador t={t} />
      <p className="a-suave nv-nota">El anfitrión lleva el juego.</p>
    </section>
  );
  return (
    <section className="nv-juego nv-cel" aria-label="Jeopardy navideño">
      {et.e === "elegir" && <><p className="nv-linea dsp" role="status">{linea(t)}</p><Tablero t={t} alElegir={i => controlar("navidad-elegir", { casilla: i })} /></>}
      {et.e === "final" && <p className="nv-linea dsp" role="status">{linea(t)}</p>}
      {(et.e === "pregunta" || et.e === "visto") && <Pregunta t={t} />}
      {et.e === "pregunta" && <Jueces key={et.casilla} t={t} respuesta={respuesta} controlar={controlar} />}
      {et.e === "visto" && <div className="nv-pie"><BotonMando b="x" grande className="pt-momento" onClick={() => controlar("navidad-seguir")}>Seguir</BotonMando></div>}
      <Marcador t={t} />
    </section>
  );
}
