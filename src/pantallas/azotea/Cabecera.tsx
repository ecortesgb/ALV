// Tarjeta del jugador (inicio) y saldo de monedas, puntos y ajustes (todas las cabeceras), con el estilo de videojuego
// aprobado por Elías el 23 dic 2026 (mando.css). Los textos y números son interfaz real; solo los objetos son imagen.
import { BotonCompleta, BotonTele } from "../lobby/BotonesPantalla";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { apodoDe, semillaDe, useFoto } from "../../app/figura3d";
import { ir } from "../../app/rutas";
import type { FiguraV2 } from "../../content/personaje";
import { tituloPorNivel } from "../../engine/economia";
import type { Saga } from "../../app/medallon";
import { MedallonNivel } from "../medallon/MedallonNivel";
import "./mando.css";

const num = (n: number) => Math.max(0, Math.round(n)).toLocaleString("es-MX");
// Ojo: dentro de una variable CSS la url relativa se resolvería desde assets/ en el sitio (base "./"); ahí va absoluta.
export const arteHub = (n: string) => `${import.meta.env.BASE_URL}arte/ui/hub/${n}.webp`;

export function CabeceraJugador({ id, nombre, figura, nivel, xp, costo, aro }: {
  id: string; nombre: string; figura: FiguraV2 | null; nivel: number; xp: number; costo: number;
  /** Aro de saga elegido (si no, el de su rango). */ aro?: Saga | null;
}) {
  const apodo = apodoDe(figura), titulo = tituloPorNivel(nivel);
  const pct = costo > 0 ? Math.max(0, Math.min(1, xp / costo)) : 0;
  return (
    <button type="button" className="hj" onClick={() => ir("perfil")}
      aria-label={`${apodo ? apodo + ", " : ""}${nombre}, nivel ${nivel}, ${titulo}. XP ${num(xp)} de ${num(costo)}. Ver mi perfil`}>
      {/* Medallón nuevo (Elías, 22 dic 2026): aro de su rango o saga y medalla con su nivel. Sin halo fuera de partida. */}
      <MedallonNivel id={id} figura={figura} nivel={nivel} aro={aro} tamano="var(--hj)" className="hj-medallon" />
      <span className="hj-datos">
        <b>{apodo ?? nombre}</b>
        <span className="hj-xp"><i><span style={{ transform: `scaleX(${pct.toFixed(3)})` }} /></i></span>
        <small><span>{titulo}</span><span>{num(xp)} / {num(costo)} XP</span></small>
      </span>
    </button>
  );
}

/**
 * El medallón viejo del HUB (Elías, 25 nov): marco, busto de su figura que asoma sobre el aro y el punto verde. `--pj` tiñe
 * el fondo del círculo. Desde el 22 dic 2026 solo en caritas y fichas de mesa, copas, tablero y TV, y sin número (J1–J8 se quitó).
 */
export function MedallonJugador({ id, figura, tamano = 120, className = "", style }: {
  id: string; figura: FiguraV2 | null | undefined; tamano?: number | string; className?: string; style?: CSSProperties;
}) {
  const foto = useFoto(figura ?? null, figura ? undefined : semillaDe(id), "busto");
  return (
    <span className={"azc-medallon azm " + className} aria-hidden="true" style={{ "--m": typeof tamano === "number" ? `${tamano}px` : tamano, ...style } as CSSProperties}>
      <span className="azc-fondo" />
      {foto ? <span className="azc-dentro"><img decoding="async" className="azc-foto" src={foto} alt="" draggable={false} /></span> : <span className="azc-cargando" />}
      <img decoding="async" className="azc-marco" src={arteHub("marco-avatar")} alt="" draggable={false} />
      {foto && <span className="azc-asoma"><img decoding="async" className="azc-foto" src={foto} alt="" draggable={false} /></span>}
      <i className="azc-punto" />
    </span>
  );
}

/** Barra de XP fina: rayo 3D, riel de vidrio, relleno turquesa con brillo y la cifra encima a la derecha. */
export function BarraXPAzotea({ xp, costo, nivel }: { xp: number; costo: number; nivel: number }) {
  const pct = costo > 0 ? Math.max(0, Math.min(1, xp / costo)) : 0;
  const [visto, setVisto] = useState(0);
  const primera = useRef(true);
  useEffect(() => { const t = setTimeout(() => setVisto(pct), primera.current ? 450 : 0); primera.current = false; return () => clearTimeout(t); }, [pct]);
  return (
    <span className="azc-xp">
      <img decoding="async" className="azc-xp-ico" src={arteHub("xp")} alt="" draggable={false} />
      <span className="azc-xp-cuerpo">
        <span className="azc-xp-datos"><small>Nivel {nivel}</small><span><b>{num(xp)}</b> / {num(costo)} XP</span></span>
        <span className="azc-tubo" role="progressbar" aria-label={`XP del nivel ${nivel}`} aria-valuemin={0} aria-valuemax={costo} aria-valuenow={xp}>
          <span className="azc-relleno" style={{ "--p": visto } as CSSProperties} />
        </span>
      </span>
      <span className="azc-sig" title={`Siguiente: nivel ${nivel + 1}`}><img decoding="async" src={arteHub("insignia-nivel")} alt="" draggable={false} /><b>{nivel + 1}</b></span>
    </span>
  );
}

/** Monedas (a la tienda), puntos (al ranking) y ajustes. La moneda gira cuando sube el saldo. */
export function RecursosAzotea({ monedas, puntos, enTienda = false }: { monedas: number; puntos: number; enTienda?: boolean }) {
  const [gira, setGira] = useState(0);
  const antes = useRef(monedas);
  useEffect(() => { if (monedas > antes.current) setGira(g => g + 1); antes.current = monedas; }, [monedas]);
  const saldo = <><img key={gira} decoding="async" className={gira ? "gira" : undefined} src={arteHub("real-moneda")} alt="" draggable={false} /><b>{num(monedas)}</b></>;
  return (
    <div className="sl">
      {enTienda ? <span>{saldo}<span className="t-solo-lector"> monedas</span></span>
        : <button type="button" onClick={() => ir("tienda")} aria-label={`${num(monedas)} monedas. Abrir la tienda`}>{saldo}</button>}
      <button type="button" className="sl-puntos" onClick={() => ir("ranking")} aria-label={`${num(puntos)} puntos. Ver el ranking`}>
        <img decoding="async" src={arteHub("real-puntos")} alt="" draggable={false} /><b>{num(puntos)}</b><small>PTS</small>
      </button>
      <BotonTele className="sl-pant" /><BotonCompleta className="sl-pant" />
      {!enTienda && <button type="button" className="sl-ajustes" onClick={() => ir("ajustes")} aria-label="Ajustes"><img decoding="async" src={arteHub("real-ajustes")} alt="" draggable={false} /></button>}
    </div>
  );
}
