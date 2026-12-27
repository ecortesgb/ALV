// QR para unirse a la sala desde la TV (Elías, 22 dic: «conectarse con QR sin registrarse»). El celular abre la sala;
// si no tiene sesión, entra solo con su nombre («¿Quién va a jugar?», perfiles rápidos 074) y elige su personaje.
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { enlaceSala } from "../../servicios/enlace";
import { Qr } from "./Cast";
import { BotonAtras, Gatillo } from "../azotea/Mando";
import "./qrUnirse.css";

export function QrUnirse({ codigo }: { codigo: string }) {
  return (
    <aside className="qu" aria-label="Únete con tu celular">
      <Qr texto={enlaceSala(codigo)} etiqueta="Código QR para unirte a la sala" />
      <div className="qu-txt">
        <b className="qu-tit">¡Escanea y juega!</b>
        <span>Sin registrarte: solo tu nombre</span>
        <span className="qu-cod">Sala <b>{codigo}</b></span>
      </div>
    </aside>
  );
}

/** El QR a pantalla completa, sobre el lobby. */
export function HojaQr({ codigo, alCerrar }: { codigo: string; alCerrar: () => void }) {
  return (
    <div className="qu-velo" role="dialog" aria-modal="true" aria-label="Únete con tu celular" onClick={alCerrar}>
      <div className="qu-hoja" onClick={e => e.stopPropagation()}>
        <b className="qu-tit">¡Escanea y juega!</b>
        <Qr texto={enlaceSala(codigo)} etiqueta="Código QR para unirte a la sala" />
        <span>Que escaneen este código con su cámara. Entran solo con su nombre.</span>
        <span className="qu-cod">Sala <b>{codigo}</b></span>
        <BotonAtras autoFocus onClick={alCerrar} />
      </div>
    </div>
  );
}

/** Botón del anfitrión en su celular: enseña el QR para que los demás se unan sin TV. */
export function BotonInvitar({ codigo }: { codigo: string }) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  // El diálogo va a la raíz de la pantalla (.D): dentro de la cabecera quedaba debajo de la nieve.
  const raiz = boton.current?.closest(".D") ?? document.body;
  return <>
    <button ref={boton} type="button" className="qu-boton" data-b="r1" onClick={() => setAbierto(true)} aria-label="Enseñar el QR para que se unan">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h3v3h-3zm3 3h3v3h-3zm3-3h2v3h-2zm-6 6h3v2h-3zm6 0h2v2h-2z" /></svg><Gatillo b="r1" />
    </button>
    {abierto && createPortal(
      <HojaQr codigo={codigo} alCerrar={() => setAbierto(false)} />, raiz)}
  </>;
}
