// Lo que el celular enseña además del mando (Elías, 25 dic 2026): el catálogo para elegir el juego, la sala y lo tuyo.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { FotoFigura, semillaDe } from "../../app/figura3d";
import type { AvisoPantalla } from "../../app/pantallaMando";
import { textoPedido, type Pedido } from "../../app/pedidoJuego";
import { TarjetasModalidad } from "../catalogo/ElegirModalidad";
import { razonCon } from "../catalogo/modalidad";
import { Modalidades, useModalidad } from "../catalogo/Modalidades";
import type { Ruta } from "../../app/rutas";
import { claveArchivo, colorDe, type ColorJugador } from "../../app/colorJugador";
import { Ico } from "../../ds/Ico";
import { LienzoReto } from "../../juegos/navidad/MesaReto";
import { enlaceSala, type Miembro } from "../../servicios/enlace";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { srcArte } from "../TarjetasConfig";
import { Burbuja } from "../Identidad";
import { aviso } from "../comun";
import { BotonCompleta } from "../lobby/BotonesPantalla";
import { Qr } from "../lobby/Cast";
import { conRivales } from "../formas/rapido";
import { FILTROS, tarjetasDe, type Tarjeta } from "./catalogoMando";
import "./hojas-mando.css";

export type Hoja = "juegos" | "sala" | "mando" | "tu";
const HOJAS: { id: Hoja; nombre: string }[] = [{ id: "juegos", nombre: "Juegos" }, { id: "sala", nombre: "Sala" }, { id: "tu", nombre: "Tú" }];

/** Arriba, como en los demás menús: ○ regresa al control y las tres secciones en pestañas. */
export function BarraMando({ hoja, alCambiar }: { hoja: Hoja; alCambiar: (h: Hoja) => void }) {
  return <nav className="mh-barra" aria-label="Secciones del celular">
    <BotonAtras onClick={() => alCambiar("mando")}>Mando</BotonAtras>
    <div className="mh-pest">{HOJAS.map(h => <button key={h.id} type="button" aria-current={h.id === hoja ? "page" : undefined} onClick={() => alCambiar(h.id)}>{h.nombre}</button>)}</div>
  </nav>;
}

/** La ilustración del juego. Los retos no tienen: se dibuja su mesa, y solo cuando está a la vista. */
function Arte({ t }: { t: Tarjeta }) {
  const ref = useRef<HTMLSpanElement>(null), [ve, setVe] = useState(false);
  useEffect(() => {
    if (t.arte || !ref.current) return;
    const o = new IntersectionObserver(e => setVe(e[0]!.isIntersecting)); o.observe(ref.current);
    return () => o.disconnect();
  }, [t.arte]);
  return <span ref={ref} className="mh-arte" style={{ "--vc": t.color } as CSSProperties}>
    {t.arte ? <img src={srcArte(t.arte)} alt="" loading="lazy" decoding="async" draggable={false} /> : ve && <LienzoReto id={t.p.id} />}</span>;
}
/** Las portadas ya traen su nombre dibujado; sin portada va el letrero. */
const conLetrero = (t: Tarjeta) => !t.arte;
const gente = (t: Tarjeta) => `${t.min} a ${t.max}`;

export function HojaJuegos({ gente: n, motivo, abriendo, alPedir }: { gente: number; /** Por qué este celular no puede abrir ninguno ahora. */ motivo: string | null; abriendo: boolean; alPedir: (p: Pedido, nombre: string) => void }) {
  const [filtro, setFiltro] = useState("todos"), [ver, setVer] = useState<Tarjeta | null>(null), m = useModalidad();
  // Primero los que se pueden jugar con la gente que hay.
  const lista = useMemo(() => { const l = tarjetasDe(filtro).filter(m.sirve), no = (t: Tarjeta) => !!razonCon(t, m.modo ?? "normal", n); return [...l.filter(t => !no(t)), ...l.filter(no)]; }, [filtro, m.modo, n]), pista = useRef<HTMLDivElement>(null);
  useEffect(() => { pista.current?.scrollTo({ left: 0 }); }, [filtro]);
  const razon = (t: Tarjeta) => razonCon(t, m.modo ?? "normal", n);
  const azar = () => { const l = lista.filter(t => !razon(t)); if (l.length) setVer(l[Math.floor(Math.random() * l.length)]!); else aviso("Aquí no hay ninguno para la gente que son."); };
  // Primero cómo y luego qué. El hándicap se reparte en la pantalla: ahí se ve a todos.
  if (!m.modo) return <><header className="mh-top"><h1 className="mh-oculto">Cómo juegan</h1><small>{n === 1 ? "Estás solo" : `Son ${n}`}</small></header><div className="mh-mods"><TarjetasModalidad gente={n} sin={["handicap"]} alElegir={m.poner} alArena={() => { if (motivo) aviso(motivo); else alPedir({ tipo: "mini", id: "arena" }, "Arena"); }} /></div></>;
  return <>
    <header className="mh-top"><h1 className="mh-oculto">Juegos</h1><small>{n === 1 ? "Estás solo" : `Son ${n}`}</small><button type="button" className="mh-azar" onClick={() => m.poner(null)}>Modalidad</button><button type="button" className="mh-azar" onClick={azar}><Ico id="dado" /> Elige por mí</button></header>
    <div className="mh-cabeza">
      <Modalidades m={m} gente={n} motivo={motivo ?? (abriendo ? "Abriendo…" : null)} alAbrir={p => alPedir(p, p.modo === "torneo" ? "El torneo" : "El tablero")} />
      <div className="mh-filtros" role="group" aria-label="Tipo de juego">
        {FILTROS.map(f => <button key={f.id} type="button" aria-pressed={f.id === filtro} onClick={e => { setFiltro(f.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}>{f.nombre}</button>)}
      </div>
    </div>
    <div ref={pista} className="mh-pista" role="list" aria-label={`${lista.length} juegos`}>
      {lista.map(t => { const falta = razon(t), k = m.lista.indexOf(textoPedido(t.p)); return <div key={textoPedido(t.p)} role="listitem">
        <button type="button" className={"mh-carta" + (falta ? " falta" : "")} aria-label={falta ? `${t.nombre}. ${falta}` : k >= 0 ? `${t.nombre}. Escogido ${k + 1}` : t.nombre} onClick={() => { if (!m.eligiendo || falta) setVer(t); else m.tocar(t); }}><Arte t={t} />{conLetrero(t) ? <b>{t.nombre}</b> : null}{(falta || k >= 0) && <i>{falta ?? `Va ${k + 1}`}</i>}</button>
      </div>; })}
    </div>
    {ver && <Ficha t={ver} rivales={n < 2 || !!conRivales(ver, n, m.modo)} motivo={(m.eligiendo ? null : motivo) ?? razon(ver)} abriendo={abriendo} verbo={m.eligiendo ? (m.lista.includes(textoPedido(ver.p)) ? "Quitar" : "Agregar") : undefined}
      alPedir={() => { const p = m.tocar(ver); if (p) alPedir(p, ver.nombre); else setVer(null); }} alCerrar={() => setVer(null)} />}
  </>;
}

function Ficha({ t, rivales, motivo: no, abriendo, verbo, alPedir, alCerrar }: { t: Tarjeta; /** Faltan personas: los completa el CPU. */ rivales: boolean; motivo: string | null; abriendo: boolean; /** Torneo y tablero: solo se escoge. */ verbo?: string; alPedir: () => void; alCerrar: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") alCerrar(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [alCerrar]);
  const raiz = document.querySelector(".mh-raiz") ?? document.body;
  return createPortal(<div className="mh-velo" onClick={alCerrar}>
    <div className="mh-ficha" role="dialog" aria-modal="true" aria-label={t.nombre} onClick={e => e.stopPropagation()}>
      <Arte t={t} />
      <div className="mh-ficha-txt">
        <h2>{t.nombre}</h2>
        <p className="mh-datos"><span>{gente(t)} jugadores</span><span>{t.minutos} min</span>{rivales && !no ? <span>Con rivales del CPU</span> : t.equipos && <span>También por equipos</span>}</p>
        <p>{t.texto}</p>
      </div>
      <div className="mh-ficha-pie">
        <BotonAtras onClick={alCerrar} />
        <BotonMando b="x" grande className="mh-abrir" autoFocus disabled={!!no || abriendo} onClick={alPedir}>{no ?? (abriendo ? "Abriendo…" : verbo ?? "Abrir en la pantalla")}</BotonMando>
      </div>
    </div>
  </div>, raiz);
}

export function HojaSala({ codigo, miembros, yo, pantalla, prestar }: { codigo: string; miembros: Miembro[]; yo: string; pantalla: AvisoPantalla; prestar: (a: string | null) => void }) {
  const { anfitrion, manda } = pantalla.alcance, mio = yo === anfitrion, ids = miembros.map(m => m.id), url = enlaceSala(codigo);
  const invitar = async () => {
    try { if (navigator.share) await navigator.share({ title: "ALV", text: `Entra a jugar. Sala ${codigo}`, url }); else { await navigator.clipboard.writeText(url); aviso("Enlace copiado."); } } catch { /* cerró la hoja de compartir */ }
  };
  return <>
    <header className="mh-top"><h1 className="mh-oculto">Sala</h1><small>{miembros.length} de 14</small><small className="mh-red">{pantalla.directos.includes(yo) ? <><Ico id="rayo" /> Directo por wifi</> : "Por internet"}</small></header>
    <div className="mh-sala">
      <section className="mh-invita"><Qr texto={url} etiqueta="Código QR para unirte a la sala" /><div><small>Código</small><b>{codigo}</b><button type="button" onClick={() => void invitar()}><Ico id="megafono" /> Invitar</button></div></section>
      <ul className="mh-gente">{miembros.map(m => {
        const conCel = pantalla.celulares.includes(m.id), tiene = m.id === manda || m.id === anfitrion;
        return <li key={m.id} className={conCel ? "con" : ""}>
          <Burbuja p={{ id: m.id, nombre: m.nombre, figura: m.figura, color: colorDe(m.id, ids) }} tamano={36} />
          <span><b>{m.nombre}</b><small>{m.id === anfitrion ? "Anfitrión" : m.id === manda ? "Con mando" : conCel ? pantalla.directos.includes(m.id) ? "Por wifi" : "Por internet" : "Sin celular"}</small></span>
          {mio && m.id !== yo && conCel ? <button type="button" aria-pressed={m.id === manda} aria-label={m.id === manda ? `Quitarle el mando a ${m.nombre}` : `Prestarle el mando a ${m.nombre}`} onClick={() => prestar(m.id === manda ? null : m.id)}><Ico id="control" /></button> : tiene && <Ico id={m.id === anfitrion ? "medalla" : "control"} color />}
        </li>; })}</ul>
      {mio && miembros.some(m => m.id !== yo && pantalla.celulares.includes(m.id)) && <p className="mh-nota">Toca el control de alguien para prestarle el mando. Tú lo conservas.</p>}
    </div>
  </>;
}

/** `alModo` falta en quien no puede empezar juegos. */
export function HojaTu({ yo, color, alVerAqui, alIr, alModo, alPerfil, alSalir }: { yo?: Miembro; color: ColorJugador | null; alVerAqui: () => void; alModo?: () => void; alPerfil: () => void; alIr: (r: Ruta, arg?: string) => void; alSalir: () => void }) {
  return <>
    <header className="mh-top"><h1>{yo?.nombre ?? "Tú"}</h1><BotonCompleta /></header>
    <div className="mh-tu">
      <div className="mh-foto"><span className="mh-luz" aria-hidden="true" /><img className="mh-pedestal" src={srcArte(`lobby/pedestal-${color ? claveArchivo(color) : "azul"}.webp`)} alt="" draggable={false} />{yo && <FotoFigura figura={yo.figura} semilla={yo.figura ? undefined : semillaDe(yo.id)} size={220} nombre={yo.nombre} />}</div>
      <div className="mh-lista">
        <button type="button" className="si" onClick={() => alIr("personalizar")}><Ico id="antifaz" /> Cambiar personaje</button>
        <button type="button" onClick={alPerfil}><Ico id="cambio" /> Cambiar de perfil</button>
        <button type="button" onClick={() => alIr("inicio")}><Ico id="menu" /> Perfil, tienda y ajustes</button>
        {alModo && <button type="button" onClick={alModo}><Ico id="dado" /> Cambiar modo de juego</button>}
        <button type="button" onClick={alVerAqui}><Ico id="tv" /> Ver el juego en mi celular</button>
        <button type="button" onClick={() => alIr("ajustes", "mando")}><Ico id="control" /> Configurar mi mando</button>
        <button type="button" className="mh-salir" onClick={alSalir}><Ico id="salir" /> Salir de la sala</button>
      </div>
    </div>
  </>;
}
