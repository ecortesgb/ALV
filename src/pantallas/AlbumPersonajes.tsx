import { useEffect, useMemo, useRef, useState } from "react";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { rarezaPersonaje as rareza, type PersonajeEnVenta } from "../content/personajesTienda";
import { banderaV3, categorias, nombreSaga, paginas, tarjetas, useEstadoCatalogoV3, type CatalogoV3, type Tarjeta } from "../personajes/integracion";
import { comprarPersonajes, useTienda } from "../servicios/tienda";
import { aviso, confirmar } from "./comun";
import { CartaPersonaje, etiquetaRareza, LOGOS, logo } from "./CartaPersonaje";
import { BotonMando } from "./azotea/Mando";
import { conseguidoEnAlbum, filtrarAlbum, type FiltroAlbum } from "./filtroAlbumPersonajes";
import "./albumPersonajes.css";

const SIN_FAVORITOS = new Set<string>();
const POR_PAGINA = 12;
// Tamaños de los logos públicos; el marco los reduce sin estirarlos.
const TAMANOS_LOGO: Record<string, { width: number; height: number }> = {
  avengers: { width: 435, height: 195 }, batman: { width: 440, height: 127 },
  "chicas-superpoderosas": { width: 575, height: 160 }, "cuatro-fantasticos": { width: 430, height: 149 },
  daredevil: { width: 419, height: 190 }, dc: { width: 190, height: 190 }, disney: { width: 393, height: 160 },
  futbol: { width: 440, height: 222 }, "guardianes-plata": { width: 375, height: 130 },
  "harry-potter": { width: 440, height: 124 }, "hora-de-aventura": { width: 589, height: 172 },
  increibles: { width: 236, height: 172 }, "liga-justicia": { width: 400, height: 190 },
  "looney-tunes": { width: 333, height: 160 }, marvel: { width: 440, height: 179 },
  muppets: { width: 321, height: 160 }, "plaza-sesamo": { width: 442, height: 160 }, simpsons: { width: 367, height: 160 },
  "star-wars": { width: 440, height: 128 }, venom: { width: 334, height: 190 },
  villanos: { width: 430, height: 157 }, wolverine: { width: 407, height: 190 }, "x-men": { width: 373, height: 195 },
};
const GRUPOS_MARVEL = new Map([
  ["avengers", "Avengers"], ["x-men", "X-Men"], ["guardianes", "Guardianes"],
  ["villanos-marvel", "Villanos"], ["otros-marvel", "Otros"],
]);

export function LogoSeccion({ id, nombre }: { id: string; nombre: string }) {
  const archivo = id === "guardianes" ? "guardianes-plata" : id === "villanos-marvel" ? "villanos" : id;
  return LOGOS[id] ? <img decoding="async" src={logo(archivo)} {...TAMANOS_LOGO[archivo]} alt={nombre} draggable={false} /> : <>{nombre}</>;
}

export function AlbumPersonajes({ mercado }: { mercado: readonly PersonajeEnVenta[] | null }) {
  const { catalogo, estado, reintentar } = useEstadoCatalogoV3();
  return <section className="t-album t-album-figuras" aria-labelledby="t-album-figuras">
    <h2 id="t-album-figuras">Álbum de personajes</h2>
    {catalogo ? <Figuras catalogo={catalogo} mercado={mercado} /> : estado === "cargando"
      ? <p role="status">Cargando personajes…</p>
      : <div className="t-album-vacio">
        <p>El catálogo de personajes todavía no está disponible en esta sesión.</p>
        {banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}
      </div>}
  </section>;
}

function Figuras({ catalogo, mercado }: { catalogo: CatalogoV3; mercado: readonly PersonajeEnVenta[] | null }) {
  const { personajes } = useTienda();
  const todas = useMemo(() => tarjetas(catalogo.catalogo), [catalogo]);
  const sagas = useMemo(() => categorias(todas, SIN_FAVORITOS).slice(1), [todas]);
  const [sagaElegida, setSaga] = useState<string>();
  const [grupoElegido, setGrupo] = useState<string>();
  const [elegida, setElegida] = useState<Tarjeta | null>(null);
  const [consulta, setConsulta] = useState("");
  const [filtro, setFiltro] = useState<FiltroAlbum>("todos");
  const comprando = useRef(false);
  const ofertas = useMemo(() => new Map((mercado ?? []).map(c => [c.id, c])), [mercado]);
  const filtroEfectivo = mercado ? filtro : "todos";
  const filtrando = consulta.trim().length > 0 || filtroEfectivo !== "todos";
  const resultados = useMemo(() => filtrarAlbum(todas, consulta, filtroEfectivo, personajes), [todas, consulta, filtroEfectivo, personajes]);
  const conseguidas = useMemo(() => todas.filter(t => conseguidoEnAlbum(t, personajes)).length, [todas, personajes]);
  const saga = sagas.find(s => s.id === sagaElegida) ?? sagas[0];
  if (!saga) return <p>El catálogo todavía no tiene personajes listos para el álbum.</p>;

  const deSaga = todas.filter(t => t.saga === saga.id);
  const idsGrupo = new Set(deSaga.map(t => t.grupo));
  const gruposConocidos = saga.id === "marvel" ? [...GRUPOS_MARVEL.keys()].filter(id => idsGrupo.delete(id)) : [];
  const grupos = [...gruposConocidos, ...idsGrupo].map(id => ({
    id, nombre: (saga.id === "marvel" ? GRUPOS_MARVEL.get(id) : undefined) ?? nombreSaga(id),
  }));
  const grupo = grupos.find(g => g.id === grupoElegido) ?? grupos[0]!;
  const lista = deSaga.filter(t => t.grupo === grupo.id);
  const comprar = async (tarjeta: Tarjeta, oferta: PersonajeEnVenta) => {
    if (comprando.current) return;
    comprando.current = true;
    try {
      if (!await confirmar({ titulo: `¿Comprar a ${tarjeta.nombre}?`, texto: `Esta carta cuesta ${oferta.precio} monedas y se añade a tu colección.`, si: "Comprar", no: "Ahora no" })) return;
      const r = await comprarPersonajes("carta", tarjeta.id, oferta.precio, mercado ?? []);
      aviso(typeof r === "string" ? r : `¡${tarjeta.nombre} se añadió a tu colección!`);
    } catch {
      aviso("No se pudo completar la compra. Revisa tu conexión.");
    } finally {
      comprando.current = false;
    }
  };

  return <>
    <div className="ap-controles">
      {mercado ? <div className="ap-progreso">
        <div><b>Tu colección</b><strong>{conseguidas}<span> / {todas.length}</span></strong></div>
        <progress value={conseguidas} max={todas.length} aria-label="Progreso de tu colección" />
      </div> : <div className="ap-progreso ap-previa"><div><b>Catálogo de personajes</b><strong>{todas.length}</strong></div><span>Vista previa</span></div>}
      <div className="ap-busqueda">
        <label htmlFor="ap-buscar">Buscar en todas las sagas</label>
        <div className="ap-campo">
          <input type="search" id="ap-buscar" value={consulta} maxLength={100} onChange={e => setConsulta(e.target.value)} placeholder="Nombre, saga o número de carta" />
          {filtrando && <button type="button" aria-label="Limpiar búsqueda y filtros" title="Limpiar búsqueda y filtros"
            onClick={() => { setConsulta(""); setFiltro("todos"); }}>×</button>}
        </div>
      </div>
      {mercado && <nav className="ap-filtros" aria-label="Filtrar colección">
        {([ ["todos", "Todas"], ["conseguidos", "Conseguidas"], ["pendientes", "Por conseguir"] ] as const).map(([id, nombre]) =>
          <button key={id} type="button" aria-pressed={filtroEfectivo === id} onClick={() => setFiltro(id)}>{nombre}</button>)}
        <select className="ap-filtro-compacto" aria-label="Filtrar colección" value={filtroEfectivo}
          onChange={e => setFiltro(e.target.value as FiltroAlbum)}>
          <option value="todos">Todas</option>
          <option value="conseguidos">Conseguidas</option>
          <option value="pendientes">Por conseguir</option>
        </select>
      </nav>}
    </div>
    {filtrando ? <>
      <div className="t-album-cab ap-resultados"><h3>Resultados</h3><p role="status">{resultados.length} {resultados.length === 1 ? "carta" : "cartas"}</p></div>
      {resultados.length > 0 ? <GrupoFiguras key={`${consulta}/${filtroEfectivo}`} titulo="Resultados de búsqueda" lista={resultados} alElegir={setElegida} ofertas={ofertas} adquiridos={personajes} />
        : <div className="ap-sin-resultados"><b>No encontramos cartas</b><p>Prueba con otro nombre o cambia el filtro.</p><button type="button" onClick={() => { setConsulta(""); setFiltro("todos"); }}>Ver colección completa</button></div>}
    </> : <>
    {sagas.length > 1 && <nav className="ap-sagas" aria-label="Sagas de personajes">
      {sagas.map(s => {
        const cartas = todas.filter(t => t.saga === s.id);
        const reunidas = cartas.filter(t => conseguidoEnAlbum(t, personajes)).length;
        return <button key={s.id} type="button" aria-pressed={saga.id === s.id}
          onClick={() => { if (s.id !== saga.id) { setSaga(s.id); setGrupo(undefined); } }}>
          <span className="ap-saga-logo"><LogoSeccion id={s.id} nombre={s.nombre} /></span>
          <span className="ap-saga-datos">{mercado ? `${reunidas} / ${cartas.length}` : `${cartas.length} cartas`}</span>
          {mercado && <progress value={reunidas} max={cartas.length} aria-label={`Progreso de ${s.nombre}`} />}
        </button>;
      })}
    </nav>}
    {grupos.length > 1 && <nav className="t-album-nav t-album-grupos" aria-label={`Colecciones de ${saga.nombre}`}>
      {grupos.map(g => {
        const cartas = deSaga.filter(t => t.grupo === g.id);
        return <button key={g.id} type="button" aria-pressed={grupo.id === g.id}
          onClick={() => setGrupo(g.id)}><LogoSeccion id={g.id} nombre={g.nombre} /><span className="ap-grupo-cantidad">{mercado ? `${cartas.filter(t => conseguidoEnAlbum(t, personajes)).length}/` : ""}{cartas.length}</span></button>;
      })}
    </nav>}
    <div className="t-album-cab">
      <h3>{grupo.nombre === saga.nombre ? saga.nombre : `${saga.nombre} · ${grupo.nombre}`}</h3>
      <p>{mercado ? `${lista.filter(t => conseguidoEnAlbum(t, personajes)).length} de ${lista.length} conseguidas` : `${lista.length} cartas · Vista previa`}</p>
    </div>
    <FormatosGrupo key={`${saga.id}/${grupo.id}`} lista={lista} alElegir={setElegida} ofertas={ofertas} adquiridos={personajes} />
    </>}
    {elegida && <DetallePersonaje key={elegida.id} tarjeta={elegida} mercadoDisponible={mercado !== null}
      oferta={conseguidoEnAlbum(elegida, personajes) ? undefined : ofertas.get(elegida.id)} conseguida={conseguidoEnAlbum(elegida, personajes)}
      alComprar={comprar} alCerrar={() => setElegida(null)} />}
  </>;
}

type ListaFiguras = { lista: Tarjeta[]; alElegir: (t: Tarjeta) => void; ofertas: ReadonlyMap<string, PersonajeEnVenta>; adquiridos: ReadonlySet<string> };

function FormatosGrupo({ lista, ...resto }: ListaFiguras) {
  const [formato, setFormato] = useState<"Minifiguras" | "Bigfig">("Minifiguras");
  const formatos = (["Minifiguras", "Bigfig"] as const).map(titulo => ({
    titulo, cartas: lista.filter(t => t.tamano === (titulo === "Bigfig" ? "grande" : "normal")),
  })).filter(f => f.cartas.length > 0);
  const activo = formatos.find(f => f.titulo === formato) ?? formatos[0];
  if (!activo) return null;
  return <>
    {formatos.length > 1 && <nav className="t-album-nav t-album-tamanos" aria-label="Tamaño de figura">
      {formatos.map(f => <button key={f.titulo} type="button" aria-pressed={activo.titulo === f.titulo}
        onClick={() => setFormato(f.titulo)}>{f.titulo} <span>{f.cartas.length}</span></button>)}
    </nav>}
    <GrupoFiguras key={activo.titulo} titulo={activo.titulo} lista={activo.cartas} {...resto} />
  </>;
}

function GrupoFiguras({ titulo, lista, alElegir, ofertas, adquiridos }: ListaFiguras & { titulo: string }) {
  const [pagina, setPagina] = useState(0);
  const hojas = paginas(lista, POR_PAGINA);
  const hoja = Math.min(pagina, hojas.length - 1);
  return <section className="t-album-formato" aria-label={titulo}>
    <h4>{titulo}</h4>
    <ul className="t-album-rejilla">
      {hojas[hoja]!.map(t => <li className="t-album-ranura" key={t.id}>
        <button type="button" className="t-album-carta" onClick={() => alElegir(t)}
          aria-label={`${t.nombre}, ${etiquetaRareza(t, rareza(t.id))}${t.tamano === "grande" ? ", Bigfig" : ""}${NUMEROS_PERSONAJES[t.id] ? `, número ${NUMEROS_PERSONAJES[t.id]}` : ""}. Ver carta`}>
          <CartaPersonaje tarjeta={t} nivel={ofertas.get(t.id)?.rareza} conseguida={conseguidoEnAlbum(t, adquiridos)}
            precio={conseguidoEnAlbum(t, adquiridos) ? undefined : ofertas.get(t.id)?.precio} />
        </button>
      </li>)}
    </ul>
    {hojas.length > 1 && <nav className="t-album-nav t-album-paginacion" aria-label={`Páginas de ${titulo}`}>
      <button type="button" disabled={hoja === 0} onClick={() => setPagina(hoja - 1)}>Anterior</button>
      <span aria-live="polite">{hoja + 1} / {hojas.length}</span>
      <button type="button" disabled={hoja === hojas.length - 1} onClick={() => setPagina(hoja + 1)}>Siguiente</button>
    </nav>}
  </section>;
}

// Foto fija de la carta (Elías, 28 nov): la vista 3D en vivo salía mal en algunos personajes (Vinícius).
function DetallePersonaje({ tarjeta, oferta, conseguida, mercadoDisponible, alComprar, alCerrar }: {
  tarjeta: Tarjeta; oferta?: PersonajeEnVenta; conseguida: boolean; mercadoDisponible: boolean;
  alComprar: (t: Tarjeta, o: PersonajeEnVenta) => void; alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  return <dialog ref={dialogo} className="t-album-detalle ap-vitrina" role="dialog" aria-modal="true" aria-label={tarjeta.nombre}
    onClose={alCerrar} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <div className="ap-vitrina-arte"><div className="t-album-carta">
      <CartaPersonaje tarjeta={tarjeta} revelada nivel={oferta?.rareza} precio={oferta?.precio} conseguida={conseguida} />
    </div></div>
    <div className="ap-vitrina-info">
      <div className="ap-vitrina-saga"><LogoSeccion id={tarjeta.saga} nombre={nombreSaga(tarjeta.saga)} /></div>
      <h2>{tarjeta.nombre}</h2>
      <dl><div><dt>Rareza</dt><dd>{etiquetaRareza(tarjeta, oferta?.rareza ?? rareza(tarjeta.id))}</dd></div>
        <div><dt>Figura</dt><dd>{tarjeta.tamano === "grande" ? "Bigfig" : "Minifigura"}</dd></div>
        {NUMEROS_PERSONAJES[tarjeta.id] && <div><dt>Número de carta</dt><dd>#{NUMEROS_PERSONAJES[tarjeta.id]}</dd></div>}</dl>
      <p className="ap-vitrina-estado" data-conseguida={mercadoDisponible && conseguida}>{!mercadoDisponible ? "Vista previa del catálogo" : conseguida ? "En tu colección" : oferta ? "Disponible para coleccionar" : "No disponible para compra"}</p>
      {oferta && <button type="button" className="sm-b si" onClick={() => {
      dialogo.current?.close();
      alComprar(tarjeta, oferta);
      }}>Comprar · {oferta.precio} monedas</button>}
      <BotonMando b="o" onClick={() => dialogo.current?.close()}>Cerrar</BotonMando>
    </div>
  </dialog>;
}
