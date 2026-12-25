// Control total del anfitrión en plena partida (Elías, 25 dic 2026): puntos, turno, equipos, entrar o sacar gente, cambiar la
// pregunta, reabrir casillas y deshacer. Solo manda filas `control`; las reglas viven en engine/ajustes.ts.
import { useState } from "react";
import { createPortal } from "react-dom";
import { CONTROLES_ADMIN, puedeCambiarCarta, puedeCambiarGente } from "../engine/ajustes";
import type { VistaPublica } from "../engine/vistas";
import type { Miembro } from "../servicios/enlace";
import { colorDe, varsColor } from "../app/colorJugador";
import { Ico } from "../ds/Ico";
import { BotonAtras, BotonMando } from "./azotea/Mando";
import { nombreJuego } from "../juegos/general/texto";
import "./azotea/azotea.css";
import "./panel-admin.css";

type Admin = `admin-${(typeof CONTROLES_ADMIN)[number]}`;
export type MandarControl = (que: Admin | "pausar" | "reanudar" | "saltar" | "siguiente", datos?: Record<string, unknown>) => void;
type Hoja = "puntos" | "gente" | "juego";

export function PanelAdmin({ v, miembros, mandar, alTerminar, alCerrar }: { v: VistaPublica; miembros: Miembro[]; mandar: MandarControl; alTerminar: () => void; alCerrar: () => void }) {
  const jeo = v.navidad?.juego === "jeopardy" ? v.navidad : null, reg = v.navidad?.juego === "regalos";
  const filas = jeo ? jeo.participantes.map(p => ({ ...p, puntos: jeo.puntos[p.id] ?? 0 })) : v.jugadores.map(j => ({ ...j, puntos: v.puntos[j.id] ?? 0 }));
  const conPuntos = !reg && !v.tablero, pasos = jeo ? [50, 100, 500] : [1, 5, 10];
  const gente = puedeCambiarGente({ motor: v.motor, cfg: { modalidad: v.modalidad } }), carta = puedeCambiarCarta({ motor: v.motor });
  const [hoja, setHoja] = useState<Hoja>(conPuntos ? "puntos" : "juego"), [paso, setPaso] = useState(pasos[1]!), [quita, setQuita] = useState<string | null>(null);
  const ids = v.jugadores.map(j => j.id), fuera = miembros.filter(m => !ids.includes(m.id)), abierta = v.fase === "contestando";
  // Los grupos llegan ordenados por puntos: aquí van siempre igual, y con el mismo color que en la pantalla.
  const grupos = jeo ? jeo.participantes.flatMap(p => v.grupos?.find(g => g.id === p.id) ?? []) : [...v.grupos ?? []].sort((a, b) => a.id.localeCompare(b.id));
  const equipoDe = (id: string) => grupos.find(g => g.jugadores.includes(id))?.id;
  /** ¿Queda alguien más en ese equipo? */
  const quedaAlguien = (g: string) => grupos.find(x => x.id === g)!.jugadores.length > 1;
  const conEquipos = gente && !!v.grupos && v.modalidad !== "parejas";
  const color = (id: string) => varsColor(colorDe(id, filas.some(f => f.id === id) ? filas.map(f => f.id) : ids));
  const turno = jeo ? (jeo.etapa.e === "pregunta" ? jeo.etapa.responde : jeo.participantes[jeo.turno]?.id) : v.navidad?.juego === "regalos" ? v.navidad.activo : v.turnoDe;
  const conTurno = jeo ? jeo.etapa.e !== "final" : reg || abierta && !!v.turnoDe && gente;
  const etiqueta = jeo?.etapa.e === "pregunta" ? "Quién contesta" : "A quién le toca";
  const hojas: [Hoja, string][] = [...(conPuntos ? [["puntos", "Puntos"] as [Hoja, string]] : []), ["gente", "Jugadores"], ["juego", "Partida"]];
  return createPortal(
    <div className="D az"><div className="pa" role="dialog" aria-modal="true" aria-label="Control de la partida">
      <header className="pa-top"><BotonAtras onClick={alCerrar}>Cerrar</BotonAtras><h2>{nombreJuego(v.juegoId)}</h2>
        <BotonMando b="c" onClick={() => mandar("admin-deshacer")}>Deshacer</BotonMando></header>
      <nav className="pa-hojas" aria-label="Secciones">{hojas.map(([id, t]) => <button key={id} type="button" aria-pressed={hoja === id} onClick={() => { setHoja(id); setQuita(null); }}>{t}</button>)}</nav>
      <div className="pa-cuerpo">
        {hoja === "puntos" && <>
          <div className="pa-pasos" role="group" aria-label="De cuánto en cuánto"><span>De</span>{pasos.map(n => <button key={n} type="button" aria-pressed={n === paso} onClick={() => setPaso(n)}>{n}</button>)}</div>
          <ul className="pa-lista">{filas.map(f => <li key={f.id} style={color(f.id)}><span>{f.nombre}</span>
            <button type="button" aria-label={`Quitar ${paso} a ${f.nombre}`} disabled={f.puntos === 0} onClick={() => mandar("admin-puntos", { quien: f.id, puntos: -paso })}>−</button><b>{f.puntos}</b>
            <button type="button" aria-label={`Dar ${paso} a ${f.nombre}`} onClick={() => mandar("admin-puntos", { quien: f.id, puntos: paso })}>+</button></li>)}</ul>
        </>}
        {hoja === "gente" && (!gente ? <p className="pa-nota">En este juego no se puede cambiar la gente a media partida: hay papeles o lugares repartidos. Termina la partida y arma otra.</p> : <>
          <ul className="pa-lista">{v.jugadores.map(j => { const suyo = equipoDe(j.id); return <li key={j.id} style={varsColor(colorDe(suyo ?? j.id, suyo ? grupos.map(g => g.id) : ids))}><span>{j.nombre}</span>
            {quita === j.id ? <><button type="button" className="no ancho" onClick={() => { mandar("admin-quitar", { jugador: j.id }); setQuita(null); }}>Sacar</button><button type="button" aria-label="Mejor no" onClick={() => setQuita(null)}><Ico id="no" /></button></> : <>
              {conEquipos && suyo && grupos.filter(g => g.id !== suyo).slice(0, 3).map(g => <button key={g.id} type="button" className="equipo" style={varsColor(colorDe(g.id, grupos.map(x => x.id)))} aria-label={`Pasar a ${j.nombre} a ${g.nombre}`} disabled={grupos.find(x => x.id === suyo)!.jugadores.length < 2} onClick={() => mandar("admin-equipo", { jugador: j.id, equipo: g.id })}>→ {g.nombre.replace(/^Equipo\s+/i, "").slice(0, 10)}</button>)}
              {j.id !== v.control && ids.length > 2 && (jeo ? grupos.length !== 2 || !suyo || quedaAlguien(suyo) : !conEquipos || !suyo || quedaAlguien(suyo)) && <button type="button" aria-label={`Sacar a ${j.nombre}`} onClick={() => setQuita(j.id)}><Ico id="no" /></button>}</>}
          </li>; })}</ul>
          <h3>En la sala, sin jugar</h3>
          {fuera.length ? <ul className="pa-chips">{fuera.map(m => <li key={m.id}><button type="button" onClick={() => mandar("admin-agregar", { jugador: m.id, nombre: m.nombre })}>+ {m.nombre}</button></li>)}</ul>
            : <p className="pa-nota">Todos están jugando. Quien falte entra a la sala con el código y aparece aquí.</p>}
          {abierta && !v.navidad && <p className="pa-nota">Cambiar gente vuelve a empezar la ronda abierta.</p>}
        </>)}
        {hoja === "juego" && <>
          <div className="pa-botones">
            <button type="button" onClick={() => mandar(v.pausada ? "reanudar" : "pausar")}>{v.pausada ? "Seguir" : "Pausar"}</button>
            {carta && (jeo ? jeo.etapa.e === "pregunta" : abierta) && <button type="button" onClick={() => mandar("admin-carta")}>{jeo ? "Otra pregunta" : "Cambiar pregunta o reto"}</button>}
            {!v.tablero && !v.navidad && <button type="button" onClick={() => mandar(abierta ? "saltar" : "siguiente")}>{abierta ? "Saltar ronda" : "Siguiente ronda"}</button>}
            <button type="button" className="no" onClick={alTerminar}>Terminar partida</button>
          </div>
          {conTurno && <><h3>{etiqueta}</h3><ul className="pa-chips">{(reg ? v.jugadores : filas).map(f => <li key={f.id} style={color(f.id)}><button type="button" aria-pressed={f.id === turno} onClick={() => mandar("admin-turno", { quien: f.id })}>{f.nombre}</button></li>)}</ul></>}
          {jeo?.etapa.e === "elegir" && <><h3>Abrir o cerrar casillas</h3><div className="pa-casillas" style={{ gridTemplateRows: `repeat(${jeo.casillas.filter(c => c.categoria === jeo.casillas[0]!.categoria).length}, 44px)` }}>
            {jeo.casillas.map((c, i) => <button key={i} type="button" className={c.usada ? "usada" : ""} aria-pressed={!c.usada} aria-label={`${c.categoria} ${c.valor}, ${c.usada ? "cerrada" : "abierta"}`} onClick={() => mandar("admin-casilla", { casilla: i })}>{c.valor}</button>)}</div></>}
        </>}
      </div>
    </div></div>, document.body);
}
