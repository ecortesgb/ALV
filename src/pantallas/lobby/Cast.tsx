// Botón «cast» del anfitrión (Elías, 24 nov): proyectar en este aparato o en otra pantalla, y dejar de proyectar.
// El modo se decide solo: con una Pantalla conectada se juega «en pantalla externa»; sin ella, «en celulares».
// Sale arriba en el lobby, al configurar y en la partida. Nada se guarda: la presencia es el latido de la Pantalla.
import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { ligaApp } from "../../app/liga";
import { activarPantalla, anotarSala } from "../../app/pantallaMando";
import type { SalaV } from "../../servicios/enlace";
import { pedirSalirPantalla } from "../../servicios/difusion";
import type { PresenciaPantalla } from "../../servicios/tiempoReal";
import { aviso } from "../comun";
import { BotonAtras, Ficha } from "../azotea/Mando";
import { EspejoTele, IconoCast } from "./BotonesPantalla";
import "./cast.css";

/** Enlace que abre la Pantalla de esta sala (en la TV o laptop, con la cuenta del anfitrión). */
export const enlacePantalla = (codigo: string) => ligaApp(`tv/${codigo}`);

/** Trazo del QR: cada fila en tiras seguidas, sin rayitas entre cuadros. Nivel L: menos cuadros y más grandes; en una pantalla no hay nada que lo tape. */
export function trazoQr(texto: string) {
  const q = qrcode(0, "L"); q.addData(texto); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x)) continue;
    let k = x; while (k < n && q.isDark(y, k)) k++;
    d += `M${x} ${y}h${k - x}v1h${x - k}z`; x = k;
  }
  return { n, d };
}
/** Lo que pide el estándar para que la cámara encuentre el código: 4 cuadros blancos alrededor. */
export const MARGEN_QR = 4;
/** Código QR dibujado con elementos SVG (sin insertar HTML). Negro puro sobre blanco. */
export function Qr({ texto, etiqueta = "Código QR para abrir la pantalla" }: { texto: string; etiqueta?: string }) {
  const { n, d } = useMemo(() => trazoQr(texto), [texto]), lado = n + MARGEN_QR * 2;
  return (
    <svg className="cs-qr" viewBox={`${-MARGEN_QR} ${-MARGEN_QR} ${lado} ${lado}`} shapeRendering="crispEdges" role="img" aria-label={etiqueta}>
      <rect x={-MARGEN_QR} y={-MARGEN_QR} width={lado} height={lado} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

export function BotonCast({ sala, pantalla, className = "" }: { sala: SalaV; pantalla: PresenciaPantalla; className?: string }) {
  const [abierto, setAbierto] = useState(false);
  const proyectando = pantalla === "presente";
  const url = enlacePantalla(sala.codigo);
  const ancho = typeof matchMedia !== "undefined" && matchMedia("(min-width: 900px)").matches;
  useEffect(() => { if (!abierto) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [abierto]);
  const copiar = async () => { try { await navigator.clipboard.writeText(url); aviso("Enlace copiado."); } catch { aviso("No se pudo copiar; escríbelo en la TV."); } };
  return (
    <>
      <button type="button" className={"cs-boton" + (proyectando ? " on" : "") + (className ? " " + className : "")} data-b="sel" onClick={() => setAbierto(true)}
        aria-label={proyectando ? "Proyectando en la pantalla. Opciones" : "Proyectar en una pantalla"}>
        <IconoCast activo={proyectando} /><span className="cs-ficha"><Ficha b="sel" /></span><span className="cs-txt">{proyectando ? "En pantalla" : "Proyectar"}</span>
      </button>
      {abierto && (
        <div className="cs-velo" role="dialog" aria-modal="true" aria-label="Dónde se juega" onClick={() => setAbierto(false)}>
          <div className="cs-panel" onClick={e => e.stopPropagation()}>
            <h2 className="lb-res-tit">¿Dónde se juega?</h2>
            {proyectando ? <>
              <p className="cs-estado on"><IconoCast activo />Se está jugando en la <b>pantalla externa</b>. Los celulares solo muestran a cada quien su personaje y lo que le toca hacer.</p>
              <button type="button" className="cs-op peligro" onClick={() => { pedirSalirPantalla(sala.id); activarPantalla(false); setAbierto(false); aviso("La pantalla deja de proyectar. Se juega en los celulares."); }}>
                <b>Dejar de proyectar</b><small>La pantalla vuelve a ser un aparato normal y cada celular ve todo.</small>
              </button>
            </> : <>
              <p className="cs-estado">Ahora se juega <b>en celulares</b>: cada quien ve todo en el suyo.</p>
              {/* Solo en pantallas anchas: si el anfitrión proyectara en su único celular, nadie correría el motor. */}
              {ancho ? <button type="button" className="cs-op" onClick={() => { anotarSala({ id: sala.id, codigo: sala.codigo, anfitrion: sala.anfitrionId }); activarPantalla(true); setAbierto(false); }}>
                <b>Que todo se vea aquí</b><small>Esta es la pantalla de todos y los celulares son los mandos. Entra en tu celular con tu misma cuenta.</small>
              </button> : <EspejoTele />}
              <div className="cs-op cs-otra">
                <b>{ancho ? "En otra pantalla" : "O abre la pantalla del juego"}</b>
                <small>Abre esto en la TV o laptop con tu cuenta, o escanéalo:</small>
                <div className="cs-otra-fila"><Qr texto={url} /><div className="cs-url"><code>{url}</code><button type="button" className="cs-copiar" onClick={() => void copiar()}>Copiar enlace</button></div></div>
              </div>
            </>}
            <BotonAtras autoFocus onClick={() => setAbierto(false)} />
          </div>
        </div>
      )}
    </>
  );
}
