// MUESTRA (1 ene 2027): el personaje en 3D sale junto a su carta y hace su pose. Solo unas cuantas cartas; si a Elías le gusta, sigue con más.
// Usa la misma escena del selector (public/personajes/escena-selector.html), transparente y encima de la mesa.
import { useEffect, useRef, useState } from "react";
import { sonar } from "../../app/sonido";
import { deCatalogo, resolverFigura, type CatalogoV3 } from "../../personajes/integracion";
import { Visor } from "../../personajes/niveles/paraAlbum";
import type { CartaAlbum } from "../coleccionDatos";

/** Solo figuras con la misma ropa que su carta. Cada una con el poder más parecido al de su dibujo. */
const MUESTRA: Readonly<Record<string, string>> = { hulkbuster: "golpe", voldemort: "hechizo", "jack-sparrow": "espada", "iron-man": "repulsor" };
export const tieneFigura = (c: CartaAlbum) => c.tipo === "personaje" && Object.hasOwn(MUESTRA, c.id);

export function Figura({ c, catalogo, color }: { c: CartaAlbum; catalogo: CatalogoV3; color: string }) {
  const marco = useRef<HTMLIFrameElement>(null), toca = useRef<HTMLButtonElement>(null), visor = useRef<Visor | null>(null), [estado, setEstado] = useState<"baja" | "lista" | "falla">("baja");
  useEffect(() => {
    const corte = new AbortController(), v = visor.current = new Visor(marco.current!, toca.current!, corte.signal); v.alFallar = () => setEstado("falla"); v.activo(true);
    const encuadra = () => v.encuadra(innerHeight >= innerWidth || innerWidth <= 1000 ? { x: 0, y: 0, z: 1 } : { x: .2, y: -.02, z: 1.02 }); encuadra(); addEventListener("resize", encuadra, { signal: corte.signal });
    return () => { corte.abort(); visor.current = null; };
  }, []);
  useEffect(() => {
    const f = catalogo.catalogo.get(c.id)?.ficha, plano = f && resolverFigura("mesa", deCatalogo(f), catalogo.catalogo, catalogo.piezas, catalogo.base ?? null); let vivo = true; setEstado("baja");
    if (!plano) { setEstado("falla"); return; }
    void visor.current!.pon(plano, { dir: 1, color, gesto: null }).then(ok => { if (vivo && ok) { setEstado("lista"); sonar("encaje"); visor.current?.poder(MUESTRA[c.id] ?? ""); } });
    return () => { vivo = false; };
  }, [c.id, catalogo, color]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="cmz-figura" data-estado={estado}>
    <iframe ref={marco} src={`${import.meta.env.BASE_URL}personajes/escena-selector.html`} title="Figura en 3D" tabIndex={-1} aria-hidden="true" />
    <button ref={toca} type="button" tabIndex={-1} aria-label={`Repetir la pose de ${c.nombre}`} onClick={() => visor.current?.poder(MUESTRA[c.id] ?? "")} />
    <p role="status">{estado === "baja" ? "Armando la figura…" : estado === "falla" ? "La figura no está disponible" : "Muestra"}</p>
  </div>;
}
