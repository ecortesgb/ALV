// La Colección en su propia sección (Elías, 27 dic 2026: «mover el coleccionador fuera de la tienda … y que se divida por
// rarezas, sagas, etc»). A la izquierda, los apartados con su avance; a la derecha, hojas de cartas que caben sin bajar.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sonar } from "../app/sonido";
import { arteComodin, versionPortadas } from "../app/portadas";
import { fotoEspecial } from "../content/cartasEspeciales";
import { ir } from "../app/rutas";
import { NOMBRE_RAREZA, type Rareza } from "../content/rarezas";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { FichaPelea } from "../personajes/Sello";
import { esLibre, ofertasPersonajes, type PersonajeEnVenta } from "../content/personajesTienda";
import { PAGO_REPETIDA, TOPE_COMODIN } from "../content/tienda";
import { RAREZAS } from "../engine/sobresTienda";
import { banderaV3, cartasUnicas, categorias, nombreSaga, tarjetas, useEstadoCatalogoV3, type CatalogoV3 } from "../personajes/integracion";
import { cargarTienda, comprarPersonajes, descartarRepetidas, marcarVistas, pagoDescarte, reponerComodin, useTienda, type Descarte } from "../servicios/tienda";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { BIOS } from "../content/bios";
import { CartaFrente } from "./Apertura";
import { BioPersonaje, FiguraBio } from "./BioPersonaje";
import { CartaOculta, REVERSO } from "./CartaPersonaje";
import { acomodo, armarAlbum, avance, filtrarAlbum, repetidas, SAGA_COMODINES, type CartaAlbum, type EstadoAlbum, type TipoAlbum } from "./coleccionDatos";
import { aviso, confirmar } from "./comun";
import { LogoSeccion } from "./Sagas";
import { SeccionMenu, SubPestanas } from "./SeccionMenu";
import { BotonMando, PistaEje } from "./azotea/Mando";
import { useSostener } from "./azotea/sostener";
import { useGiroLibre } from "../app/giroLibre";
import "./tienda.css";
import "./coleccion.css";

type Vista = "rareza" | "saga" | "repetidas";
const VISTAS: { id: Vista; texto: string }[] = [{ id: "rareza", texto: "Rarezas" }, { id: "saga", texto: "Sagas" }, { id: "repetidas", texto: "Repetidas" }];
const TIPOS: { id: TipoAlbum | "todo"; texto: string }[] = [{ id: "todo", texto: "Todo" }, { id: "personaje", texto: "Personajes" }, { id: "coleccionable", texto: "Coleccionables" }, { id: "comodin", texto: "Comodines" }];
const ESTADOS: readonly EstadoAlbum[] = ["todas", "mias", "faltan"];
const NOMBRE_ESTADO: Record<EstadoAlbum, string> = { todas: "Todas", mias: "Las que tengo", faltan: "Las que faltan" };
const NOMBRE_TIPO: Record<TipoAlbum, string> = { personaje: "Personaje", coleccionable: "Coleccionable", comodin: "Comodín" };
const monedas = (n: number) => `${n.toLocaleString("es-MX")} ${n === 1 ? "moneda" : "monedas"}`;

export function Coleccion() {
  const t = useTienda();
  const { catalogo, estado: carga, reintentar } = useEstadoCatalogoV3();
  const personajes = useMemo(() => catalogo ? cartasUnicas(tarjetas(catalogo.catalogo)) : [], [catalogo]);
  const [vista, setVista] = useState<Vista>("rareza");
  const [rareza, setRareza] = useState<Rareza>("legendaria");
  const [saga, setSaga] = useState<string>("marvel");
  const [tipo, setTipo] = useState<TipoAlbum | "todo">("todo");
  const [estado, setEstado] = useState<EstadoAlbum>("todas");
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { void cargarTienda(); return marcarVistas; }, []);

  const portadas = versionPortadas(); // los coleccionables solo salen cuando ya llegó su foto
  const todas = useMemo(() => armarAlbum(personajes, t.cartas ?? {}, t.comodines), [personajes, t.cartas, t.comodines, portadas]);
  const sagas = useMemo(() => {
    const hay = new Set(todas.map(c => c.saga)), orden = categorias(personajes, new Set()).map(s => s.id).filter(id => hay.delete(id));
    hay.delete(SAGA_COMODINES);
    return [...orden, ...hay, SAGA_COMODINES];
  }, [todas, personajes]);
  const enSaga = sagas.includes(saga) ? saga : sagas[0]!;
  const buscando = texto.trim() !== "";
  const deTipo = tipo === "todo" ? undefined : tipo;
  const lista = vista === "repetidas" ? filtrarAlbum(todas, { tipo: deTipo }).filter(c => c.cuantas > 1)
    : filtrarAlbum(todas, buscando ? { tipo: deTipo, estado, texto } : { tipo: deTipo, estado, ...(vista === "rareza" ? { rareza } : { saga: enSaga }) });
  const total = avance(todas), sobran = repetidas(todas), pago = pagoDescarte(sobran);
  const carta = todas.find(c => c.clave === abierta), aqui = lista.findIndex(c => c.clave === abierta);
  const mias = lista.filter(c => c.cuantas), otraCarta = (d: number) => { sonar("tic"); setAbierta(mias[(mias.findIndex(c => c.clave === abierta) + d + mias.length) % mias.length]!.clave); };
  const ofertas = useMemo(() => t.demo ? ofertasPersonajes(personajes) : t.catalogoPersonajes ?? [], [t.demo, t.catalogoPersonajes, personajes]);

  // La palanca derecha pasa de rareza o de saga sin salir de las cartas (Elías, 27 dic 2026).
  const apartados: readonly string[] = vista === "rareza" ? [...RAREZAS].reverse() : vista === "saga" ? sagas : [], en = apartados.indexOf(vista === "rareza" ? rareza : enSaga);
  const haciaApartado = (id: string) => { const n = apartados.length, k = apartados.indexOf(id); return n < 2 ? undefined : [k === (en - 1 + n) % n && "varr", k === (en + 1) % n && "vaba"].filter(Boolean).join(" ") || undefined; };
  const lado = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = lado.current, e = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (!c || !e) return;
    const a = c.getBoundingClientRect(), b = e.getBoundingClientRect();
    c.scrollBy({ top: b.top + b.height / 2 - a.top - a.height / 2, left: b.left + b.width / 2 - a.left - a.width / 2, behavior: "smooth" });
  }, [vista, rareza, enSaga]);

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

  // La que falta no se abre (Elías, 27 dic 2026): si se vende suelta, se ofrece; si no, sale en los sobres.
  const abrir = (c: CartaAlbum) => {
    if (c.cuantas) { sonar("voltear"); setAbierta(c.clave); return; }
    const precio = precioDe(c, t.preciosReposicion, ofertas, t.personajes);
    if (precio) void comprar(c, precio, true); else { sonar("tic"); aviso("Esta carta sale en los sobres."); }
  };

  return (
    <SeccionMenu clase="t-coleccionador" activa="coleccion" titulo="Colección"
      subs={<SubPestanas hombros etiqueta="Cómo ver la colección" valor={vista} opciones={VISTAS} alElegir={v => { sonar("clic"); setVista(v); setTexto(""); }} />}
      extra={<p className="co-total" aria-label={`Tienes ${total.mias} de ${total.total} cartas`}><strong>{total.mias}<small> / {total.total}</small></strong><progress value={total.mias} max={total.total} /></p>}
      fijo={carta && carta.cuantas > 0 && <Detalle c={carta} catalogo={catalogo} alPasar={aqui >= 0 && mias.length > 1 ? otraCarta : undefined} ocupado={ocupado} precio={precioDe(carta, t.preciosReposicion, ofertas, t.personajes)} alComprar={comprar} alDescartar={descartar} alCerrar={() => setAbierta(null)} />}>
      <div className="co-cuerpo" data-vista={vista}>
        {vista === "repetidas" ? <aside className="pf-bloque co-lado co-cambio" aria-label="Cambiar repetidas">
          <h2>{sobran.length ? `${sobran.reduce((s, x) => s + x.cuantas, 0)} repetidas` : "Sin repetidas"}</h2>
          <ul>{RAREZAS.map(r => <li key={r} data-rareza={r}><b>{NOMBRE_RAREZA[r]}</b><span>{monedas(PAGO_REPETIDA[r])} c/u</span></li>)}</ul>
          <BotonMando b="c" disabled={!sobran.length || ocupado} onClick={() => void descartar(sobran, "¿Descartar todas tus repetidas?")}>{sobran.length ? `Descartar todas · ${pago}` : "Nada que descartar"}</BotonMando>
          <p>Los comodines repetidos se guardan para jugar. Puedes descartarlos uno por uno.</p>
        </aside>
          : <nav ref={lado} className="pf-bloque co-lado sm-desliza" aria-label={vista === "rareza" ? "Rarezas" : "Sagas"}>
            {vista === "rareza" ? [...RAREZAS].reverse().map(r => <Apartado key={r} hacia={haciaApartado(r)} rareza={r} activo={!buscando && r === rareza} a={avance(filtrarAlbum(todas, { rareza: r }))} nombre={NOMBRE_RAREZA[r]} alElegir={() => { setRareza(r); setTexto(""); }} />)
              : sagas.map(id => <Apartado key={id} hacia={haciaApartado(id)} saga={id} activo={!buscando && id === enSaga} a={avance(filtrarAlbum(todas, { saga: id }))} nombre={id === SAGA_COMODINES ? "Comodines" : nombreSaga(id)} alElegir={() => { setSaga(id); setTexto(""); }} />)}
          </nav>}
        {vista !== "repetidas" && <PistaEje con="palanca" eje="v" />}
        <section className="pf-bloque co-hoja" aria-label="Cartas">
          <div className="co-filtros">
            <SubPestanas chico flechas={["vizq", "vder"]} etiqueta="Tipo de carta" valor={tipo} opciones={TIPOS} alElegir={x => { sonar("tic"); setTipo(x); }} />
            {vista !== "repetidas" && <div className="co-busca">
              <input type="search" aria-label="Buscar en toda la colección" value={texto} maxLength={60} onChange={e => setTexto(e.target.value)} placeholder="Buscar" />
              <BotonMando b="t" aria-label={`Viendo: ${NOMBRE_ESTADO[estado]}. Cambiar`} onClick={() => { sonar("tic"); setEstado(ESTADOS[(ESTADOS.indexOf(estado) + 1) % ESTADOS.length]!); }}>{NOMBRE_ESTADO[estado]}</BotonMando>
            </div>}
          </div>
          {!catalogo && tipo !== "comodin" && !(vista === "saga" && enSaga === SAGA_COMODINES) ? <div className="co-nada" role="status">
            {carga === "cargando" ? <p>Cargando cartas…</p> : <><p>Los personajes no están disponibles en esta sesión.</p>{banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}</>}
          </div> : lista.length ? <Hojas key={[vista, rareza, enSaga, tipo, estado, texto].join("|")} lista={lista} nuevas={t.nuevas} alAbrir={abrir} />
            : <div className="co-nada" role="status"><p>{vista === "repetidas" ? "Todavía no tienes cartas repetidas de este tipo." : estado === "mias" && !buscando ? "Aún no tienes cartas de este apartado. Salen en los sobres." : "No hay cartas con este filtro."}</p>
              {estado === "mias" && !buscando && vista !== "repetidas" && <button type="button" className="sm-b si" onClick={() => ir("tienda")}>Ir a los sobres</button>}</div>}
        </section>
      </div>
    </SeccionMenu>
  );
}

function Apartado({ nombre, rareza, saga, activo, a, hacia, alElegir }: { nombre: string; /** Palanca derecha: cuál lo elige. */ hacia?: string; rareza?: Rareza; saga?: string; activo: boolean; a: { mias: number; total: number }; alElegir: () => void }) {
  return <button type="button" className="co-apartado" data-ir={hacia} data-rareza={rareza} aria-pressed={activo} onClick={() => { sonar("tic"); alElegir(); }}>
    <span className="co-nombre">{saga && saga !== SAGA_COMODINES ? <LogoSeccion id={saga} nombre={nombre} /> : nombre}</span>
    <span className="co-cuenta">{a.mias} / {a.total}</span>
    <progress value={a.mias} max={a.total || 1} aria-label={`Avance de ${nombre}`} />
  </button>;
}

/** Hojas de cartas: caben las que quepan y se pasa a la siguiente con el dedo o las flechas. */
function Hojas({ lista, nuevas, alAbrir }: { lista: readonly CartaAlbum[]; nuevas: ReadonlySet<string>; alAbrir: (c: CartaAlbum) => void }) {
  const caja = useRef<HTMLDivElement>(null), toque = useRef<number | null>(null), deslizo = useRef(false);
  const [m, setM] = useState({ columnas: 1, filas: 1, carta: 0 });
  const [primera, setPrimera] = useState(0);
  useLayoutEffect(() => {
    const c = caja.current; if (!c) return;
    const medir = () => setM(acomodo(c.clientWidth - 20, c.clientHeight - 14, c.clientWidth < 560 ? 88 : 132, 10));
    medir();
    const ro = new ResizeObserver(medir); ro.observe(c); return () => ro.disconnect();
  }, []);
  const porHoja = m.columnas * m.filas, hojas = Math.ceil(lista.length / porHoja), hoja = Math.min(Math.floor(primera / porHoja), hojas - 1);
  const enfocar = useRef<"primera" | "ultima" | null>(null);
  const pasar = (d: number) => { const h = hoja + d; if (h < 0 || h >= hojas) return; sonar("tic"); if (caja.current?.contains(document.activeElement)) enfocar.current = d > 0 ? "primera" : "ultima"; setPrimera(h * porHoja); };
  // Con el control, al cambiar de hoja se sigue en la carta de esa orilla.
  useEffect(() => { const l = caja.current?.querySelectorAll<HTMLElement>(".co-carta"), e = enfocar.current; enfocar.current = null; if (e && l?.length) l[e === "primera" ? 0 : Math.min(m.columnas, l.length) - 1]!.focus(); }, [hoja]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div ref={caja} className="co-cartas" data-hojas onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; }}
      onPointerUp={e => { const d = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(d) > 45) { deslizo.current = true; pasar(d < 0 ? 1 : -1); } }} onPointerCancel={() => { toque.current = null; }}>
      {m.carta > 0 && <ul key={hoja} style={{ "--cw": `${m.carta}px`, "--cc": m.columnas } as CSSProperties}>
        {lista.slice(hoja * porHoja, (hoja + 1) * porHoja).map((c, k) => <li key={c.clave}>
          <button type="button" data-primero={k ? undefined : ""} className="co-carta" data-rareza={c.rareza} onClick={() => { if (!deslizo.current) alAbrir(c); deslizo.current = false; }}
            aria-label={`${c.nombre}, ${NOMBRE_TIPO[c.tipo]}, ${NOMBRE_RAREZA[c.rareza]}, ${c.cuantas ? `tienes ${c.cuantas}` : "te falta"}${c.cuantas ? ". Ver carta" : ""}`}>
            <Frente c={c} />
            {c.cuantas > 1 && <span className="t-album-copias" aria-hidden="true">×{c.cuantas}</span>}
            {nuevas.has(c.clave) && <span className="t-cuantas nueva" aria-hidden="true">¡Nueva!</span>}
          </button>
        </li>)}
      </ul>}
    </div>
    {/* Siempre ocupa su lugar: si apareciera y desapareciera, el alto cambiaría y las cartas se volverían a acomodar sin parar. */}
    <nav className="co-hojas" aria-label="Hojas" style={{ visibility: hojas > 1 ? undefined : "hidden" }}>
      <button type="button" className="sm-b" data-orilla="izq" disabled={hoja === 0} onClick={() => pasar(-1)}>Anterior</button>
      <span aria-live="polite">{hoja + 1} / {hojas}</span>
      <button type="button" className="sm-b" data-orilla="der" disabled={hoja === hojas - 1} onClick={() => pasar(1)}>Siguiente</button>
    </nav>
  </>;
}

const Frente = ({ c }: { c: CartaAlbum }) => !c.cuantas ? <CartaOculta nombre={c.nombre} nivel={c.rareza} figura={c.tipo === "personaje" ? c.tarjeta.foto : null} arte={c.tipo === "coleccionable" ? fotoEspecial(c.id) : c.tipo === "comodin" ? arteComodin(c.id) ?? `${import.meta.env.BASE_URL}arte/tienda/${c.comodin.arte}` : null} /> : c.tipo === "personaje" ? <CartaFrente c={{ tipo: "personaje", id: c.id, rareza: c.rareza }} personaje={c.tarjeta} />
  : c.tipo === "coleccionable" ? <CartaFrente c={{ tipo: "coleccionable", id: c.id, rareza: c.rareza }} /> : <CartaFrente c={{ tipo: "comodin", id: c.id, especial: c.comodin.especial }} />;

/** Lo único que se compra suelto: comodines y los trajes secundarios que no tienes. */
function precioDe(c: CartaAlbum, reposicion: Readonly<Record<string, number>>, ofertas: readonly PersonajeEnVenta[], tengo: ReadonlySet<string>): number | undefined {
  if (c.tipo === "comodin") return c.cuantas < TOPE_COMODIN ? reposicion[c.id] : undefined;
  return c.tipo === "personaje" && !esLibre(c.id) && !tengo.has(c.id) ? ofertas.find(o => o.id === c.id)?.precio : undefined;
}

const AUTORES = { "Cómic": "Autores", "Película": "Dirección", "Serie": "Creada por" } as const;
function Detalle({ c, catalogo, precio, ocupado, alPasar, alComprar, alDescartar, alCerrar }: { c: CartaAlbum; catalogo: CatalogoV3 | null; precio?: number; ocupado: boolean;
  /** Ver la anterior o la siguiente sin cerrar. */ alPasar?: (d: number) => void; alComprar: (c: CartaAlbum, precio: number, pregunta: boolean) => void; alDescartar: (l: Descarte[], pregunta: string) => void; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  const giro = useRef<HTMLSpanElement>(null), [medias, setMedias] = useState(0);
  useEffect(() => setMedias(0), [c.clave]);
  useGiroLibre(giro, n => { sonar("voltear"); setMedias(x => x + n); });
  const conBio = c.tipo === "personaje" && !!BIOS[c.id] && !!catalogo, [vista, setVista] = useState<"datos" | "pelea" | "bio">("datos"), bio = conBio && vista === "bio", pelea = c.tipo === "personaje" && vista === "pelea";
  // La pregunta va encima: primero se cierra la vitrina.
  const cerrarY = (f: () => void) => { dialogo.current?.close(); f(); };
  const sostener = useSostener(() => { if (precio) cerrarY(() => alComprar(c, precio, false)); }, () => { if (precio) cerrarY(() => alComprar(c, precio, true)); });
  const e = c.tipo === "coleccionable" ? c.especial : null, h = c.tipo === "personaje" ? FICHAS_PERSONAJES[c.id] : undefined, numero = c.tipo === "personaje" ? NUMEROS_PERSONAJES[c.id] : undefined;
  return <dialog ref={dialogo} className="t-album-detalle ap-vitrina ce-vitrina" role="dialog" aria-modal="true" aria-label={c.nombre}
    onClose={alCerrar} onClick={ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); }}>
    <div className="ap-vitrina-arte">{bio ? <FiguraBio key={c.id} id={c.id} catalogo={catalogo!} /> : <div className="t-album-carta"><span key={c.clave} ref={giro} className="co-giro" style={{ "--giro": medias * 180 + "deg" } as CSSProperties}><span className="co-cara"><Frente c={c} /></span><img className="co-cara co-dorso" src={REVERSO} alt="" /></span>{c.cuantas > 0 && <span className="t-album-copias" aria-hidden="true">×{c.cuantas}</span>}</div>}</div>
    <div className="ap-vitrina-info">
      {c.tipo !== "comodin" && <div className="ap-vitrina-saga"><LogoSeccion id={c.saga} nombre={nombreSaga(c.saga)} /></div>}
      <h2>{c.nombre}</h2>
      <p className="co-ficha" data-rareza={c.rareza}><b>{NOMBRE_RAREZA[c.rareza]}</b><span>{c.cuantas ? c.cuantas === 1 ? "Tienes 1" : `Tienes ${c.cuantas}` : "Te falta"}</span>{numero && <span>#{numero}</span>}</p>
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
      {h && !bio && !pelea && <dl className="ce-ficha">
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
        <BotonMando b="o" onClick={() => dialogo.current?.close()}>Cerrar</BotonMando>
      </div>
    </div>
  </dialog>;
}
