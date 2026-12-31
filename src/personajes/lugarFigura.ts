// La figura parada en la columna de la pared (--fx, --fy y --fh en constructor.css) y el lugar de su círculo de animaciones.
import { useEffect, useState, type RefObject } from "react";
import { foroMenu, sitioMenu, vistaMenu } from "../foro/ForoMenu";

/** La caja de la figura (1.4 veces más ancha que alta, en constructor.css): a qué parte de su alto quedan los pies y cuánto aire lleva (encuadre cerca=1 de la escena). */
const PIES = .925, AIRE = 1.5;

/** Mide `escena` y para la figura; devuelve dónde va el círculo de animaciones. `pared`: detrás está la pared del menú. */
export function useLugarFigura(raiz: RefObject<HTMLDivElement>, escena: RefObject<HTMLDivElement>, pared: boolean, cerca: boolean, espejo?: RefObject<HTMLDivElement>): { x: number; y: number } | null {
  const [fijo, setFijo] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let punto: { x: number; y: number; alto: number } | null = null;
    const medir = () => {
      const e = escena.current, r0 = raiz.current; if (!e || !r0) return;
      const re = e.getBoundingClientRect(), r = r0.getBoundingClientRect();
      // Mismo tamaño que .pz-escena .rg-fija en constructor.css.
      const radio = Math.min(150, Math.max(112, innerWidth * 0.12)) / 2, borde = radio + 4;
      setFijo(f => (f && f.x === re.width - borde && f.y === borde ? f : { x: re.width - borde, y: borde }));
      const p = punto ?? { x: re.left + re.width / 2, y: re.bottom - Math.min(70, re.height * .2), alto: re.height };
      const alto = Math.max(90, Math.min(p.alto * AIRE, (p.y - re.top) / PIES));
      for (const s of [r0.style, espejo?.current?.style]) {
        s?.setProperty("--fx", `${(p.x - r.left).toFixed(1)}px`); s?.setProperty("--fy", `${(p.y - r.top).toFixed(1)}px`); s?.setProperty("--fh", `${alto.toFixed(1)}px`);
      }
    };
    medir();
    const soltar = pared ? sitioMenu(p => { punto = p; medir(); }) : undefined;
    const ro = new ResizeObserver(medir); if (escena.current) ro.observe(escena.current);
    addEventListener("resize", medir);
    return () => { soltar?.(); ro.disconnect(); removeEventListener("resize", medir); };
  }, [pared, raiz, escena, espejo]);
  // La columna sube con la figura de cuerpo entero y se hunde al acercarse a la cara.
  useEffect(() => { if (pared) vistaMenu(cerca ? "seccion" : "taller"); }, [pared, cerca]);
  useEffect(() => { if (!pared) return; return () => { vistaMenu("seccion"); foroMenu.current?.ir("personaje"); }; }, [pared]);
  return fijo;
}
