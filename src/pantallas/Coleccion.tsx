// La Colección en su propia sección (Elías, 27 dic 2026: «mover el coleccionador fuera de la tienda … y que se divida por
// rarezas, sagas, etc»). A la izquierda, los apartados con su avance; a la derecha, hojas de cartas que caben sin bajar.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sonar } from "../app/sonido";
import { versionPortadas } from "../app/portadas";
import { ir } from "../app/rutas";
import { EDICIONES, NOMBRE_EDICION, type Edicion } from "../content/cartasV2";
import { NOMBRE_RAREZA } from "../content/rarezas";
import { ofertasPersonajes } from "../content/personajesTienda";
import { PAGO_REPETIDA } from "../content/tienda";
import { RAREZAS } from "../engine/sobresTienda";
import { banderaV3, cartasUnicas, categorias, nombreSaga, tarjetas, useEstadoCatalogoV3 } from "../personajes/integracion";
import { cargarTienda, marcarVistas, pagoDescarte, useTienda } from "../servicios/tienda";
import { acomodo, armarAlbum, avance, filtrarAlbum, repetidas, SAGA_COMODINES, type CartaAlbum, type EstadoAlbum, type TipoAlbum } from "./coleccionDatos";
import { anotar } from "./albumMotion";
import { aviso } from "./comun";
import { Detalle, Frente, precioDe, useAccionesCarta } from "./DetalleCarta";
import { usePuedeUsar } from "./lobby/ElegirTraje";
import { LogoSeccion } from "./Sagas";
import { SeccionMenu, SubPestanas } from "./SeccionMenu";
import { BotonMando, PistaEje } from "./azotea/Mando";
import "./tienda.css";
import "./coleccion.css";

type Vista = "rareza" | "saga" | "repetidas";
const VISTAS: { id: Vista; texto: string }[] = [{ id: "rareza", texto: "Rarezas" }, { id: "saga", texto: "Sagas" }, { id: "repetidas", texto: "Repetidas" }];
const TIPOS: { id: TipoAlbum | "todo"; texto: string }[] = [{ id: "todo", texto: "Todo" }, { id: "personaje", texto: "Personajes" }, { id: "coleccionable", texto: "Coleccionables" }, { id: "comodin", texto: "Tácticas" }];
const ESTADOS: readonly EstadoAlbum[] = ["todas", "mias", "faltan"];
const NOMBRE_ESTADO: Record<EstadoAlbum, string> = { todas: "Todas", mias: "Las que tengo", faltan: "Las que faltan" };
const NOMBRE_TIPO: Record<TipoAlbum, string> = { personaje: "Personaje", coleccionable: "Coleccionable", comodin: "Táctica" };
const monedas = (n: number) => `${n.toLocaleString("es-MX")} ${n === 1 ? "moneda" : "monedas"}`;

/** La biblioteca: todas las cartas sueltas, con buscador, rarezas y repetidas. El álbum está en Album.tsx. */
export function Biblioteca({ alAtras, tipo: soloTipo }: { alAtras: () => void; /** Con qué tipo se abre; sin él, todas. */ tipo?: TipoAlbum }) {
  const t = useTienda(), puedeUsar = usePuedeUsar(true);
  const { catalogo, estado: carga, reintentar } = useEstadoCatalogoV3();
  const personajes = useMemo(() => catalogo ? cartasUnicas(tarjetas(catalogo.catalogo)) : [], [catalogo]);
  const [vista, setVista] = useState<Vista>(soloTipo ? "saga" : "rareza");
  const [rareza, setRareza] = useState<Edicion>("legendaria");
  const [saga, setSaga] = useState<string>("marvel");
  const [tipo, setTipo] = useState<TipoAlbum | "todo">(soloTipo ?? "todo");
  const [estado, setEstado] = useState<EstadoAlbum>("todas");
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => { void cargarTienda(); return marcarVistas; }, []);

  const portadas = versionPortadas(); // los coleccionables solo salen cuando ya llegó su foto
  const todas = useMemo(() => armarAlbum(personajes, t.cartas ?? {}, t.comodines, puedeUsar), [personajes, t.cartas, t.comodines, t.personajes, t.catalogoPersonajes, portadas]);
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
  const mias = lista.filter(c => c.mia), otraCarta = (d: number) => { sonar("tic"); setAbierta(mias[(mias.findIndex(c => c.clave === abierta) + d + mias.length) % mias.length]!.clave); };
  const ofertas = useMemo(() => t.demo ? ofertasPersonajes(personajes) : t.catalogoPersonajes ?? [], [t.demo, t.catalogoPersonajes, personajes]);

  // La palanca derecha pasa de rareza o de saga sin salir de las cartas (Elías, 27 dic 2026).
  const ediciones = EDICIONES.filter(e => todas.some(c => c.edicion === e)).reverse();
  const apartados: readonly string[] = vista === "rareza" ? ediciones : vista === "saga" ? sagas : [], en = apartados.indexOf(vista === "rareza" ? rareza : enSaga);
  const haciaApartado = (id: string) => { const n = apartados.length, k = apartados.indexOf(id); return n < 2 ? undefined : [k === (en - 1 + n) % n && "varr", k === (en + 1) % n && "vaba"].filter(Boolean).join(" ") || undefined; };
  const lado = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = lado.current, e = c?.querySelector<HTMLElement>("[aria-pressed=true]"); if (!c || !e) return;
    const a = c.getBoundingClientRect(), b = e.getBoundingClientRect();
    c.scrollBy({ top: b.top + b.height / 2 - a.top - a.height / 2, left: b.left + b.width / 2 - a.left - a.width / 2, behavior: "smooth" });
  }, [vista, rareza, enSaga]);

  const { ocupado, descartar, comprar } = useAccionesCarta(ofertas);

  // La que falta no se abre (Elías, 27 dic 2026): si se vende suelta, se ofrece; si no, sale en los sobres.
  const abrir = (c: CartaAlbum, e: HTMLElement) => {
    if (c.mia) { sonar("tomar"); anotar("carta", { rect: e.getBoundingClientRect() }); setAbierta(c.clave); return; }
    const precio = precioDe(c, t.preciosReposicion, ofertas, t.personajes);
    if (precio) void comprar(c, precio, true); else { sonar("tic"); aviso("Esta carta sale en los sobres."); }
  };

  return (
    <SeccionMenu limpia clase="t-coleccionador" activa="coleccion" titulo="Biblioteca" alAtras={alAtras}
      subs={<SubPestanas hombros etiqueta="Cómo ver la colección" valor={vista} opciones={VISTAS} alElegir={v => { sonar("clic"); setVista(v); setTexto(""); }} />}
      extra={<p className="co-total" aria-label={`Tienes ${total.mias} de ${total.total} cartas`}><strong>{total.mias}<small> / {total.total}</small></strong><progress value={total.mias} max={total.total} /></p>}
      fijo={carta && carta.mia && <Detalle c={carta} catalogo={catalogo} alPasar={aqui >= 0 && mias.length > 1 ? otraCarta : undefined} ocupado={ocupado} precio={precioDe(carta, t.preciosReposicion, ofertas, t.personajes)} alComprar={comprar} alDescartar={descartar} alCerrar={() => setAbierta(null)} alVerPagina={carta.tipo === "personaje" ? () => ir("coleccion", "p." + carta.id) : undefined} />}>
      <div className="co-cuerpo" data-vista={vista}>
        {vista === "repetidas" ? <aside className="pf-bloque co-lado co-cambio" aria-label="Cambiar repetidas">
          <h2>{sobran.length ? `${sobran.reduce((s, x) => s + x.cuantas, 0)} repetidas` : "Sin repetidas"}</h2>
          <ul>{RAREZAS.map(r => <li key={r} data-rareza={r}><b>{NOMBRE_RAREZA[r]}</b><span>{monedas(PAGO_REPETIDA[r])} c/u</span></li>)}</ul>
          <BotonMando b="c" disabled={!sobran.length || ocupado} onClick={() => void descartar(sobran, "¿Descartar todas tus repetidas?")}>{sobran.length ? `Descartar todas · ${pago}` : "Nada que descartar"}</BotonMando>
          <p>Las tácticas repetidas se guardan para jugar. Puedes descartarlas una por una.</p>
        </aside>
          : <nav ref={lado} className="pf-bloque co-lado sm-desliza" aria-label={vista === "rareza" ? "Rarezas" : "Sagas"}>
            {vista === "rareza" ? ediciones.map(r => <Apartado key={r} hacia={haciaApartado(r)} rareza={r} activo={!buscando && r === rareza} a={avance(filtrarAlbum(todas, { rareza: r }))} nombre={NOMBRE_EDICION[r]} alElegir={() => { setRareza(r); setTexto(""); }} />)
              : sagas.map(id => <Apartado key={id} hacia={haciaApartado(id)} saga={id} activo={!buscando && id === enSaga} a={avance(filtrarAlbum(todas, { saga: id }))} nombre={id === SAGA_COMODINES ? "Tácticas" : nombreSaga(id)} alElegir={() => { setSaga(id); setTexto(""); }} />)}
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

function Apartado({ nombre, rareza, saga, activo, a, hacia, alElegir }: { nombre: string; /** Palanca derecha: cuál lo elige. */ hacia?: string; rareza?: Edicion; saga?: string; activo: boolean; a: { mias: number; total: number }; alElegir: () => void }) {
  return <button type="button" className="co-apartado" data-ir={hacia} data-rareza={rareza} aria-pressed={activo} onClick={() => { sonar("tic"); alElegir(); }}>
    <span className="co-nombre">{saga && saga !== SAGA_COMODINES ? <LogoSeccion id={saga} nombre={nombre} /> : nombre}</span>
    <span className="co-cuenta">{a.mias} / {a.total}</span>
    <progress value={a.mias} max={a.total || 1} aria-label={`Avance de ${nombre}`} />
  </button>;
}

/** Hojas de cartas: caben las que quepan y se pasa a la siguiente con el dedo o las flechas. */
function Hojas({ lista, nuevas, alAbrir }: { lista: readonly CartaAlbum[]; nuevas: ReadonlySet<string>; alAbrir: (c: CartaAlbum, e: HTMLElement) => void }) {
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
  const pasar = (d: number) => { const h = hoja + d; if (h < 0 || h >= hojas) return; sonar(d > 0 ? "hoja" : "hojaAtras"); if (caja.current?.contains(document.activeElement)) enfocar.current = d > 0 ? "primera" : "ultima"; setPrimera(h * porHoja); };
  // Con el control, al cambiar de hoja se sigue en la carta de esa orilla.
  useEffect(() => { const l = caja.current?.querySelectorAll<HTMLElement>(".co-carta"), e = enfocar.current; enfocar.current = null; if (e && l?.length) l[e === "primera" ? 0 : Math.min(m.columnas, l.length) - 1]!.focus(); }, [hoja]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div ref={caja} className="co-cartas" data-hojas onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; }}
      onPointerUp={e => { const d = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(d) > 45) { deslizo.current = true; pasar(d < 0 ? 1 : -1); } }} onPointerCancel={() => { toque.current = null; }}>
      {m.carta > 0 && <ul key={hoja} style={{ "--cw": `${m.carta}px`, "--cc": m.columnas } as CSSProperties}>
        {lista.slice(hoja * porHoja, (hoja + 1) * porHoja).map((c, k) => <li key={c.clave}>
          <button type="button" data-primero={k ? undefined : ""} className="co-carta" data-rareza={c.edicion} onClick={e => { if (!deslizo.current) alAbrir(c, e.currentTarget); deslizo.current = false; }}
            aria-label={`${c.nombre}, ${NOMBRE_TIPO[c.tipo]}, ${NOMBRE_EDICION[c.edicion]}, ${c.cuantas ? `tienes ${c.cuantas}` : c.mia ? "desbloqueada" : "te falta"}${c.mia ? ". Ver carta" : ""}`}>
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
