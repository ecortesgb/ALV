// La Tienda en la app: monta la escena de `salas/` y la suelta al salir. Si el aparato no puede con ella, queda la Tienda de siempre.
import { useEffect, useRef, useState } from "react";
import { atras, ir } from "../../app/rutas";
import { useEstadoCatalogoV3 } from "../../personajes/integracion";
import { cargarTienda, useTienda } from "../../servicios/tienda";
import { Marco } from "../comun";
import { Tienda } from "../Tienda";
import { abreTienda } from "./salas/abre";
import "./tienda3d.css";

export function Tienda3D() {
  const { catalogo, estado: carga, reintentar } = useEstadoCatalogoV3(), { demo } = useTienda();
  const raiz = useRef<HTMLElement>(null), [sin3d, setSin3d] = useState(false), hay = !!catalogo;
  useEffect(() => { void cargarTienda(); }, []);
  useEffect(() => {
    const e = raiz.current; if (!e || !hay || sin3d) return;
    const vida = new AbortController();
    abreTienda(e, { salir: () => atras(), alLibro: () => ir("coleccion"), falla: () => setSin3d(true) }, vida.signal).catch(x => { if (vida.signal.aborted) return; console.error("Tienda 3D", x); setSin3d(true); });
    return () => vida.abort();
  }, [hay, sin3d]);
  if (sin3d) return <Tienda />;
  return <Marco clase="cmz" fondo={<></>} fijo={
    <div className="tda">
      <main ref={raiz} id="tiendaAlv" data-forma="ancho" data-demo={demo || undefined} aria-label="Tienda ALV" />
      {!hay && <div className="tda-espera" role="status">{carga === "sin-acceso" ? <><p>No se pudo abrir la tienda.</p><button type="button" className="compra" onClick={reintentar}>Reintentar</button><button type="button" onClick={() => atras()}>Salir</button></> : <p>Abriendo la tienda…</p>}</div>}
    </div>}>{null}</Marco>;
}
