// La figura en 3D de una favorita sale junto a su carta y hace su poder (cuáles la tienen: figuraDe, en mesaDatos).
import { useEffect, useRef, useState } from "react";
import { sonar } from "../../app/sonido";
import { deCatalogo, resolverFigura, type CatalogoV3 } from "../../personajes/integracion";
import { Visor } from "../../personajes/niveles/paraAlbum";
import type { CartaAlbum } from "../coleccionDatos";

/** El poder es el primero de su ficha, como en el selector. Aquí solo los que en su carta hacen otro. */
const OTRO_PODER: Readonly<Record<string, string>> = { hulkbuster: "golpe", "jack-sparrow": "espada" };

export function Figura({ c, catalogo, color }: { c: CartaAlbum; catalogo: CatalogoV3; color: string }) {
  const marco = useRef<HTMLIFrameElement>(null), toca = useRef<HTMLButtonElement>(null), visor = useRef<Visor | null>(null), actua = useRef<() => void>(() => {}), [estado, setEstado] = useState<"baja" | "lista" | "falla">("baja");
  useEffect(() => {
    const corte = new AbortController(), v = visor.current = new Visor(marco.current!, toca.current!, corte.signal); v.alFallar = () => setEstado("falla"); v.activo(true);
    const encuadra = () => v.encuadra(innerHeight >= innerWidth || innerWidth <= 1000 ? { x: 0, y: 0, z: 1 } : { x: .2, y: -.02, z: 1.02 }); encuadra(); addEventListener("resize", encuadra, { signal: corte.signal });
    return () => { corte.abort(); visor.current = null; };
  }, []);
  useEffect(() => {
    const f = catalogo.catalogo.get(c.id)?.ficha, plano = f && resolverFigura("mesa", deCatalogo(f), catalogo.catalogo, catalogo.piezas, catalogo.base ?? null); let vivo = true, espera = 0; setEstado("baja"); actua.current = () => {};
    if (!plano) { setEstado("falla"); return; }
    void visor.current!.pon(plano, { dir: 1, color, gesto: null }).then(ok => { if (vivo && ok) { setEstado("lista"); sonar("encaje"); const poder = OTRO_PODER[c.id] ?? plano.poderes?.[0]?.id, gesto = (["victoria", "saludo", "entrada"] as const).find(g => plano.clips[g]);
      actua.current = () => { if (poder) visor.current?.poder(poder); else if (gesto) visor.current?.gesto(gesto); }; espera = window.setTimeout(actua.current, 600); } }); /* al terminar de entrar: si vuela a medio camino, se queda con esa altura */
    return () => { vivo = false; clearTimeout(espera); };
  }, [c.id, catalogo, color]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="cmz-figura" data-estado={estado}>
    <iframe ref={marco} src={`${import.meta.env.BASE_URL}personajes/escena-selector.html`} title="Figura en 3D" tabIndex={-1} aria-hidden="true" />
    <button ref={toca} type="button" tabIndex={-1} aria-label={`Repetir la pose de ${c.nombre}`} onClick={() => actua.current()} />
    {estado !== "lista" && <p role="status">{estado === "baja" ? "Armando la figura…" : "La figura no está disponible"}</p>}
  </div>;
}
