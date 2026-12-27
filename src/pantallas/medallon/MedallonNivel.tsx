// Medallón nuevo del personaje (diseño «Círculos de los personajes», Elías 22 dic 2026): foto «retrato» de frente sobre
// fondo amarillo o celeste, nombre en arco, aro de la saga de su personaje con los adornos de su rango, medalla redonda con el nivel en dígitos dibujados,
// halo del color del jugador en partida y efectos del nivel 100. `tamano` es el ancho del aro (el círculo mide el 64 %).
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { varsColor, type ColorJugador } from "../../app/colorJugador";
import { semillaDe, useFoto } from "../../app/figura3d";
import { archivoAro, archivoDigito, archivoMedalla, aroDeSaga, digitosDe, FONDOS, rangoDeNivel } from "../../app/medallon";
import { usarTonoFoto } from "../../app/tonoFoto";
import { leerV3, useCatalogoV3 } from "../../personajes/integracion";
import type { FiguraV2 } from "../../content/personaje";
import "./medallon.css";

const arte = (archivo: string) => `${import.meta.env.BASE_URL}arte/${archivo}`;
/** Chispas del nivel 100: [x %, y %, retraso s]. */
const CHISPAS: readonly [number, number, number][] = [[8, 22, 0], [88, 18, 0.5], [94, 62, 1], [4, 70, 1.3], [50, 98, 0.8], [72, 4, 1.6]];

export function MedallonNivel({ id, figura, nombre, nivel, color, resaltar, tamano = 160, className = "" }: {
  id: string; figura: FiguraV2 | null | undefined; nombre?: string;
  /** Sin nivel conocido no hay medalla ni adornos. */ nivel?: number | null;
  /** Solo en partida: halo de su color. */ color?: ColorJugador | null;
  /** Su turno o le pasa algo: el halo late. */ resaltar?: boolean;
  tamano?: number | string; className?: string;
}) {
  const foto = useFoto(figura ?? null, figura ? undefined : semillaDe(id), "retrato");
  const tono = usarTonoFoto(foto);
  const cat = useCatalogoV3(), origen = leerV3(figura)?.origen;
  const a = aroDeSaga(origen?.tipo === "catalogo" ? cat?.catalogo.get(origen.personaje)?.ficha.saga : null);
  /** El aro de la saga no cambia; el del rango asoma detrás y lo va adornando: remaches, cristales, corona, alas, fuego… */
  const rango = nivel != null ? rangoDeNivel(nivel) : null;
  const cien = nivel != null && nivel >= 100;
  const saga = a !== "blanco";
  // El nombre en arco solo cabe con un círculo de 70 px o más.
  const raiz = useRef<HTMLSpanElement>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = raiz.current; if (!el) return;
    const medir = () => setAncho(el.offsetWidth);
    medir();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const arco = useId().replace(/:/g, "");
  const f = FONDOS[tono];
  const estilo = {
    "--A": typeof tamano === "number" ? `${tamano}px` : tamano,
    "--f1": f[0], "--f2": f[1], "--f3": f[2],
    "--aro": `url("${arte(archivoAro(a))}")`,
    ...varsColor(color ?? null),
  } as CSSProperties;
  const clases = ["mdn", cien ? "cien" : "", saga ? "saga" : "", rango === "inmortal" ? "inmortal" : "", color ? "halo" : "", resaltar ? "resalta" : "", className].filter(Boolean).join(" ");
  return (
    <span ref={raiz} className={clases} style={estilo} aria-hidden="true">
      {color && <i className="mdn-halo" />}
      {cien && <><i className="mdn-rayos" /><i className="mdn-aura" /></>}
      <span className="mdn-circulo">
        {foto ? <img decoding="async" className="mdn-foto" src={foto} alt="" draggable={false} /> : <i className="mdn-cargando" />}
        {nombre && ancho * 0.64 >= 70 && (
          <svg className="mdn-nombre" viewBox="0 0 100 100">
            <path id={arco} d="M 21 79 A 41 41 0 0 1 21 21" fill="none" />
            <text textAnchor="middle"><textPath href={`#${arco}`} startOffset="50%">{nombre.toUpperCase()}</textPath></text>
          </svg>
        )}
      </span>
      {rango && <img decoding="async" className="mdn-aro mdn-rango" src={arte(archivoAro(rango))} alt="" draggable={false} />}
      <img decoding="async" className="mdn-aro mdn-saga" src={arte(archivoAro(a))} alt="" draggable={false} />
      {rango === "inmortal" && <img decoding="async" className="mdn-aro mdn-rango mdn-frente" src={arte(archivoAro(rango, true))} alt="" draggable={false} />}
      {cien && <i className="mdn-brillo" />}
      {nivel != null && (
        <span className="mdn-medalla">
          <img decoding="async" src={arte(archivoMedalla(a))} alt="" draggable={false} />
          <span className="mdn-digitos">
            {digitosDe(nivel, 1).map((d, i) => (
              <img key={i} decoding="async" src={arte(archivoDigito(d.d))} alt="" draggable={false}
                style={{ "--h": d.alto, "--w": d.ancho, "--mg": d.margen } as CSSProperties} />
            ))}
          </span>
        </span>
      )}
      {cien && CHISPAS.map(([x, y, r], i) => <i key={i} className="mdn-chispa" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${r}s` }} />)}
    </span>
  );
}
