// El menú del botón ALV (Elías, 26 dic 2026): como la guía de una consola, con el estilo de los demás menús. Tu personaje en
// grande, los perfiles de este aparato para cambiar con un toque y las secciones con su arte. Va dentro del mando y gira con él.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { claveArchivo, type ColorJugador } from "../../app/colorJugador";
import { FotoFigura, semillaDe } from "../../app/figura3d";
import { useForma } from "../../app/forma";
import { srcLogoMando } from "../../app/estiloBotones";
import { useSesion } from "../../app/sesion";
import { ARTE_FORMAS } from "../../content/arteRetos";
import { hayNube } from "../../servicios/cliente";
import type { Miembro } from "../../servicios/enlace";
import { almacenDemo, juntarPerfiles, leerGuardados, perfilesNube, slugPerfil, type PerfilGuardado } from "../../servicios/perfiles";
import { leerCuentaAparte, perfilDeCuenta, SLUG_CUENTA } from "../../servicios/cuentaAparte";
import { Ficha } from "../azotea/Mando";
import { abrirChat, useHubVivo } from "../../app/hubVivo";
import { Contador, Globo } from "../chat/BotonesChat";
import { Retrato } from "../comun";
import { MedallonNivel } from "../medallon/MedallonNivel";
import { srcArte } from "../TarjetasConfig";
import { TARJETAS } from "./catalogoMando";
import { DibujoMando } from "./DibujoMando";
import { usePuedeEmpezar } from "../../app/anfitrion";
import { useAjustesMando } from "./MandoCelular";
import "./menu-alv.css";

export type OpcionAlv = "mando" | "juegos" | "sala" | "tu" | "modo";
const NOMBRE_FORMA = { mando: "Con pantalla", solo: "En mi celular", rapido: "Juego rápido" } as const;

/** Los demás perfiles, sin el que está puesto. */
export const otrosPerfiles = (lista: PerfilGuardado[], nombre: string) => { const yo = slugPerfil(nombre); return lista.filter(p => p.slug !== yo); };

/** Portadas que van pasando en la tarjeta de Juegos: seis al azar, distintas cada vez que se abre. */
function Portadas() {
  const artes = useMemo(() => TARJETAS.flatMap(t => t.arte ? [t.arte] : []).sort(() => Math.random() - .5).slice(0, 6), []), [n, setN] = useState(0);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const r = setInterval(() => setN(x => (x + 1) % artes.length), 2600); return () => clearInterval(r); }, [artes]);
  // Solo la que se ve y la que sigue: el celular no baja las seis de golpe.
  return <span className="ga-arte">{artes.map((a, i) => (i === n || i === (n + 1) % artes.length || i === (n + artes.length - 1) % artes.length) && <img key={a} src={srcArte(a)} alt="" className={i === n ? "ve" : ""} draggable={false} decoding="async" />)}</span>;
}

export function MenuAlv({ yo, miembros, codigo, color, enPartida, alElegir, alPerfil, alCerrar, completa }: {
  yo?: Miembro; miembros: Miembro[]; codigo: string; color: ColorJugador | null; enPartida: boolean; completa: { activa: boolean; sirve: boolean; tocar: () => void };
  alElegir: (o: OpcionAlv) => void; /** Sin perfil: escribir otro nombre. */ alPerfil: (p?: PerfilGuardado) => void; alCerrar: () => void;
}) {
  const { sinLeer } = useHubVivo(), puede = usePuedeEmpezar(), s = useSesion(), a = useAjustesMando(), forma = useForma() ?? "mando", caja = useRef<HTMLDivElement>(null), [sale, setSale] = useState(false);
  const [guardados] = useState(() => leerGuardados(hayNube ? undefined : almacenDemo())), [nube, setNube] = useState<PerfilGuardado[] | null>(null);
  useEffect(() => { let v = true; void perfilesNube(codigo).then(n => { if (v && n) setNube(n); }); return () => { v = false; }; }, [codigo]);
  const nombre = yo?.nombre ?? s.nombre, [aparte] = useState(() => leerCuentaAparte()), otros = [...perfilDeCuenta(aparte, nombre), ...otrosPerfiles(juntarPerfiles(guardados, nube), nombre)], dentro = new Set(miembros.map(m => slugPerfil(m.nombre)));
  useEffect(() => { caja.current?.focus(); }, []);
  // Se cierra hacia el logo y luego hace lo que se tocó.
  const salir = (luego: () => void) => { if (sale) return; setSale(true); setTimeout(luego, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170); };
  const ir = (o: OpcionAlv) => () => salir(() => alElegir(o));
  const orden = (i: number) => ({ "--i": i } as CSSProperties);
  return (
    <div ref={caja} className={"ga" + (sale ? " sale" : "")} role="dialog" aria-modal="true" aria-label="Menú de ALV" tabIndex={-1} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); salir(alCerrar); } }}>
      <span className="ga-pared" aria-hidden="true" />
      <button type="button" className="ga-tu" onClick={ir("tu")} aria-label={`Tú: ${nombre}. Personaje, tienda y ajustes`}>
        <img className="ga-logo" src={srcLogoMando(a.logo)} alt="" draggable={false} />
        <span className="ga-luz" aria-hidden="true" />
        <img className="ga-pedestal" src={srcArte(`lobby/pedestal-${color ? claveArchivo(color) : "azul"}.webp`)} alt="" draggable={false} />
        <span className="ga-fig"><FotoFigura figura={yo?.figura} semilla={yo?.figura ? undefined : semillaDe(yo?.id ?? s.uid)} size={200} nombre={nombre} /></span>
        <span className="ga-placa"><b>{nombre}</b><small>Nivel {s.nivel} · Ver lo mío</small></span>
      </button>
      <section className="ga-perfiles" aria-label="Cambiar de perfil">
        <h2>{enPartida ? "Perfiles: al terminar la partida" : "Cambiar de perfil"}</h2>
        <ul>
          {otros.map((p, i) => <li key={p.slug} style={orden(i)}><button type="button" disabled={enPartida} onClick={() => salir(() => alPerfil(p))} aria-label={`Entrar como ${p.nombre}`}>
            <MedallonNivel id={p.slug} figura={p.figura ?? null} nivel={p.nivel ?? null} tamano="var(--med)" /><b>{p.nombre}</b>{p.slug === SLUG_CUENTA ? <i>Tu cuenta</i> : dentro.has(p.slug) && <i>En la sala</i>}</button></li>)}
          <li style={orden(otros.length)}><button type="button" disabled={enPartida} onClick={() => salir(() => alPerfil())}><span className="ga-mas" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg></span><b>Ver todos</b></button></li>
        </ul>
      </section>
      <div className={"ga-tarjetas" + (puede ? "" : " sin-modo")}>
        <button type="button" className="ga-t juegos" style={orden(0)} onClick={ir("juegos")}><Portadas /><span className="ga-txt"><b>Juegos</b><small>{TARJETAS.length} para escoger</small></span></button>
        <button type="button" className="ga-t sala" style={orden(1)} onClick={ir("sala")}><span className="ga-arte"><img className="ve" src={srcArte("lobby/fondo-cuarto-1100.webp")} alt="" draggable={false} decoding="async" /></span><span className="ga-caras">{miembros.slice(0, 4).map(m => <Retrato key={m.id} id={m.id} figura={m.figura} nombre={m.nombre} size={54} />)}{miembros.length > 4 && <em>+{miembros.length - 4}</em>}</span><span className="ga-txt"><b>Sala</b><small>{codigo} · {miembros.length === 1 ? "solo tú" : `son ${miembros.length}`}</small></span></button>
        {puede && <button type="button" className="ga-t modo" style={orden(2)} onClick={ir("modo")}><span className="ga-arte"><img className="ve" src={srcArte(ARTE_FORMAS[forma]!)} alt="" draggable={false} decoding="async" /></span><span className="ga-txt"><b>Modo</b><small>{NOMBRE_FORMA[forma]}</small></span></button>}
        <button type="button" className="ga-t control" style={orden(3)} onClick={ir("mando")}><DibujoMando a={a} r={null} /><span className="ga-txt"><b>Mando</b><small>Tus botones</small></span></button>
      </div>
      {completa.sirve && <button type="button" className="ga-completa" data-completa aria-label={completa.activa ? "Salir de pantalla completa" : "Pantalla completa"} onClick={completa.tocar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={completa.activa ? "M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" : "M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"} /></svg></button>}
      <button type="button" className={"ga-completa" + (completa.sirve ? " ga-chat" : "")} data-chat aria-label={sinLeer ? `Chat, ${sinLeer} sin leer` : "Chat"} onClick={() => salir(() => { alCerrar(); void abrirChat(true); })}><Globo /><Contador n={sinLeer} /></button>
      <button type="button" className="ga-cerrar" data-b="o" aria-label="Cerrar el menú" onClick={() => salir(alCerrar)}><Ficha b="o" /></button>
    </div>
  );
}
