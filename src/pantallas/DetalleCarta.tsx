// La carta abierta: su frente que gira, su ficha y lo que se puede hacer con ella (comprar, descartar). La usan el álbum y la biblioteca.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { arteComodin } from "../app/portadas";
import { useGiroLibre } from "../app/giroLibre";
import { sonar } from "../app/sonido";
import { BIOS } from "../content/bios";
import { fotoEspecial } from "../content/cartasEspeciales";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { cartaV2, NOMBRE_EDICION } from "../content/cartasV2";
import { esLibre, type PersonajeEnVenta } from "../content/personajesTienda";
import { PAGO_REPETIDA, TOPE_COMODIN } from "../content/tienda";
import { nombreSaga, numeroAlbum, totalAlbum, type CatalogoV3 } from "../personajes/integracion";
import { FichaPelea } from "../personajes/Sello";
import { comprarPersonajes, descartarRepetidas, pagoDescarte, reponerComodin, useTienda, type Descarte } from "../servicios/tienda";
import { CartaFrente } from "./Apertura";
import { BioPersonaje, FiguraBio } from "./BioPersonaje";
import { CartaOculta, REVERSO } from "./CartaPersonaje";
import { Habilidades } from "./CartaV2";
import type { CartaAlbum } from "./coleccionDatos";
import { aviso, confirmar } from "./comun";
import { AuraViva, BrilloVivo, useLlegada } from "./AlbumPiezas";
import { inclina } from "./albumMotion";
import { LogoSeccion } from "./Sagas";
import { SubPestanas } from "./SeccionMenu";
import { BotonMando } from "./azotea/Mando";
import { useSostener } from "./azotea/sostener";
import "./tienda.css";
import "./coleccion.css";

const monedas = (n: number) => `${n.toLocaleString("es-MX")} ${n === 1 ? "moneda" : "monedas"}`;

/** Comprar y descartar, con su pregunta y su aviso. */
export function useAccionesCarta(ofertas: readonly PersonajeEnVenta[]) {
  const t = useTienda(), [ocupado, setOcupado] = useState(false);
  const hacer = async (f: () => Promise<void>) => {
    if (ocupado) return;
    setOcupado(true);
    try { await f(); } catch { sonar("error"); aviso("No se pudo completar. Revisa tu conexión."); } finally { setOcupado(false); }
  };
  const descartar = (l: Descarte[], pregunta: string) => hacer(async () => {
    const n = l.reduce((s, x) => s + x.cuantas, 0);
    if (!await confirmar({ titulo: pregunta, texto: `Recibes ${monedas(pagoDescarte(l))} por ${n === 1 ? "una carta repetida" : `${n} cartas repetidas`}. Siempre te quedas con una de cada una.`, si: "Descartar", no: "Ahora no" })) return;
    const r = await descartarRepetidas(l);
    if (typeof r === "string") { sonar("error"); aviso(r); return; }
    sonar("exito"); aviso(`Ganaste ${monedas(r)}.`);
  });
  const comprar = (c: CartaAlbum, precio: number, pregunta: boolean) => hacer(async () => {
    if (t.monedas < precio) { sonar("error"); aviso(`Te faltan ${monedas(precio - t.monedas)}.`); return; }
    if (pregunta && !await confirmar({ titulo: `¿Comprar ${c.nombre}?`, texto: `Cuesta ${monedas(precio)}.`, si: "Comprar", no: "Ahora no" })) return;
    const r = c.tipo === "comodin" ? await reponerComodin(c.id) : await comprarPersonajes("carta", c.id, precio, ofertas);
    if (typeof r === "string") { sonar("error"); aviso(r); return; }
    sonar("exito"); aviso(`${c.nombre} ya es tuyo.`);
  });
  return { ocupado, descartar, comprar };
}

export const Frente = ({ c }: { c: CartaAlbum }) => !c.mia ? <CartaOculta nombre={c.nombre} nivel={c.edicion} figura={c.tipo === "personaje" ? c.tarjeta.foto : null} arte={c.tipo === "coleccionable" ? fotoEspecial(c.id) : c.tipo === "comodin" ? arteComodin(c.id) ?? `${import.meta.env.BASE_URL}arte/tienda/${c.comodin.arte}` : null} /> : c.tipo === "personaje" ? <CartaFrente c={{ tipo: "personaje", id: c.id, rareza: c.rareza }} personaje={c.tarjeta} />
  : c.tipo === "coleccionable" ? <CartaFrente c={{ tipo: "coleccionable", id: c.id, rareza: c.rareza }} /> : <CartaFrente c={{ tipo: "comodin", id: c.id, especial: c.comodin.especial }} />;

/** Lo único que se compra suelto: comodines y los trajes secundarios que no tienes. */
export function precioDe(c: CartaAlbum, reposicion: Readonly<Record<string, number>>, ofertas: readonly PersonajeEnVenta[], tengo: ReadonlySet<string>): number | undefined {
  if (c.tipo === "comodin") return c.cuantas < TOPE_COMODIN ? reposicion[c.id] : undefined;
  return c.tipo === "personaje" && !esLibre(c.id) && !tengo.has(c.id) ? ofertas.find(o => o.id === c.id)?.precio : undefined;
}

const AUTORES = { "Cómic": "Autores", "Película": "Dirección", "Serie": "Creada por" } as const;
export function Detalle({ c, catalogo, precio, ocupado, alPasar, alComprar, alDescartar, alCerrar, alVerPagina }: { /** Ir a la página de este personaje en el álbum. */ alVerPagina?: () => void; c: CartaAlbum; catalogo: CatalogoV3 | null; precio?: number; ocupado: boolean;
  /** Ver la anterior o la siguiente sin cerrar. */ alPasar?: (d: number) => void; alComprar: (c: CartaAlbum, precio: number, pregunta: boolean) => void; alDescartar: (l: Descarte[], pregunta: string) => void; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  const giro = useRef<HTMLSpanElement>(null), caja = useRef<HTMLDivElement>(null), [medias, setMedias] = useState(0);
  useEffect(() => setMedias(0), [c.clave]);
  useGiroLibre(giro, n => { sonar("voltear"); setMedias(x => x + n); });
  useLlegada(caja, giro);
  const conBio = c.tipo === "personaje" && !!BIOS[c.id] && !!catalogo, [vista, setVista] = useState<"datos" | "pelea" | "bio">("datos"), bio = conBio && vista === "bio", pelea = c.tipo === "personaje" && vista === "pelea";
  // La pregunta va encima: primero se cierra la vitrina.
  const cerrarY = (f: () => void) => { dialogo.current?.close(); f(); };
  const sostener = useSostener(() => { if (precio) cerrarY(() => alComprar(c, precio, false)); }, () => { if (precio) cerrarY(() => alComprar(c, precio, true)); });
  const e = c.tipo === "coleccionable" ? c.especial : null, h = c.tipo === "personaje" ? FICHAS_PERSONAJES[c.id] : undefined, numero = c.tipo === "personaje" ? numeroAlbum(c.id) : undefined, v2 = c.tipo === "personaje" ? cartaV2(c.id) : undefined;
  return <dialog ref={dialogo} className="t-album-detalle ap-vitrina ce-vitrina" role="dialog" aria-modal="true" aria-label={c.nombre}
    onClose={alCerrar} onClick={ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); }}>
    <div className="ap-vitrina-arte">{bio ? <FiguraBio key={c.id} id={c.id} catalogo={catalogo!} /> : <div ref={caja} className="t-album-carta" {...inclina}><span key={c.clave} ref={giro} className="co-giro" style={{ "--giro": medias * 180 + "deg" } as CSSProperties}><span className="co-cara"><AuraViva nivel={c.edicion} /><Frente c={c} /><BrilloVivo nivel={c.edicion} /></span><img className="co-cara co-dorso" src={REVERSO} alt="" /></span>{c.cuantas > 0 && <span className="t-album-copias" aria-hidden="true">×{c.cuantas}</span>}</div>}</div>
    <div className="ap-vitrina-info">
      {c.tipo !== "comodin" && <div className="ap-vitrina-saga"><LogoSeccion id={c.saga} nombre={nombreSaga(c.saga)} /></div>}
      <h2>{c.nombre}</h2>
      <p className="co-ficha" data-rareza={c.edicion}><b>{NOMBRE_EDICION[c.edicion]}</b><span>{c.cuantas ? c.cuantas === 1 ? "Tienes 1" : `Tienes ${c.cuantas}` : c.mia ? "Desbloqueado" : "Te falta"}</span>{numero && <span>N.º {numero} de {totalAlbum()}</span>}</p>
      {c.tipo === "personaje" && <SubPestanas chico boton="t" etiqueta="Qué ver" valor={bio || pelea ? vista : "datos"} opciones={[{ id: "datos", texto: "Datos" }, { id: "pelea", texto: "Pelea" }, ...(conBio ? [{ id: "bio" as const, texto: "Bio" }] : [])]} alElegir={v => { sonar("tic"); setVista(v); }} />}
      {pelea && <FichaPelea id={c.id} />}
      {bio && <BioPersonaje id={c.id} catalogo={catalogo!} />}
      {e && <dl className="ce-ficha">
        <div><dt>{e.tipo}</dt><dd>{e.numero ?? e.titulo}</dd></div>
        <div><dt>{e.tipo === "Cómic" ? "Publicado" : "Estreno"}</dt><dd>{e.fecha}</dd></div>
        <div><dt>{AUTORES[e.tipo]}</dt><dd>{e.autores}</dd></div>
        <div><dt>Salen</dt><dd>{e.personajes}</dd></div>
        {e.primera && <div><dt>Primera aparición</dt><dd>{e.primera}</dd></div>}
        <div className="ce-dato"><dt>Dato curioso</dt><dd>{e.dato}</dd></div>
      </dl>}
      {v2 && !bio && !pelea && <Habilidades id={c.id} />}
      {h && !bio && !pelea && <dl className="ce-ficha">
        {v2?.real && <div><dt>Nombre real</dt><dd>{v2.real}</dd></div>}
        <div><dt>Quién es</dt><dd>{h.descripcion}</dd></div>
        <div><dt>Primera aparición</dt><dd>{h.primera}</dd></div>
        {h.autores && <div><dt>Creado por</dt><dd>{h.autores}</dd></div>}
        <div className="ce-dato"><dt>Dato curioso</dt><dd>{h.dato}</dd></div>
      </dl>}
      {c.tipo === "comodin" && <p className="co-texto">{c.comodin.efecto}</p>}
      <div className="co-botones">
        {c.cuantas > 1 && <BotonMando b="c" disabled={ocupado} onClick={() => cerrarY(() => alDescartar([{ tipo: c.tipo, id: c.id, rareza: c.rareza, cuantas: 1 }], "¿Descartar una repetida?"))}>Descartar una · +{PAGO_REPETIDA[c.rareza]}</BotonMando>}
        {precio && <BotonMando b="x" disabled={ocupado} {...sostener}>{`Comprar · ${precio}`}</BotonMando>}
        {alPasar && <div className="co-pasar"><button type="button" className="sm-b" data-ir="izq" onClick={() => alPasar(-1)}>Anterior</button><button type="button" className="sm-b" data-ir="der" onClick={() => alPasar(1)}>Siguiente</button></div>}
        {alVerPagina && <button type="button" className="sm-b si" onClick={() => cerrarY(alVerPagina)}>Ver en el álbum</button>}
        <BotonMando b="o" onClick={() => dialogo.current?.close()}>Cerrar</BotonMando>
      </div>
    </div>
  </dialog>;
}
