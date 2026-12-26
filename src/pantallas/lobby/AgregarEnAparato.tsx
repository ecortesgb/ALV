// Jugar varios en un mismo aparato (053, Elías 27 nov): «Agregar jugador» en el lobby de un aparato.
// Caminos: un perfil guardado en el aparato, uno nuevo (nombre y personaje), su propio celular.
import { useEffect, type ReactNode } from "react";
import { BotonAtras } from "../azotea/Mando";
import { MedallonNivel } from "../medallon/MedallonNivel";
import type { PerfilGuardado } from "../../servicios/perfiles";

function Velo({ titulo, alCerrar, children }: { titulo: string; alCerrar?: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!alCerrar) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") alCerrar(); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [alCerrar]);
  return (
    <div className="pl-velo" role="dialog" aria-modal="true" aria-label={titulo} onClick={alCerrar}>
      <div className="pl-modal pl-chico" onClick={e => e.stopPropagation()}>
        <header className="pl-top"><h2 className="pl-tit">{titulo}</h2>{alCerrar && <BotonAtras onClick={alCerrar} />}</header>
        <div className="pl-pila">{children}</div>
      </div>
    </div>
  );
}

export type TipoAgregar = "nuevo" | "celular" | "cpu" | "yo";

/**
 * Primer paso (Elías, 24 dic 2026): los perfiles que recuerda este aparato, como al entrar; se toca uno y ya está en el
 * lobby. «Nuevo» pide nombre y personaje. Abajo, los que juegan con su propio celular (QR).
 * Sin perfil (Elías, 25 dic): uno del CPU, que juega solo, o uno que se lleva pasando este celular. No ganan XP.
 */
export function ElegirComoAgregar({ perfiles, entrando, error, conQr, alPerfil, alElegir, alCerrar }: {
  perfiles: PerfilGuardado[]; entrando: string | null; error: string | null; conQr: boolean;
  alPerfil: (p: PerfilGuardado) => void; alElegir: (t: TipoAgregar) => void; alCerrar: () => void;
}) {
  return (
    <Velo titulo="Agregar jugador" alCerrar={entrando ? undefined : alCerrar}>
      <ul className="pl-perfiles">
        {perfiles.map(p => <li key={p.slug}>
          <button type="button" className="pl-perfil" disabled={!!entrando} aria-busy={entrando === p.slug || undefined} onClick={() => alPerfil(p)} aria-label={`Agregar a ${p.nombre}`}>
            <MedallonNivel id={p.slug} figura={p.figura ?? null} tamano="64px" /><b>{entrando === p.slug ? "Entrando…" : p.nombre}</b>
          </button>
        </li>)}
        <li><button type="button" className="pl-perfil mas" disabled={!!entrando} onClick={() => alElegir("nuevo")}><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg></span><b>Nuevo</b></button></li>
      </ul>
      {error && <p className="pl-error" role="alert">{error}</p>}
      <div className="pl-sin">
        <button type="button" className="pl-opcion" disabled={!!entrando} onClick={() => alElegir("cpu")}><b>Del CPU</b><small>Juega solo.</small></button>
        <button type="button" className="pl-opcion" disabled={!!entrando} onClick={() => alElegir("yo")}><b>Lo llevo yo</b><small>Pasas este celular en su turno.</small></button>
      </div>
      {conQr && <button type="button" className="pl-opcion" disabled={!!entrando} onClick={() => alElegir("celular")}><b>Con su celular</b><small>Escanea un código y elige su perfil o crea uno.</small></button>}
    </Velo>
  );
}
