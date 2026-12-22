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
/** Lo más que se espera a que la figura de cada quien aparezca antes de presentarla sin ella. */
const ESPERA_FIGURA_MS = 4000;
/** Figura del sistema nuevo (va dentro de la v2 como `extensiones.alv.v3`): la escena avisa «v3» cuando ya cargó. */
const esNueva = (f: unknown) => !!(f && typeof f === "object" && (f as { extensiones?: { alv?: { v3?: unknown } } }).extensiones?.alv?.v3);

/**
 * `ids`: a quiénes presentar, en orden. `todos`: los de la partida (para el color de cada quien). Llama `alTerminar`
 * una sola vez: al acabar, al saltar desde aquí (`conSaltar`) o al llegar «saltar» del anfitrión por el canal de la sala.
 */
export function Presentacion({ ids, todos, miembros, sala, alTerminar, conSaltar }: {
  ids: readonly string[]; todos: readonly string[]; miembros: readonly Miembro[]; sala: string; alTerminar: () => void; conSaltar?: boolean;
}) {
  // Se avanza por `ids` (fijo); quien ya no está en la sala se salta en su turno, sin recorrer a los demás.
  const esta = (id: string) => miembros.some(m => m.id === id);
  const gente = ids.filter(esta);
  const n = ids.length, muchos = gente.length >= 9;
  const msUno = muchos ? 800 : 1500, fotos = Math.max(1, Math.ceil(gente.length / POR_FOTO));
  // Paso: 0…n-1 = uno por uno; n…n+fotos-1 = páginas de la foto final.
  const [paso, setPaso] = useState(0);
  const listo = useRef(false);
  const terminar = () => { if (!listo.current) { listo.current = true; alTerminar(); } };
  // El reloj de cada quien corre cuando su figura ya está en escena (la escena avisó «listo» y, si es del sistema nuevo,
  // ya cargó); si tarda más de ESPERA_FIGURA_MS, sigue sin ella.
  const [escenaLista, setEscenaLista] = useState(false);
  const [cargadas, setCargadas] = useState<ReadonlySet<string>>(() => new Set());
  const [sinEsperar, setSinEsperar] = useState<ReadonlySet<string>>(() => new Set());
  const uno = paso < n ? ids[paso]! : null;
  const lista = !uno || sinEsperar.has(uno) || (escenaLista && (!esNueva(miembros.find(m => m.id === uno)?.figura) || cargadas.has(uno)));
  useEffect(() => {
    if (paso >= n + fotos) { terminar(); return; }
    // Con nube, la TV recargada recibe la partida antes que los miembros: espera (el tope la saca si nunca llegan).
    if (!miembros.length) return;
    if (uno && !esta(uno)) { setPaso(p => p + 1); return; }
    if (!lista && uno) { const t = setTimeout(() => setSinEsperar(x => new Set(x).add(uno)), ESPERA_FIGURA_MS); return () => clearTimeout(t); }
    const t = setTimeout(() => setPaso(p => p + 1), uno ? msUno : 2000);
    return () => clearTimeout(t);
  }, [paso, n, lista, miembros.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tope por si algo se atora: lo que dura más la espera de las figuras.
  useEffect(() => { const t = setTimeout(terminar, duracionPresentacion(n) + ESPERA_FIGURA_MS * Math.min(n, 4) + 500); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => alSaltar(sala, terminar), [sala]); // eslint-disable-line react-hooks/exhaustive-deps
  const alAviso = (d: { tipo: string; id?: string }) => {
    if (d.tipo === "listo") setEscenaLista(true);
    else if (d.tipo === "v3" && d.id) { const id = d.id; setCargadas(x => (x.has(id) ? x : new Set(x).add(id))); }
  };

  // Se dibuja en la raíz de la pantalla (.D), encima de todo, como la pantalla de carga.
  const ancla = useRef<HTMLSpanElement>(null);
  const [raiz, setRaiz] = useState<Element | null>(null);
  useEffect(() => { setRaiz(ancla.current?.closest(".D") ?? null); }, []);
  if (!raiz) return <span ref={ancla} hidden />;
  if (!n || (uno && !esta(uno))) return null;

  const color = (id: string) => colorDe(id, todos) ?? colorJugador(0);
  const miembro = (id: string) => miembros.find(m => m.id === id);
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
        <Escena3D modo="sala" figuras={figuras} columnas={uno ? 1 : pagina.length} className="pr-3d" alAviso={alAviso} />
      </div>
      {uno
        ? <h2 className="pr-nombre" key={uno} aria-live="polite">{miembro(uno)?.nombre ?? ""}</h2>
        : <ul className="pr-lista">{pagina.map(id => <li key={id} style={{ "--pr-c": color(id).base } as CSSProperties}>{miembro(id)?.nombre ?? ""}</li>)}</ul>}
    </div>,
    raiz,
  );
}
