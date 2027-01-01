// Descubrir una carta nueva (maqueta cartas-alv, 31 dic 2026): se ilumina con el color de su edición, entra la figura en 3D y se presentan
// su nombre, su nivel y su categoría; después queda la carta. Cada paso avanza solo o al tocar.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { emblemaCategoria } from "../app/portadas";
import { sonar } from "../app/sonido";
import { cartaV2, edicionDe, NOMBRE_EDICION, overall, type Edicion } from "../content/cartasV2";
import { CATEGORIAS, categoriaDe } from "../content/categoriasPersonajes";
import { nombreSaga, numeroAlbum, subsagaDe, type CatalogoV3, type Tarjeta } from "../personajes/integracion";
import { FiguraBio } from "./BioPersonaje";
import { logoCarta, nivelDe } from "./CartaV2";
import { BotonMando } from "./azotea/Mando";
import "./descubrir.css";

/** Común, corta; cuanto más alta la edición, más presencia. Siempre se puede adelantar. */
const DURA: Readonly<Record<Edicion, readonly [number, number]>> = { comun: [850, 3400], poco: [950, 3600], rara: [1200, 4200], epica: [1600, 5000], legendaria: [2200, 5800], unica: [2400, 5800] };
const ESPECIAL = new Set<Edicion>(["epica", "legendaria", "unica"]);
export function Descubrir({ tarjeta, catalogo, alTerminar }: { tarjeta: Tarjeta; catalogo: CatalogoV3; alTerminar: () => void }) {
  const [paso, setPaso] = useState<0 | 1>(0), fin = useRef(alTerminar); fin.current = alTerminar;
  const id = tarjeta.id, c = cartaV2(id), edicion = edicionDe(id), [nivel, color] = nivelDe(id), cat = CATEGORIAS.find(x => x.id === categoriaDe(id)), emblema = cat && emblemaCategoria(cat.id), sub = subsagaDe(id, tarjeta.saga), numero = numeroAlbum(id);
  const seguir = () => { if (paso) fin.current(); else setPaso(1); };
  useEffect(() => {
    sonar(paso ? "figura" : edicion === "comun" || edicion === "poco" ? "carta" : edicion === "unica" ? "legendaria" : edicion);
    const r = setTimeout(() => (paso ? fin.current() : setPaso(1)), DURA[edicion][paso]); return () => clearTimeout(r);
  }, [paso, edicion]);
  return <div className="ds-descubre" data-rareza={edicion} data-paso={paso} onClick={seguir}>
    {ESPECIAL.has(edicion) && <i className="ds-rayos" aria-hidden="true" />}{/* La figura se va cargando mientras se anuncia la edición: al entrar ya está lista. */}
    <div className="ds-figura"><FiguraBio id={id} catalogo={catalogo} /></div>
    {!paso ? <h2 key="r" role="status">{NOMBRE_EDICION[edicion]}</h2> : <><i className="ds-destello" aria-hidden="true" />
      <div className="ds-datos" role="status">
        <h2>{c?.nombre ?? tarjeta.nombre}</h2>
        {c && <b style={{ color } as CSSProperties}>{nivel} {overall(c)}{numero && <small>N.º {numero}</small>}</b>}
        {cat && <span>{emblema && <img src={emblema} alt="" />}{cat.nombre}</span>}
        <span><img src={logoCarta(tarjeta)} alt="" />{sub && sub.id !== "otros" ? sub.nombre : nombreSaga(tarjeta.saga)}</span>
      </div></>}
    <div className="t-ap-mandos" onClick={e => e.stopPropagation()}><BotonMando b="x" grande onClick={seguir}>{paso ? "Ver carta" : "Seguir"}</BotonMando></div>
  </div>;
}
