// Una tira que se desliza avisa que hay más: marca en qué lado queda contenido (`data-mas`) y el CSS lo desvanece.
import { useEffect, type RefObject } from "react";

export function useHayMas(ref: RefObject<HTMLElement>, cambia?: unknown) {
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const mide = () => {
      const izq = c.scrollLeft > 2, der = c.scrollWidth - c.clientWidth - c.scrollLeft > 2;
      c.dataset.mas = izq && der ? "ambos" : izq ? "izq" : der ? "der" : "";
    };
    mide(); c.addEventListener("scroll", mide, { passive: true });
    const o = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(mide); o?.observe(c);
    return () => { c.removeEventListener("scroll", mide); o?.disconnect(); };
  }, [ref, cambia]);
}
