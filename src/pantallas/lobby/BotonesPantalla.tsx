// Botones de pantalla: completa (sin barras del navegador) y mandar a la tele. Elías, 24 dic 2026.
// Una página web no puede encender el espejo del celular: aquí se dice cómo hacerlo en cada aparato.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { alCambiarCompleta, comoApp, completaActiva, completaPosible, pedirCompleta, quitarCompleta } from "../../app/pantallaCompleta";
import { BotonAtras } from "../azotea/Mando";
import "./cast.css";

export type Aparato = "android" | "iphone" | "compu";
export function aparatoDe(ua: string, toques: number): Aparato {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1)) return "iphone";
  return /Android/.test(ua) ? "android" : "compu";
}
const PASOS: Record<Aparato, { nombre: string; pasos: string[] }> = {
  android: { nombre: "Android", pasos: ["Conecta la tele y tu celular al mismo wifi.", "Baja la barra de arriba con dos dedos y toca «Smart View», «Transmitir» o «Enviar pantalla».", "Elige tu tele, acepta y regresa a ALV. Gira el celular para llenar la pantalla."] },
  iphone: { nombre: "iPhone", pasos: ["Conecta la tele (Apple TV, Roku o con AirPlay) y tu iPhone al mismo wifi.", "Abre el Centro de control y toca «Duplicar pantalla».", "Elige tu tele y regresa a ALV. Gira el celular para llenar la pantalla."] },
  compu: { nombre: "Computadora", pasos: ["En Chrome abre el menú ⋮ y elige «Transmitir».", "Elige tu tele y, en «Fuentes», esta pestaña.", "También puedes conectar un cable HDMI, o usar Windows + K."] },
};

/** Pasos para ver este aparato en la tele por wifi. */
export function EspejoTele() {
  const [cual, setCual] = useState<Aparato>(() => aparatoDe(navigator.userAgent, navigator.maxTouchPoints || 0));
  return (
    <div className="cs-op cs-otra">
      <b>Ver este aparato en la tele</b>
      <div className="cs-aparatos" role="group" aria-label="Tu aparato">
        {(Object.keys(PASOS) as Aparato[]).map(a => <button key={a} type="button" className={a === cual ? "on" : ""} aria-pressed={a === cual} onClick={() => setCual(a)}>{PASOS[a].nombre}</button>)}
      </div>
      <ol className="cs-pasos">{PASOS[cual].pasos.map(p => <li key={p}>{p}</li>)}</ol>
    </div>
  );
}

/** Icono de transmitir (pantalla con ondas). */
export const IconoCast = ({ activo = false }: { activo?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="cs-ico">
    <path d="M3 18a3 3 0 0 1 3 3M3 14a7 7 0 0 1 7 7M3 10a11 11 0 0 1 11 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M6 7V5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    {activo && <rect x="9" y="7" width="9" height="9" rx="1" fill="currentColor" opacity=".55" />}
  </svg>
);

function Hoja({ titulo, alCerrar, raiz, children }: { titulo: string; alCerrar: () => void; raiz: Element; children: React.ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") alCerrar(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); });
  return createPortal(
    <div className="cs-velo" role="dialog" aria-modal="true" aria-label={titulo} onClick={alCerrar}>
      <div className="cs-panel" onClick={e => e.stopPropagation()}>
        <h2 className="lb-res-tit">{titulo}</h2>{children}<BotonAtras autoFocus onClick={alCerrar} />
      </div>
    </div>, raiz);
}

/** Mandar a la tele cuando no hay una sala que proyectar (inicio, o todos en este aparato). */
export function BotonTele({ className = "" }: { className?: string }) {
  const [abierto, setAbierto] = useState(false), b = useRef<HTMLButtonElement>(null);
  return <>
    <button ref={b} type="button" data-tira="" className={"cs-boton cs-solo " + className} onClick={() => setAbierto(true)} aria-label="Ver en la tele" title="Ver en la tele"><IconoCast /></button>
    {abierto && <Hoja titulo="Ver en la tele" alCerrar={() => setAbierto(false)} raiz={b.current?.closest(".D") ?? document.body}>
      <EspejoTele /><p className="cs-nota">En una partida en línea, el botón «Proyectar» del lobby abre además la pantalla del juego directo en la tele o en una laptop.</p>
    </Hoja>}
  </>;
}

/** Cómo quitar las barras cuando el navegador no deja: ALV como app en la pantalla de inicio. */
export function AyudaCompleta({ raiz, alCerrar }: { raiz: Element; alCerrar: () => void }) {
  const iphone = aparatoDe(navigator.userAgent, navigator.maxTouchPoints || 0) === "iphone";
  return <Hoja titulo="Pantalla completa" alCerrar={alCerrar} raiz={raiz}>
    <p className="cs-estado">Este navegador no deja quitar sus barras. Pon ALV como app y se abre sin ellas:</p>
    <ol className="cs-pasos">{(iphone ? ["Toca «Compartir» en Safari.", "Elige «Agregar a inicio».", "Abre ALV desde ese ícono."] : ["Abre el menú del navegador.", "Elige «Agregar a pantalla principal» o «Instalar».", "Abre ALV desde ese ícono."]).map(p => <li key={p}>{p}</li>)}</ol>
  </Hoja>;
}
/** Poner o quitar la pantalla completa; si no se puede, `ayuda` queda encendida. `sirve`: ya abierta como app no hace falta. */
export function useCompleta() {
  const [activa, setActiva] = useState(completaActiva), [ayuda, setAyuda] = useState(false);
  useEffect(() => alCambiarCompleta(setActiva), []);
  const tocar = async () => { if (completaActiva()) { quitarCompleta(); return; } if (!completaPosible() || !(await pedirCompleta())) setAyuda(true); };
  return { activa, ayuda, setAyuda, tocar: () => void tocar(), sirve: activa || !comoApp() };
}

/** Quita las barras del navegador. En iPhone, que no deja, enseña cómo ponerla como app. */
export function BotonCompleta({ className = "" }: { className?: string }) {
  const { activa, ayuda, setAyuda, tocar, sirve } = useCompleta(), b = useRef<HTMLButtonElement>(null);
  if (!sirve) return null;
  return <>
    <button ref={b} type="button" data-tira="" className={"cs-boton cs-solo " + className} onClick={tocar} aria-label={activa ? "Salir de pantalla completa" : "Pantalla completa"} title={activa ? "Salir de pantalla completa" : "Pantalla completa"}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="cs-ico"><path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d={activa ? "M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" : "M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"} /></svg>
    </button>
    {ayuda && <AyudaCompleta alCerrar={() => setAyuda(false)} raiz={b.current?.closest(".D") ?? document.body} />}
  </>;
}
