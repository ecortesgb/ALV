// Fondo del medallón según el color de la foto (amarillo o celeste): se mide una vez por foto y se recuerda en memoria.
import { useEffect, useState } from "react";
import { tonoDePixeles } from "./medallon";

type Tono = "amarillo" | "celeste";
const medidos = new Map<string, Tono>();
const midiendo = new Map<string, Promise<Tono>>();

export function medirTono(url: string): Promise<Tono> {
  const ya = medidos.get(url);
  if (ya) return Promise.resolve(ya);
  let p = midiendo.get(url);
  if (!p) {
    p = new Promise<Tono>(listo => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement("canvas"); c.width = c.height = 64;
          const x = c.getContext("2d", { willReadFrequently: true });
          if (!x) return listo("amarillo");
          x.drawImage(im, 0, 0, 64, 64);
          listo(tonoDePixeles(x.getImageData(0, 0, 64, 64).data));
        } catch { listo("amarillo"); }
      };
      im.onerror = () => listo("amarillo");
      im.src = url;
    }).then(t => { medidos.set(url, t); midiendo.delete(url); return t; });
    midiendo.set(url, p);
  }
  return p;
}

/** Amarillo mientras mide (o sin foto). */
export function usarTonoFoto(url: string | null): Tono {
  const [t, setT] = useState<Tono>(() => (url && medidos.get(url)) || "amarillo");
  useEffect(() => {
    if (!url) { setT("amarillo"); return; }
    let vivo = true;
    void medirTono(url).then(x => { if (vivo) setT(x); });
    return () => { vivo = false; };
  }, [url]);
  return t;
}
