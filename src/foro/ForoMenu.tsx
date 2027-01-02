// La pared de piezas del menú. Hay una sola para el inicio, la tienda, el ranking, los logros, el perfil y la configuración
// (tanda 4, 23 dic 2026): al cambiar de sección las piezas se voltean desde donde tocaste y la cámara viaja, sin volver a
// cargar nada. Vive en App.tsx, detrás de todas las pantallas; las que traen su propio fondo la dejan dormida.
import { useEffect, useRef } from "react";
import { useHubVivo } from "../app/hubVivo";
import type { Ruta } from "../app/rutas";
import { useAsomada } from "./asomada";
import { Foro, type MandoForo } from "./Foro";
import { useParedTapada } from "./tapada";
import { tinte } from "./tinte";
import { foroDeAsomada, foroDeRuta, type VistaForo } from "./vista";

/** La pared montada ahora (null si no hay). El inicio le pide el acercamiento al entrar a una sección. */
export const foroMenu: { current: MandoForo | null } = { current: null };

/** Tiñe la pared con dos colores (null: como siempre) y le da su ola. */
export function tenirPared(c: readonly [string, string] | null) {
  tinte.antes = tinte.hoy; tinte.hoy = c; foroMenu.current?.ola();
}

export function ForoMenu({ ruta }: { ruta: Ruta }) {
  const chat = useHubVivo().abierto, tapada = useParedTapada(), sec = useAsomada(), destino = ruta === "inicio" ? foroDeAsomada(sec) : foroDeRuta(ruta), toque = useRef({ x: 0, y: 0, t: -9999 });
  useEffect(() => {
    const f = (e: PointerEvent) => { toque.current = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    addEventListener("pointerdown", f, { capture: true, passive: true }); return () => removeEventListener("pointerdown", f, { capture: true });
  }, []);
  useEffect(() => {
    if (!destino) return;
    const t = toque.current, reciente = performance.now() - t.t < 900;
    foroMenu.current?.vista(destino.vista);
    // Con el control, las flechas o deslizando, la ola sale de la pestaña elegida.
    const p = ruta === "inicio" && !reciente ? document.querySelector(".hub .mn-tabs [aria-current]")?.getBoundingClientRect() : undefined;
    if (reciente) foroMenu.current?.ir(destino.seccion, t.x, t.y);
    else if (p?.width) foroMenu.current?.ir(destino.seccion, p.left + p.width / 2, p.top + p.height / 2);
    else foroMenu.current?.ir(destino.seccion);
  }, [destino]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={"fm v-" + (destino?.vista ?? "nada")} aria-hidden="true">
      <Foro ref={m => { foroMenu.current = m; }} pausa={!destino || tapada || (ruta === "inicio" && chat)} />
    </div>
  );
}

/** La misma pared en la entrada (Acceso.tsx), antes de tener sesión: cada paso le dice qué dibujo poner. */
export const ForoEntrada = () => <div className="fm v-seccion" aria-hidden="true"><Foro ref={m => { foroMenu.current = m; }} /></div>;

/** Para las figuras paradas en la columna (inicio y perfil): les dice dónde van los pies. */
export const sitioMenu: MandoForo["alPodio"] = f => foroMenu.current?.alPodio(f) ?? (() => {});

/** Cambia el encuadre dentro de una misma pantalla (el editor de figuras sube la columna) y el velo que lo acompaña. */
export function vistaMenu(v: VistaForo): void {
  foroMenu.current?.vista(v);
  const fm = document.querySelector(".fm"); if (fm) fm.className = "fm v-" + v;
}
