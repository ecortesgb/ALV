// Jeopardy navideño en la TV y en el celular. Desde el 24 dic 2026 es un programa de concursos: quien juega de pie junto
// al tablero (como la lámina, 27 dic) y Don ALVur que se asoma a comentar con sus frases grabadas;
// un letrero grande dice siempre a quién le toca. Desde el 25 dic cada quien juega con su celular: escoge casilla en su turno,
// pide la palabra para robarla y elige su opción. Quien lleva el juego marca si acertaron. La respuesta va tapada.
import { useEffect, useRef, useState } from "react";
import { Ico } from "../../ds/Ico";
import { BotonMando, Ficha } from "../../pantallas/azotea/Mando";
import { colorDe, varsColor } from "../../app/colorJugador";

import { usePantallaMando } from "../../app/pantallaMando";
import { useNarrador } from "../../app/narrador";
import { callarVoz, decirVoz } from "../../app/vozNarrador";
import { comoVan, fraseJeopardy, type HechoJeopardy } from "../../content/jeopardyDon";
import { lugaresJeopardy, valeJeopardy, type EstadoJeopardy } from "../../engine/navidad/jeopardy";
import { CentroAjustado } from "../../pantallas/FilaMesa";
import { PantallaLamina } from "../../pantallas/Lamina";
import { MAX_CUERPO } from "../../pantallas/acomodo";
import { Botonera, FICHAS } from "../general/Botonera";
import { tocaExplicar } from "../general/ComoJugar";
import { DonAsoma } from "./DonEnVivo";
import type { Miembro } from "../../servicios/enlace";
import type { MiVista } from "../general/celular";
import type { Publico } from "../general/texto";
import type { Controlar } from "./navidad";
import "./navidad.css";
import "./estudio.css";

const nombreP = (t: EstadoJeopardy, id: string | null | undefined) => t.participantes.find(p => p.id === id)?.nombre ?? "Nadie";

const colorP = (t: EstadoJeopardy, id: string) => varsColor(colorDe(id, t.participantes.map(p => p.id)));
/** De qué participante (equipo o persona) es ese jugador. */
const deQuien = (v: Publico, yo: string) => { const t = v.navidad as EstadoJeopardy; return t.participantes.find(p => p.id === yo) ?? t.participantes.find(p => v.grupos?.find(g => g.id === p.id)?.jugadores.includes(yo)); };
const integrantes = (v: Publico, id: string) => (v.grupos?.find(g => g.id === id)?.jugadores ?? []).map(j => v.jugadores.find(x => x.id === j)?.nombre ?? "").filter(Boolean);

/** Qué está pasando y a quién le toca, en una línea grande. `yo`: el participante de este celular. */
interface Aviso { que: string; quien?: string; id?: string; nota?: string; tono?: "bien" | "mal" | "todos" }
function avisoDe(t: EstadoJeopardy, yo?: string): Aviso | null {
  const et = t.etapa, turno = t.participantes[t.turno];
  if (et.e === "elegir") return { que: turno?.id === yo ? "¡Te toca escoger!" : "Escoge casilla", quien: turno?.nombre, id: turno?.id };
  if (et.e === "pregunta") {
    if (et.revelada) return { que: "¿Quién acertó?", tono: "todos" };
    if (et.opciones) {
      const van = t.participantes.filter(p => !et.fallaron?.includes(p.id));
      return { que: "Todos eligen en su celular", nota: `${van.filter(p => et.marcas?.[p.id] !== undefined).length} de ${van.length} listos`, tono: "todos" };
    }
    const r = t.participantes.find(p => p.id === et.responde);
    if (r) return { que: r.id === yo ? "¡Contesta en voz alta!" : et.fallaron?.length ? "Se la puede robar" : "Contesta", quien: r.nombre, id: r.id };
    return { que: "¿Quién se la roba?", nota: "El primero que apriete su botón", tono: "todos" };
  }
  if (et.e === "visto") {
    const bien = ganaron(et);
    if (yo) return { que: bien.includes(yo) ? `¡Acertaste! +${et.gano ?? t.casillas[et.casilla]!.valor}` : `Era: ${et.respuesta}`, tono: bien.includes(yo) ? "bien" : "mal" };
    return { que: bien.length > 1 ? "¡Acertaron!" : bien.length ? "¡Acertó!" : "Nadie acertó", quien: bien.length ? juntos(bien.map(id => nombreP(t, id))) : undefined, id: bien.length === 1 ? bien[0] : undefined,
      nota: [bien.length ? `+${et.gano ?? t.casillas[et.casilla]!.valor}` : "", `Sigue ${turno?.nombre ?? ""}`].filter(Boolean).join(" · "), tono: bien.length ? "bien" : "mal" };
  }
  return null;
}
function Letrero({ t, yo }: { t: EstadoJeopardy; yo?: string }) {
  const a = avisoDe(t, yo);
  if (!a) return null;
  return <div key={a.que + (a.id ?? "")} className={`je-toca ${a.tono ?? ""}${a.id && a.id === yo ? " mio" : ""}`} style={a.id ? colorP(t, a.id) : undefined} role="status">
    <span>{a.que}</span>{a.quien && <strong>{a.quien}</strong>}{a.nota && <small>{a.nota}</small>}</div>;
}

/** Marcador: cada equipo o persona con su color, sus puntos y qué le toca. Los que no siguen se apagan. */
function Marcador({ t, v, yo }: { t: EstadoJeopardy; v: Publico; yo?: string }) {
  const et = t.etapa, fallaron = et.e === "pregunta" ? et.fallaron ?? [] : [], n = t.participantes.length;
  const activo = et.e === "elegir" ? t.participantes[t.turno]?.id : et.e === "pregunta" && !et.opciones && !et.revelada ? et.responde : undefined;
  const estado = (id: string): [string, string] => {
    if (et.e === "elegir") return id === activo ? ["activo", "Escoge"] : ["", ""];
    if (et.e === "visto") return ganaron(et).includes(id) ? ["acerto", "Acertó"] : ["", ""];
    if (et.e !== "pregunta") return ["", ""];
    if (fallaron.includes(id)) return ["fallo", "Falló"];
    if (et.opciones) return et.marcas?.[id] !== undefined ? ["listo", "Listo"] : ["eligiendo", "Eligiendo"];
    return id === activo ? ["activo", "Contesta"] : activo ? ["espera", ""] : ["", "Puede robar"];
  };
  return (
    <ul className={"je-marcador" + (n > 8 ? " muchos" : n > 4 ? " varios" : "")} aria-label="Puntos" style={{ "--cols": n > 7 ? Math.ceil(n / 2) : n } as React.CSSProperties}>
      {t.participantes.map(p => { const [cls, txt] = estado(p.id), gente = integrantes(v, p.id); return <li key={p.id} className={cls + (p.id === yo ? " mio" : "")} style={colorP(t, p.id)}>
        <span className="je-m-nom">{p.nombre}</span><b>{t.puntos[p.id] ?? 0}</b>
        {(txt || gente.length > 0) && <small>{cls === "listo" && <Ico id="si" />}{txt || juntos(gente)}</small>}</li>; })}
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

const ganaron = (et: Extract<EstadoJeopardy["etapa"], { e: "visto" }>) => et.varios ?? (et.acerto ? [et.acerto] : []);
const juntos = (n: string[]) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`);
/** Las cuatro opciones para mirar; al revelar, la correcta y quién eligió cada una. */
function Opciones({ t }: { t: EstadoJeopardy }) {
  const et = t.etapa;
  if ((et.e !== "pregunta" && et.e !== "visto") || !et.opciones) return null;
  const marcas = et.marcas ?? {}, buena = et.e === "visto" ? et.buena : undefined;
  return (
    <ul className="je-opciones" aria-label="Opciones">
      {et.opciones.map((o, i) => {
        const de = t.participantes.filter(p => marcas[p.id] === i), cls = buena === undefined ? "" : i === buena ? "buena" : "apagada";
        return <li key={i} className={`bt4-color ${FICHAS[i]} ${cls}`}><div><Ficha b={FICHAS[i]!} /><span>{o}</span>{buena === i && <Ico id="si" />}{de.length > 0 && <small>{juntos(de.map(p => p.nombre))}</small>}</div></li>;
      })}
    </ul>
  );
}

/** La pregunta abierta o ya contestada (con la respuesta). `lleva`: las opciones las pinta quien contesta o marca. */
function Pregunta({ t, grande, lleva }: { t: EstadoJeopardy; grande?: boolean; lleva?: boolean }) {
  const et = t.etapa;
  if (et.e !== "pregunta" && et.e !== "visto") return null;
  const cas = t.casillas[et.casilla]!, respuesta = et.e === "visto" ? et.respuesta : et.revelada;
  return (<>
    <div className={"nv-pregunta" + (grande ? " grande" : "")}>
      <span className="nv-cab dsp">{cas.categoria} · {valeJeopardy(cas.valor, !!et.opciones)}{et.opciones ? " (la mitad)" : ""}</span>
      <p className="nv-texto dsp">{cas.pregunta}</p>
      {respuesta && <p className="nv-respuesta">Respuesta: <b>{respuesta}</b></p>}
    </div>
    {!(lleva && et.e === "pregunta") && <Opciones t={t} />}
  </>);
}

/** Quién ganó y cómo quedaron los demás. */
function Ganador({ t }: { t: EstadoJeopardy }) {
  const lug = lugaresJeopardy(t), primeros = lug.filter(x => x.lugar === 1), resto = lug.filter(x => x.lugar > 1);
  return (
    <div className="je-fin dsp" role="status">
      <Ico id="trofeo" color /><small>{primeros.length > 1 ? "¡Empate! Ganaron" : "¡Ganó!"}</small>
      <strong>{juntos(primeros.map(x => nombreP(t, x.id)))}</strong><span>{t.puntos[primeros[0]?.id ?? ""] ?? 0} puntos</span>
      {resto.length > 0 && <ol>{resto.map(x => <li key={x.id}>{x.lugar}.º {nombreP(t, x.id)} <b>{t.puntos[x.id] ?? 0}</b></li>)}</ol>}
    </div>
  );
}

/** Lo que dice Don ALVur al acertar, al fallar y al final. Solo su voz grabada, nunca la del navegador (Elías, 24 dic). `suena`: solo en la pantalla que todos ven. */
function useDon(t: EstadoJeopardy, suena: boolean) {
  const tono = useNarrador(), [dice, setDice] = useState<{ t: string; n: number; dura: number } | null>(null), ultima = useRef(""), cuenta = useRef(0);
  const et = t.etapa, cas = et.e === "pregunta" || et.e === "visto" ? t.casillas[et.casilla] : undefined;
  const fallos = et.e === "pregunta" ? et.fallaron?.length ?? 0 : 0;
  const clave = `${et.e}|${cas?.id ?? ""}|${fallos}|${et.e === "visto" ? et.acerto ?? "-" : ""}`;
  const antes = useRef(t.puntos), hablo = useRef(Date.now());
  const di = (hecho: HechoJeopardy, tn: "familiar" | "picaro") => { const g = fraseJeopardy(hecho, tn, ultima.current); ultima.current = g.v; hablo.current = Date.now() + g.d * 1000; setDice({ t: g.t, n: ++cuenta.current, dura: Math.max(4500, g.d * 1000 + 800) }); return g; };
  // Se asoma, lo dice y se va.
  useEffect(() => { if (!dice) return; const r = setTimeout(() => setDice(null), dice.dura); return () => clearTimeout(r); }, [dice]);
  useEffect(() => {
    let hecho: HechoJeopardy | null = et.e === "visto" ? (et.acerto ? "acierto" : "nadie") : fallos ? "fallo" : et.e === "final" ? (lugaresJeopardy(t).filter(x => x.lugar === 1).length > 1 ? "empate" : "final") : null;
    // Con puntos nuevos, a veces comenta cómo van; si cambió el líder, siempre.
    if (hecho === "acierto") { const van = comoVan(antes.current, t.puntos); if (van && (van === "remontada" || Math.random() < 0.5)) hecho = van;
      // Y si alguien escogió mal, a veces va para él.
      else if (et.e === "visto" && Object.values(et.marcas ?? {}).some(i => i !== et.buena) && Math.random() < 0.6) hecho = "fallo"; }
    if (et.e !== "visto") antes.current = t.puntos;
    if (tono === "apagado") { setDice(null); return; }
    const g = hecho ? di(hecho, tono) : null;
    if (!g) setDice(null);
    if (!suena) return;
    // Con una pequeña espera: en desarrollo React monta dos veces y así solo suena la que se queda.
    const r = setTimeout(() => { if (g) decirVoz(g.v, g.d); }, 80);
    return () => clearTimeout(r);
  }, [clave, tono, suena]); // eslint-disable-line react-hooks/exhaustive-deps
  // Mientras lo piensan, de vez en cuando suelta algo.
  useEffect(() => {
    if (tono === "apagado" || !suena || (et.e !== "pregunta" && et.e !== "elegir")) return;
    const r = setInterval(() => { if (Date.now() - hablo.current < 22000) return; const g = di("relleno", tono); decirVoz(g.v, g.d); }, 2000);
    return () => clearInterval(r);
  }, [et.e, tono, suena]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => callarVoz(), []);
  return tono === "apagado" ? null : dice;
}

/**
 * Los botones de quien lleva el juego: ✕ acertó, □ falló, △ dar opciones. `asomarse`: ver la respuesta solo en su celular.
 * `yo`: el participante de este celular; sus opciones las elige él primero y luego puede marcar por quien no trae celular.
 */
function Jueces({ t, respuesta, controlar, asomarse, yo, marcarMio, mia }: { t: EstadoJeopardy; respuesta?: string; controlar: Controlar; asomarse?: boolean; yo?: string; marcarMio?: (i: number) => void; mia?: number }) {
  const et = t.etapa, [ver, setVer] = useState(false), [elegido, setElegido] = useState<string | null>(null), [otro, setOtro] = useState(false);
  if (et.e !== "pregunta") return null;
  const fallaron = et.fallaron ?? [], quedan = t.participantes.filter(p => !fallaron.includes(p.id));
  // Quien solo conduce (sin equipo) no se echa a perder nada: ve la respuesta de una vez.
  const mirar = asomarse && !et.revelada && !yo ? respuesta && <p className="je-resp" role="status">Respuesta: <b>{respuesta}</b></p>
    : asomarse && !et.revelada && <button type="button" aria-expanded={ver} onClick={() => setVer(x => !x)}>{ver && respuesta ? respuesta : "Ver solo yo"}</button>;
  const fichas = (alTocar: (id: string) => void, activa?: string | null) => <div className="je-chips">{quedan.map(p => <button key={p.id} type="button" style={colorP(t, p.id)} aria-pressed={p.id === activa} onClick={() => alTocar(p.id)}><span>{p.nombre}</span>{et.opciones && et.marcas?.[p.id] !== undefined && <Ico id="si" />}</button>)}</div>;
  if (et.opciones) {
    const orden = quedan.map((_, i) => quedan[(quedan.findIndex(p => p.id === t.participantes[t.turno]?.id) + i + quedan.length) % quedan.length]!);
    const mio = yo && marcarMio && !fallaron.includes(yo) ? yo : null, quien = elegido ?? mio ?? orden.find(p => et.marcas?.[p.id] === undefined)?.id ?? null;
    return (
      <div className="je-jueces">
        <Botonera opciones={et.opciones} compacta conTecla={false} mia={quien === mio ? mia : quien && (et.marcas?.[quien] ?? -1) >= 0 ? et.marcas?.[quien] : undefined} alElegir={i => { if (!quien) return; if (quien === mio) marcarMio!(i); else controlar("navidad-marcar", { quien, opcion: i }); setElegido(null); }} />
        <p className="je-quien" role="status">{!quien ? "Ya eligieron todos" : quien === mio ? "Elige la tuya. Si alguien no trae celular, toca su nombre y marca por él." : <>¿Cuál eligió <b>{nombreP(t, quien)}</b>?</>}</p>
        {fichas(setElegido, quien)}
        <div className="je-extra">{mirar}<button type="button" data-b="r1" className="oro" onClick={() => controlar("navidad-revelar")}>Revelar y dar puntos</button></div>
      </div>
    );
  }
  const nadie = <button type="button" onClick={() => controlar("navidad-nadie")}>Nadie supo</button>;
  if (et.revelada || otro) return (
    <div className="je-jueces">
      <p className="je-quien">¿Quién acertó?</p>
      {fichas(id => controlar("navidad-acerto", { quien: id }))}
      <div className="je-extra">{otro && !et.revelada && <button type="button" onClick={() => setOtro(false)}>Regresar</button>}{nadie}</div>
    </div>
  );
  return (
    <div className="je-jueces">
      {et.responde ? <div className="je-fallo">
        <button type="button" data-b="x" className="si" onClick={() => controlar("navidad-acerto")}><Ficha b="x" /> Acertó</button>
        <button type="button" data-b="c" className="no" onClick={() => controlar("navidad-fallo")}><Ficha b="c" /> Falló</button>
      </div> : <><p className="je-quien">¿Quién pidió la palabra?</p>{fichas(id => controlar("navidad-responde", { quien: id }))}</>}
      <div className="je-extra">
        {mirar}
        <button type="button" data-b="t" onClick={() => controlar("navidad-opciones")}><Ficha b="t" /> Opciones ({valeJeopardy(t.casillas[et.casilla]!.valor, true)})</button>
        <button type="button" onClick={() => controlar("navidad-revelar")}>Revelar</button>
        {et.responde && <button type="button" onClick={() => setOtro(true)}>Acertó otro</button>}
        {nadie}
      </div>
    </div>
  );
}

/** ¿Cabe el estudio con las dos familias? En celular va la versión corta, sin figuras. */
export function useAmplio(): boolean {
  const q = "(min-width: 900px) and (min-height: 560px)";
  const [si, setSi] = useState(() => typeof matchMedia === "function" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => setSi(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return si;
}

/** El estudio. En la pantalla grande, quien escoge o contesta de pie junto al tablero o la pregunta; si contestan todos, la pregunta
 *  arriba y todos abajo. En un celular parado va la versión corta, sin figuras. */
function Estudio({ v, miembros, suena, respuesta, controlar }: { v: Publico; miembros: Miembro[]; suena: boolean; respuesta?: string; controlar?: Controlar }) {
  const t = v.navidad as EstadoJeopardy, et = t.etapa, dice = useDon(t, suena), amplio = useAmplio(), pm = usePantallaMando();
  const abierta = et.e === "pregunta" || et.e === "visto", fallaron = et.e === "pregunta" ? et.fallaron ?? [] : [], fallos = fallaron.length;
  // Con su celular conectado, quien lleva el juego trae los botones en la mano y la pantalla queda limpia y grande.
  const aqui = controlar && !(pm.activa && pm.sala && pm.celulares.includes(pm.sala.anfitrion)) ? controlar : undefined;
  const taches = fallos > 0 && <div key={fallos} className="je-taches" aria-hidden="true">{Array.from({ length: fallos }, (_, i) => <Ico key={i} id="no" />)}</div>;
  const centro = <>
    {abierta ? <Pregunta t={t} grande lleva={!!aqui} /> : et.e === "elegir" ? <Tablero t={t} alElegir={aqui ? i => aqui("navidad-elegir", { casilla: i }) : undefined} /> : <Ganador t={t} />}
    {aqui && et.e === "pregunta" && <Jueces key={et.casilla} t={t} respuesta={respuesta} controlar={aqui} />}
    {aqui && et.e === "visto" && <BotonMando b="x" grande className="pt-momento" onClick={() => aqui("navidad-seguir")}>Seguir</BotonMando>}
  </>;
  if (!amplio) return (
    <section className={"je-estudio corto" + (et.e === "pregunta" ? " abierta" : "") + (abierta && et.opciones ? " con-opciones" : "")} aria-label="Jeopardy">
      <Letrero t={t} />
      <div className="je-centro">{centro}{taches}</div>
      {et.e !== "final" && <Marcador t={t} v={v} />}
      {dice && <p className="je-dice" role="status"><b>Don ALVur</b><span>{dice.t}</span></p>}
    </section>
  );
  const deEquipo = (id: string) => v.grupos?.find(g => g.id === id)?.jugadores ?? [id], suyo = (id: string) => (deQuien(v, id)?.id ?? id);
  const ids = t.participantes.flatMap(p => deEquipo(p.id)), bien = et.e === "visto" ? ganaron(et) : et.e === "final" ? lugaresJeopardy(t).filter(x => x.lugar === 1).map(x => x.id) : [];
  // Pasa al frente quien escoge, quien contesta o quien acertó; de un equipo, dos.
  const quien = et.e === "elegir" ? t.participantes[t.turno]?.id : et.e === "pregunta" ? (et.opciones || et.revelada ? undefined : et.responde) : bien.length === 1 ? bien[0] : undefined;
  const [a, de] = quien && et.e !== "final" ? deEquipo(quien) : [], n = t.casillas.filter(c => c.usada).length * 10 + fallos;
  // Con muchos, los círculos ya traen los puntos: el marcador sobra.
  const marcador = !!a && (!!v.grupos || ids.length <= MAX_CUERPO);
  return <>
    <PantallaLamina v={v} miembros={miembros} ids={ids} escena={a ? "reto" : "fila"} a={a} de={de} clase={" jeopardy"} mover={l => (v.grupos && a ? Object.fromEntries(Object.entries(l).filter(([, x]) => !x.cir)) : l)}
      momentos={ids.filter(id => bien.includes(suyo(id))).map(id => ({ id, cual: "victoria" as const, n }))}
      cada={id => { const p = suyo(id), listo = et.e === "pregunta" && et.marcas?.[p] !== undefined;
        return { clase: fallaron.includes(p) ? "fuera" : bien.includes(p) ? "festeja" : "", color: colorDe(p, t.participantes.map(x => x.id)), dato: <b className="mf-pts">{t.puntos[p] ?? 0}</b>, dentro: listo && <span className="ms-insignia" aria-hidden="true"><Ico id="si" color /></span> }; }}>
      <article className={"tn-carta td je-carta" + (a ? " lado" : "") + (marcador ? " con-marcador" : "") + (et.e === "elegir" ? " tablero" : "")}>
        <Letrero t={t} />
        {et.e === "elegir" ? <div className="je-centro">{centro}</div> : <CentroAjustado key={`${et.e}-${abierta ? et.casilla : ""}-${abierta && et.opciones ? 1 : 0}`}><div className="td-cuerpo je-centro">{centro}</div></CentroAjustado>}
        {taches}
      </article>
      {marcador && <div className="je-tira"><Marcador t={t} v={v} /></div>}
    </PantallaLamina>
    <DonAsoma dice={dice} entra={a ? "abajo" : "franja"} />
  </>;
}

/** Calla mientras se explica el juego; desde la primera pregunta ya comenta. */
const puedeHablar = (v: Publico) => { const t = v.navidad as EstadoJeopardy; return !tocaExplicar(v) || t.etapa.e !== "elegir" || t.casillas.some(c => c.usada); };

export function TvJeopardy({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  return <Estudio v={v} miembros={miembros} suena={puedeHablar(v)} />;
}

/**
 * `escenario`: este aparato es la pantalla que todos ven (no hay TV): ahí va el estudio, con los botones de quien lo lleva.
 * En los demás celulares: qué toca, tu botón para robarla, tus opciones o tu tablero.
 */
export function CelularJeopardy({ v, mi, miembros, controlar, mandar, escenario }: { v: Publico; mi: MiVista; miembros: Miembro[]; controlar?: Controlar; mandar?: (valor: Record<string, unknown>) => void; escenario?: boolean }) {
  const t = v.navidad as EstadoJeopardy, et = t.etapa, yo = deQuien(v, mi.yo)?.id;
  const respuesta = (mi.mio as { respuesta?: string } | null)?.respuesta;
  // La pantalla no dice qué eligió cada quien: este celular recuerda la suya mientras la pregunta sigue abierta.
  const clave = et.e === "pregunta" ? `${et.casilla}|${t.casillas[et.casilla]!.id}` : "", [mia, setMia] = useState<{ clave: string; i: number } | null>(null);
  // Sin pantalla aparte, este aparato es la de todos. Pero si quien lo trae solo conduce y es un celular, lo tiene en la mano:
  // ve su versión privada, con la respuesta. En una laptop a la vista del grupo la respuesta sigue oculta.
  const amplio = useAmplio();
  if (controlar && escenario && (yo || amplio)) return <Estudio v={v} miembros={miembros} suena={puedeHablar(v)} respuesta={respuesta} controlar={controlar} />;
  const elegida = mia?.clave === clave ? mia.i : undefined, puedo = !!yo && !!mandar && et.e === "pregunta" && !et.revelada && !et.fallaron?.includes(yo);
  const marcar = (i: number) => { setMia({ clave, i }); mandar?.({ opcion: i }); };
  const miTurno = et.e === "elegir" && t.participantes[t.turno]?.id === yo && !!mandar;
  const escoger = miTurno ? (i: number) => mandar!({ casilla: i }) : controlar ? (i: number) => controlar("navidad-elegir", { casilla: i }) : undefined;
  return (
    <section className="nv-juego nv-cel je-cel" aria-label="Jeopardy">
      <Letrero t={t} yo={yo} />
      {et.e === "elegir" && <Tablero t={t} alElegir={escoger} />}
      {et.e === "final" && <Ganador t={t} />}
      {(et.e === "pregunta" || et.e === "visto") && <Pregunta t={t} lleva />}
      {puedo && et.e === "pregunta" && !et.opciones && !et.responde && <button type="button" className="je-pido" onClick={() => mandar!({ pido: true })}>¡Yo la sé!</button>}
      {puedo && et.e === "pregunta" && et.opciones && !controlar && <><Botonera opciones={et.opciones} mia={elegida} alElegir={marcar} /><p className="je-quien" role="status">{elegida === undefined ? "Toca el color de tu respuesta" : "Listo. Puedes cambiarla hasta que se revele."}</p></>}
      {et.e === "pregunta" && et.opciones && !controlar && !puedo && <Opciones t={t} />}
      {et.e === "pregunta" && !!yo && et.fallaron?.includes(yo) && !et.revelada && <p className="je-quien">Ya fallaste esta. Espera la siguiente.</p>}
      {controlar && et.e === "pregunta" && <Jueces key={clave} t={t} respuesta={respuesta} controlar={controlar} asomarse yo={yo} marcarMio={puedo ? marcar : undefined} mia={elegida} />}
      {controlar && et.e === "visto" && <div className="nv-pie"><BotonMando b="x" grande className="pt-momento" onClick={() => controlar("navidad-seguir")}>Seguir</BotonMando></div>}
      {/* Con las opciones abiertas, las fichas de quien lleva el juego ya dicen quién falta: el marcador repetía los nombres. */}
      {et.e !== "final" && !(controlar && et.e === "pregunta" && et.opciones) && <Marcador t={t} v={v} yo={yo} />}
    </section>
  );
}
