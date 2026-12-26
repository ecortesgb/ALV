// Pone las portadas con los personajes privados en cuanto carga el catálogo, y regresa a la pública si una no baja.
import { useEffect } from "react";
import { srcArte } from "../pantallas/TarjetasConfig";
import { useCatalogoV3 } from "../personajes/integracion";
import { fallaPortada, ponerPortadas } from "./portadas";

export function PortadasPrivadas() {
  const p = useCatalogoV3()?.portadas;
  useEffect(() => { ponerPortadas(p?.nombres.length ? p : null); }, [p]);
  useEffect(() => {
    const f = (e: Event) => { const i = e.target; if (!(i instanceof HTMLImageElement)) return; const n = fallaPortada(i.src); if (n) { e.stopImmediatePropagation(); i.src = srcArte(n); } };
    addEventListener("error", f, true); return () => removeEventListener("error", f, true);
  }, []);
  return null;
}
