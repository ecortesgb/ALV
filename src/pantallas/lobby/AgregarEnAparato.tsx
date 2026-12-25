// Jugar varios en un mismo aparato (053, Elías 27 nov): «Agregar jugador» en el lobby de un aparato.
// Caminos: un perfil guardado en el aparato, uno nuevo (nombre y personaje), su propio celular o una cuenta con contraseña.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BotonAtras, BotonMando } from "../azotea/Mando";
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

export type TipoAgregar = "nuevo" | "cuenta" | "celular" | "bot";

/**
 * Primer paso (Elías, 24 dic 2026): los perfiles que recuerda este aparato, como al entrar; se toca uno y ya está en el
 * lobby. «Nuevo» pide nombre y personaje. Abajo, los que juegan con su propio celular (QR) o con usuario y contraseña.
 * `conBot`: en Local también se puede agregar un jugador de prueba que contesta solo.
 */
export function ElegirComoAgregar({ perfiles, entrando, error, conNube, conQr, conBot, alPerfil, alElegir, alCerrar }: {
  perfiles: PerfilGuardado[]; entrando: string | null; error: string | null; conNube: boolean; conQr: boolean; conBot?: boolean;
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
      {conQr && <button type="button" className="pl-opcion" disabled={!!entrando} onClick={() => alElegir("celular")}><b>Con su celular</b><small>Escanea un código y elige su perfil o crea uno.</small></button>}
      <div className="pl-otras">
        {conNube && <button type="button" className="pl-chip" disabled={!!entrando} onClick={() => alElegir("cuenta")}>Usuario y contraseña</button>}
        {conBot && <button type="button" className="pl-chip" disabled={!!entrando} onClick={() => alElegir("bot")}>Jugador de prueba</button>}
      </div>
    </Velo>
  );
}

/** Entrar con una cuenta que ya existe. La contraseña no se guarda en el aparato. */
export function EntrarCuenta({ alEntrar, alCerrar }: { alEntrar: (usuario: string, clave: string) => Promise<string | null>; alCerrar: () => void }) {
  const [usuario, setUsuario] = useState(""), [clave, setClave] = useState(""), [ver, setVer] = useState(false);
  const [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  const enviar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (ocupado) return;
    setOcupado(true); setError(null);
    // Si algo truena, el formulario no se queda en «Entrando…» sin poder cerrarse (auditoría 28 nov).
    let fallo: string | null;
    try { fallo = await alEntrar(usuario, clave); } catch { fallo = "No se pudo. Intenta otra vez."; }
    setOcupado(false);
    if (fallo) setError(fallo);
  };
  return (
    <Velo titulo="Tu cuenta" alCerrar={ocupado ? undefined : alCerrar}>
      <form className="pl-pila" onSubmit={e => void enviar(e)}>
        <label className="pl-campo"><span>Usuario</span>
          <input value={usuario} onChange={e => setUsuario(e.target.value.slice(0, 20))} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus required />
        </label>
        <label className="pl-campo"><span>Contraseña</span>
          <span className="pl-fila">
            <input type={ver ? "text" : "password"} value={clave} onChange={e => setClave(e.target.value.slice(0, 72))} autoComplete="off" autoCapitalize="none" spellCheck={false} required />
            <button type="button" className="pl-chip" onClick={() => setVer(v => !v)} aria-pressed={ver}>{ver ? "Ocultar" : "Ver"}</button>
          </span>
        </label>
        <p className="pl-nota">Este aparato no guarda tu contraseña. Ganas tus puntos aunque juegues aquí.</p>
        {error && <p className="pl-error" role="alert">{error}</p>}
        <BotonMando b="x" grande type="submit" className="pt-momento" disabled={ocupado || !usuario.trim() || clave.length < 8}>{ocupado ? "Entrando…" : "Entrar"}</BotonMando>
      </form>
    </Velo>
  );
}
