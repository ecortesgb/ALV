// Presentación de concursantes (diseño 2026-12-21, «Lobby que se arma y presentación»). Antes de las tarjetas de «cómo
// jugar», la pantalla principal presenta a cada quien: su figura se arma en el centro bajo un reflector, con su nombre en
// grande y su color. Al final, la foto de todos. Arte propio (sin nada de otros juegos); el fondo es de CSS mientras
// Elías genera el del escenario.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Escena3D, enEscena, type EnEscena } from "../../app/figura3d";
import { colorDe, colorJugador } from "../../app/colorJugador";
import { duracionPresentacion } from "../../app/presentacion";
import { alSaltar } from "../../app/presentacionCanal";
import type { Miembro } from "../../servicios/enlace";
import "./presentacion.css";

/** Por página de la foto final. */
const POR_FOTO = 8;

/**
 * `ids`: a quiénes presentar, en orden. `todos`: los de la partida (para el color de cada quien). Llama `alTerminar`
 * una sola vez: al acabar, al saltar desde aquí (`conSaltar`) o al llegar «saltar» del anfitrión por el canal de la sala.
 */
export function Presentacion({ ids, todos, miembros, sala, alTerminar, conSaltar }: {
  ids: readonly string[]; todos: readonly string[]; miembros: readonly Miembro[]; sala: string; alTerminar: () => void; conSaltar?: boolean;
}) {
  // Quien ya no está en la sala se salta (no se traba la presentación).
  const gente = ids.filter(id => miembros.some(m => m.id === id));
  const n = gente.length, muchos = n >= 9;
  const msUno = muchos ? 800 : 1500, fotos = Math.max(1, Math.ceil(n / POR_FOTO));
  // Paso: 0…n-1 = uno por uno; n…n+fotos-1 = páginas de la foto final.
  const [paso, setPaso] = useState(0);
  const listo = useRef(false);
  const terminar = () => { if (!listo.current) { listo.current = true; alTerminar(); } };
  useEffect(() => {
    if (!n || paso >= n + fotos) { terminar(); return; }
    const t = setTimeout(() => setPaso(p => p + 1), paso < n ? msUno : 2000);
    return () => clearTimeout(t);
  }, [paso, n]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tope por si algo se atora (nunca más de lo que dura, con medio segundo de gracia).
  useEffect(() => { const t = setTimeout(terminar, duracionPresentacion(ids.length) + 500); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => alSaltar(sala, terminar), [sala]); // eslint-disable-line react-hooks/exhaustive-deps

  // Se dibuja en la raíz de la pantalla (.D), encima de todo, como la pantalla de carga.
  const ancla = useRef<HTMLSpanElement>(null);
  const [raiz, setRaiz] = useState<Element | null>(null);
  useEffect(() => { setRaiz(ancla.current?.closest(".D") ?? null); }, []);
  if (!raiz) return <span ref={ancla} hidden />;
  if (!n) return null;

  const color = (id: string) => colorDe(id, todos) ?? colorJugador(0);
  const miembro = (id: string) => miembros.find(m => m.id === id);
  const uno = paso < n ? gente[paso]! : null;
  const pagina = uno ? [] : gente.slice((paso - n) * POR_FOTO, (paso - n + 1) * POR_FOTO);
  const figuras: EnEscena[] = uno
    ? [{ ...enEscena(uno, miembro(uno)?.figura), color: color(uno).base, columna: 0, ...(muchos ? {} : { arma: true }) }]
    : pagina.map((id, j) => ({ ...enEscena(id, miembro(id)?.figura), color: color(id).base, columna: j }));
  const c = uno ? color(uno) : null;

  return createPortal(
    <div className={"pr" + (uno ? " pr-uno" : " pr-foto")} role="dialog" aria-modal="true" aria-label="Presentación de los concursantes"
      style={c ? ({ "--pr-c": c.base, "--pr-claro": c.claro } as CSSProperties) : undefined}>
      <div className="pr-reflector" aria-hidden="true" />
      <header className="pr-cab">
        <span className="pr-etq">{uno ? "Concursante" : "¡Estos son los concursantes!"}</span>
        {uno && <span className="pr-cuenta">{paso + 1} de {n}</span>}
        {conSaltar && <button type="button" className="pr-saltar" onClick={terminar}>Saltar <span aria-hidden="true">▶▶</span></button>}
      </header>
      <div className="pr-escena">
        <Escena3D modo="sala" figuras={figuras} columnas={uno ? 1 : pagina.length} className="pr-3d" />
      </div>
      {uno
        ? <h2 className="pr-nombre" key={uno} aria-live="polite">{miembro(uno)?.nombre ?? ""}</h2>
        : <ul className="pr-lista">{pagina.map(id => <li key={id} style={{ "--pr-c": color(id).base } as CSSProperties}>{miembro(id)?.nombre ?? ""}</li>)}</ul>}
    </div>,
    raiz,
  );
}
