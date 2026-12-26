// Configuración → Mando (Elías, 26 dic 2026): cómo se usa en cada parte, qué hace cada botón y qué logo lleva.
// Se guarda en este aparato. El anfitrión puede cambiarlo en la pantalla o en su celular: el otro lo recibe (mandoAjustes.ts).
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ajustesDeFabrica, BOTONES_MANDO, ESCENAS_MANDO, FUNCIONES, guardarMando, LOGOS_MANDO, mandoDeFabrica, NOMBRE_LOGO, ponerFuncion, srcLogo, type BotonFisico, type Grupo } from "../../app/mandoAjustes";
import { aviso } from "../comun";
import { BotonAtras } from "../azotea/Mando";
import { DibujoMando, LaminaMando, SelloBoton } from "../mando/DibujoMando";
import { useAjustesMando } from "../mando/MandoCelular";
import { Interruptor, Segmentado } from "./controles";
import "./panel-mando.css";

type Vista = "uso" | "botones" | "logo";
const VISTAS: { id: Vista; texto: string }[] = [{ id: "uso", texto: "Cómo se usa" }, { id: "botones", texto: "Botones" }, { id: "logo", texto: "Logo" }];
const GRUPOS: { id: Grupo; texto: string }[] = [{ id: "menus", texto: "Menús" }, { id: "juego", texto: "Minijuegos" }];
const DICHO: Record<BotonFisico, string> = { x: "equis", o: "círculo", c: "cuadrado", t: "triángulo", l1: "L1", r1: "R1", sel: "SELECT", start: "START" };

export function PanelMando() {
  const a = useAjustesMando(), [vista, setVista] = useState<Vista>("uso"), [donde, setDonde] = useState("menus"), [grupo, setGrupo] = useState<Grupo>("menus"), [cambia, setCambia] = useState<BotonFisico | null>(null);
  const deFabrica = JSON.stringify({ ...a, v: 0 }) === JSON.stringify(ajustesDeFabrica());
  return <>
    <div className="cmd-arriba"><Segmentado valor={vista} opciones={VISTAS} alCambiar={setVista} etiqueta="Qué quieres ver del mando" />
      {vista === "botones" && <Segmentado valor={grupo} opciones={GRUPOS} alCambiar={setGrupo} etiqueta="Dónde se cambian los botones" />}</div>
    {vista === "uso" && <>
      <div className="cmd-partes" role="group" aria-label="Parte del juego">{ESCENAS_MANDO.map(e => <button key={e.id} type="button" className={"cf-chip" + (e.id === donde ? " on" : "")} aria-pressed={e.id === donde} onClick={ev => { setDonde(e.id); ev.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{e.nombre}</button>)}</div>
      <LaminaMando a={a} e={ESCENAS_MANDO.find(e => e.id === donde)!} />
    </>}
    {vista === "botones" && <div className="cmd-botones">
      <DibujoMando a={a} r={null} sena={cambia} />
      <div className="cmd-lista">
        <ul>{BOTONES_MANDO.map(b => <li key={b}><button type="button" aria-label={`Botón ${DICHO[b]}: ${FUNCIONES[grupo][a[grupo][b]]}. Cambiar`} onClick={() => setCambia(b)}><SelloBoton b={b} /><span>{FUNCIONES[grupo][a[grupo][b]]}</span></button></li>)}</ul>
        <div className="cmd-pie"><span>Cambiar las palancas de lado</span><Interruptor valor={a.zurdo} alCambiar={v => guardarMando({ zurdo: v })} etiqueta="Cambiar las palancas de lado" />
          <button type="button" className="cf-chip" disabled={deFabrica} onClick={() => { mandoDeFabrica(); aviso("El mando quedó como de fábrica."); }}>Como de fábrica</button></div>
        <p className="cmd-nota">En las preguntas y en Digno cada símbolo es siempre el suyo.</p>
      </div>
    </div>}
    {vista === "logo" && <div className="cmd-logos" role="radiogroup" aria-label="Logo del mando">{LOGOS_MANDO.map(l => <button key={l} type="button" role="radio" aria-checked={a.logo === l} onClick={() => guardarMando({ logo: l })}><img src={srcLogo(l)} alt="" /><b>{NOMBRE_LOGO[l]}</b></button>)}</div>}
    {cambia && <Elegir b={cambia} grupo={grupo} ahora={a[grupo][cambia]} alElegir={f => { guardarMando({ [grupo]: ponerFuncion(a[grupo], cambia, f) }); setCambia(null); }} alCerrar={() => setCambia(null)} />}
  </>;
}

/** Qué hará ese botón. El que tenía esa función se queda con la de éste. */
function Elegir({ b, grupo, ahora, alElegir, alCerrar }: { b: BotonFisico; grupo: Grupo; ahora: string; alElegir: (f: string) => void; alCerrar: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") alCerrar(); }; document.addEventListener("keydown", f); return () => document.removeEventListener("keydown", f); }, [alCerrar]);
  return createPortal(<div className="D az sm cf cmd-velo" onClick={alCerrar}><div className="cmd-hoja" role="dialog" aria-modal="true" aria-label={`Qué hace ${DICHO[b]}`} data-mando onClick={e => e.stopPropagation()}>
    <h2><SelloBoton b={b} /> ¿Qué hace?</h2>
    <div className="cmd-funciones">{Object.entries(FUNCIONES[grupo]).map(([f, txt]) => <button key={f} type="button" className={"cf-chip" + (f === ahora ? " on" : "")} aria-pressed={f === ahora} autoFocus={f === ahora} onClick={() => alElegir(f)}>{txt}</button>)}</div>
    <p className="cmd-nota">El botón que la tenía se queda con la que hoy hace éste.</p>
    <BotonAtras onClick={alCerrar} />
  </div></div>, document.body);
}
