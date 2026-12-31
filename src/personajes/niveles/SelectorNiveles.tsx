// Selector por niveles (maqueta aprobada por Elías el 31 dic 2026): sagas → personajes → versiones → personalizar, una decisión por
// pantalla. Aquí van la página, los datos y lo que se guarda; el movimiento está en nucleo.ts. Mientras se prueba se abre con
// ?selector=nuevo; sin eso sale el selector de siempre (Selector.tsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ir } from "../../app/rutas";
import { sesionAhora } from "../../app/sesion";
import { foroMenu } from "../../foro/ForoMenu";
import { CartaPersonaje } from "../../pantallas/CartaPersonaje";
import { BuscarMazo } from "../BuscarMazo";
import { DONANTES_FUERA } from "../cabezas";
import { guardarFavoritos, leerFavoritos, porPersonaje, tarjetas } from "../galeriaDatos";
import { resolverFigura } from "../integracion";
import type { FiltroMazo } from "../mazoDatos";
import { sinMovimientos } from "../movimientos";
import { ordenAlbum } from "../numeroAlbum";
import { anotarReciente, leerRecientes } from "../recientes";
import type { SelectorProps } from "../Selector";
import type { Id, Plano } from "../tipos";
import { porPrincipal } from "../variantes";
import { crearNucleo, type Nucleo } from "./nucleo";
import { figuraDe, personas, vaSinCasco, type Forma, type Persona } from "./selectorEstado";
import "../../pantallas/azotea/azotea.css";
import "../../pantallas/seccion.css";
import "../constructor.css";
import "../selector.css";
import "./niveles.css";

const ESCENA = `${import.meta.env.BASE_URL}personajes/escena-selector.html`;
type Props = Pick<SelectorProps, "catalogo" | "inicial" | "pared" | "puedeUsar" | "alComprar" | "onGuardar" | "onSalir"> & { /** De quién son los favoritos. */ jugador?: string };

/** Una carta dentro del carrusel. Lo que no se tiene sale en sombra. */
function pintaCarta(e: HTMLElement, f: Forma, grande: boolean, libre: boolean): () => void {
  const r = createRoot(e);
  r.render(<span className={"carta-n" + (libre ? "" : " falta")}><CartaPersonaje tarjeta={f.t} conseguida revelada={grande} estilo />{!libre && <span className="cinta">Por conseguir</span>}</span>);
  return () => { setTimeout(() => r.unmount(), 0); };
}

export function SelectorNiveles({ catalogo, inicial, pared = false, puedeUsar = () => true, alComprar, onGuardar, onSalir, jugador = sesionAhora().uid }: Props) {
  const raiz = useRef<HTMLDivElement>(null), nucleo = useRef<Nucleo | null>(null);
  const todos = useMemo(() => personas(ordenAlbum(porPrincipal(porPersonaje(tarjetas(catalogo.catalogo).filter(t => (t.familia === "minifig" || t.familia === "bigfig") && !DONANTES_FUERA.has(t.id)))))), [catalogo]);
  const [filtros, setFiltros] = useState<{ f: FiltroMazo; saga: Id; actual: Persona } | null>(null);
  // Lo que cambia mientras está abierto (compras, funciones nuevas) se lee de aquí: el núcleo se arma una sola vez.
  const ahora = useRef({ puedeUsar, alComprar, onGuardar, onSalir }); ahora.current = { puedeUsar, alComprar, onGuardar, onSalir };
  const mia = useRef(sinMovimientos(inicial)).current;

  useEffect(() => {
    const planos = new Map<string, Plano | null>(), deInicio = mia.origen.tipo === "catalogo" ? mia.origen.personaje : null;
    const figura = (f: Forma) => figuraDe(f, catalogo.catalogo.get(f.id)?.ficha.familia ?? mia.familia, mia, catalogo.piezas);
    const planoDe = (f: Forma) => { if (!planos.has(f.clave)) planos.set(f.clave, resolverFigura("yo", figura(f), catalogo.catalogo, catalogo.piezas, catalogo.base ?? null)); return planos.get(f.clave)!; };
    if (deInicio) anotarReciente(deInicio);
    const n = nucleo.current = crearNucleo(raiz.current!, {
      todos, mia: deInicio && (vaSinCasco(mia) ? deInicio + "~sin" : deInicio), planoDe,
      busto: id => { const x = catalogo.catalogo.get(id); return x && /\.(webp|png|jpg)$/i.test(x.ficha.fotos.busto) && !/no-hay/.test(x.ficha.fotos.busto) ? new URL(x.ficha.fotos.busto, x.base).href : null; },
      libre: id => ahora.current.puedeUsar(id), comprar: ahora.current.alComprar ? (id, nombre) => ahora.current.alComprar?.(id, nombre) : null,
      recientes: () => leerRecientes().filter(id => ahora.current.puedeUsar(id)), anota: anotarReciente, favoritos: () => [...leerFavoritos(jugador)], guardaFavoritos: l => guardarFavoritos(jugador, new Set(l)),
      carta: (e, f, grande) => pintaCarta(e, f, grande, ahora.current.puedeUsar(f.id)),
      elegir: f => { if (pared) foroMenu.current?.fiesta(); ahora.current.onGuardar(figura(f)); }, salir: () => ahora.current.onSalir(),
      album: pared ? id => ir("coleccion", "p." + id) : null, filtros: (f, saga, actual) => setFiltros({ f, saga, actual }),
    });
    return () => { nucleo.current = null; n.quita(); };
  }, [todos, catalogo, jugador, pared, mia]);
  // Al comprar ahí mismo, la carta deja de estar en sombra.
  const libres = todos.reduce((s, p) => s + p.formas.filter(f => puedeUsar(f.id)).length, 0), habia = useRef(libres);
  useEffect(() => { if (habia.current !== libres) { habia.current = libres; nucleo.current?.refresca(); } }, [libres]);

  return <>
    <div ref={raiz} className="nv" data-niv="1">
      <div className="n-fondo" aria-hidden="true"><i><b /></i><i><b /></i></div><div className="n-chispas" aria-hidden="true" />
      <iframe className="n-lienzo" src={ESCENA} title="Personaje en 3D" tabIndex={-1} />
      <div className="n-toca" role="img" aria-label="Personaje en 3D. Arrastra para girarlo" />
      <header>
        <button type="button" className="n-atras" aria-label="Regresar"><b className="bt o" /><span>Atrás</span></button>
        <nav className="n-ruta" aria-label="Dónde estás" />
        <label className="n-busca"><span className="lupa" aria-hidden="true" /><input className="n-texto" type="search" placeholder="Busca a quien quieras" aria-label="Buscar personaje" autoComplete="off" spellCheck={false} maxLength={60} enterKeyHint="search" /></label>
        <button type="button" className="n-fav" aria-pressed="false" aria-label="Favorito" data-sin-clic=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z" /></svg></button>
      </header>
      <section className="n-n1" aria-label="Sagas"><div className="n-rapidos" /><div className="n-cSagas carrusel" /><div className="dato n-dSaga" aria-live="polite" /></section>
      <section className="n-n2" aria-label="Personajes"><div className="n-grupos" /><div className="n-cGente carrusel" /><div className="dato n-dGente" aria-live="polite" /></section>
      <section className="n-n3" aria-label="Versiones">
        <div className="n-ficha" aria-live="polite" /><button className="n-cartaG" type="button" aria-label="Voltear la carta" data-sin-clic="" /><div className="n-datos" /><div className="n-estilos" role="group" aria-label="Trajes de esta variante" />
        <div className="n-vista" role="group" aria-label="Cómo verlo"><button type="button" data-v="3d" data-sin-clic="">Figura 3D</button><button type="button" data-v="carta" data-sin-clic="">Carta</button><button type="button" data-v="cerca" data-sin-clic="">Acercar</button>{pared && <button type="button" data-v="album">Álbum</button>}</div>
        <div className="n-cForma carrusel" />
      </section>
      <section className="n-n4" aria-label="Personalización"><div className="n-taller" /></section>
      <footer className="n-botones" />
      <div className="n-listo" role="dialog" aria-modal="true" aria-label="Personaje elegido" hidden /><div className="n-aviso" role="status" />
    </div>
    {filtros && <div className="pz sp nv-filtros"><BuscarMazo todos={todos.map(p => p.principal)} inicial={filtros.f} saga={filtros.saga} actual={filtros.actual.principal} puedeUsar={puedeUsar}
      alCerrar={(f, p) => { setFiltros(null); nucleo.current?.filtra(f, p?.id); }} /></div>}
  </>;
}
