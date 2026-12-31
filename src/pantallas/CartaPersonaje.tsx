// Carta de personaje (álbum, apertura de sobres y trajes del personalizador). Estilo en carta-personaje.css.
import { artePersonaje, reintentarFoto } from "../app/portadas";
import { NOMBRE_RAREZA, type Rareza } from "../content/rarezas";
import { edicionDe, NOMBRE_EDICION, type Edicion } from "../content/cartasV2";
import { rarezaPersonaje as rareza } from "../content/personajesTienda";
import { Icono } from "../ds";
import { cartaDe, esOtroEstilo, nombreSaga, numeroAlbum, type Tarjeta } from "../personajes/integracion";
import { NOMBRE_PARTE, type ParteAccesorio } from "../content/accesoriosTienda";
import { BrilloRareza } from "./BrilloRareza";
import { CartaV2, hayCartaV2 } from "./CartaV2";
import { SelloCarta } from "../personajes/Sello";
import "./carta-personaje.css";

export const LOGOS: Record<string, string> = {
  marvel: "Marvel", avengers: "Avengers", "x-men": "X-Men",
  batman: "LEGO Batman", dc: "DC", "liga-justicia": "Liga de la Justicia",
  "harry-potter": "LEGO Harry Potter", "star-wars": "LEGO Star Wars",
  guardianes: "Guardianes de la Galaxia", venom: "Venom", wolverine: "Wolverine",
  daredevil: "Daredevil", "cuatro-fantasticos": "Los Cuatro Fantásticos", "villanos-marvel": "Villanos",
  // Sagas de los personajes nuevos (logos de Elías, 2026-11-27).
  disney: "Disney", increibles: "Los Increíbles", "looney-tunes": "Looney Tunes", simpsons: "Los Simpson",
  "plaza-sesamo": "Plaza Sésamo", muppets: "Los Muppets", "hora-de-aventura": "Hora de Aventura",
  "chicas-superpoderosas": "Las Chicas Superpoderosas",
  futbol: "FIFA Heroes", // logo de Elías, 2026-11-28
};
export const logo = (id: string) => `${import.meta.env.BASE_URL}arte/tienda/sagas/${id}.webp`;
const CUATRO_FANTASTICOS = new Set(["mr-fantastico", "mujer-invisible", "antorcha-humana", "la-mole"]);
const EMBLEMAS: Record<string, string> = {
  superman: "superman", batman: "emblema-batman", "batman-returns": "emblema-batman", "batman-pattinson": "emblema-batman",
  "mujer-maravilla": "mujer-maravilla", flash: "flash",
};

export function temaDe(t: Tarjeta) {
  if (t.saga === "marvel") {
    if (CUATRO_FANTASTICOS.has(t.id)) return "cuatro-fantasticos";
    if (t.id === "wolverine" || t.id === "daredevil") return t.id;
    if (t.id === "venom" || t.id === "venom-grande") return "venom";
    return LOGOS[t.grupo] ? t.grupo : "marvel";
  }
  if (t.saga === "dc") {
    if (/^(batman|bruce|joker|robin)(-|$)/.test(t.id)) return "batman";
    return t.bando === "heroe" ? "liga-justicia" : "dc";
  }
  if (t.saga === "disney" && LOGOS[t.grupo]) return t.grupo; // Los Increíbles llevan su logo; el resto, el de Disney
  return t.saga === "harry-potter" || t.saga === "star-wars" || LOGOS[t.saga] ? t.saga : "alv";
}

export const REVERSO = `${import.meta.env.BASE_URL}arte/tienda/carta-reverso-alv-v2.webp`;
/** Lo que todavía no es tuyo (Elías, 27 dic 2026): la carta en sombra, con su nombre y candado, sin nada más.
 *  `figura` es una foto sin fondo y sale como silueta; `arte`, una carta completa y sale borrosa y oscura. */
export const CartaOculta = ({ nombre, nivel = "comun", figura, arte }: { nombre: string; nivel?: Edicion; figura?: string | null; arte?: string | null }) => <span className="t-oculta" data-rareza={nivel}>
  {figura ? <img className="t-oculta-figura" decoding="async" src={figura} alt="" loading="lazy" draggable={false} />
    : arte ? <img className="t-oculta-arte" decoding="async" src={arte} alt="" loading="lazy" draggable={false} /> : null}
  <i aria-hidden="true"><Icono id="lock" /></i><b>{nombre}</b>
</span>;

export function CartaPersonaje({ tarjeta, foto = tarjeta.foto, revelada = false, nivel = rareza(cartaDe(tarjeta.id)), conseguida = false, precio, accesorio, estilo = false }: {
  tarjeta: Tarjeta; foto?: string | null; revelada?: boolean; nivel?: Rareza; conseguida?: boolean; precio?: number;
  /** Carta de accesorio (tienda v2): la pieza suelta de ese traje. La foto se acerca a la pieza y el nombre dice cuál es. */
  accesorio?: ParteAccesorio;
  /** Enseña esta figura y no la carta en general: si la ilustración es de otro estilo, sale su foto y dice de qué carta es. */
  estilo?: boolean;
}) {
  const carta = cartaDe(tarjeta.id), tema = temaDe(tarjeta), otro = estilo && esOtroEstilo(tarjeta.id), arte = accesorio || otro ? null : artePersonaje(carta);
  const emblema = tarjeta.saga === "dc" ? EMBLEMAS[tarjeta.id] : undefined;
  const archivo = tema === "villanos-marvel" ? "villanos" : tema;
  const numero = numeroAlbum(carta);
  const bigfig = tarjeta.tamano === "grande";
  const efecto = nivel === "legendaria" ? nivel : nivel === "epica" || bigfig ? "epica" : undefined;
  // La carta v2 de esta figura; en la colección (sin `estilo`), la de su carta.
  const suya = estilo || tarjeta.id === carta ? tarjeta : { ...tarjeta, id: carta };
  if (!accesorio && hayCartaV2(suya.id)) return <CartaV2 tarjeta={suya} revelada={revelada} revelado={revelada ? efecto : undefined} precio={precio} />;
  // La tarjeta ilustrada ya trae el marco de su saga, el nombre y el logo: solo se le pone el brillo de su rareza.
  if (arte) return <span className="t-carta t-carta-personaje t-con-arte br-carta" data-rareza={nivel} data-bigfig={bigfig || undefined} data-revelado={revelada ? efecto : undefined}>
    <img decoding="async" className="t-personaje-arte" src={arte} onError={reintentarFoto} alt={tarjeta.nombre} loading={revelada ? "eager" : "lazy"} draggable={false} />
    <BrilloRareza id={tarjeta.id} nivel={nivel} />
    <SelloCarta id={tarjeta.id} />
    {precio ? <span className="t-arte-precio">{precio} monedas</span> : null}
  </span>;
  return <span className="t-carta t-carta-personaje" data-tema={tema} data-rareza={nivel} data-accesorio={accesorio} data-estilo={otro || undefined}
    data-bigfig={bigfig || undefined} data-revelado={revelada ? efecto : undefined}>
    <span className="t-personaje-cab">
      {LOGOS[tema] ? <img decoding="async" className="t-personaje-logo" src={logo(archivo)} alt={LOGOS[tema]} draggable={false} />
        : <span className="t-personaje-marca">ALV</span>}
      {(emblema || tarjeta.saga === "marvel") && <img decoding="async" className="t-personaje-emblema" src={logo(emblema ?? "lego")} alt="" draggable={false} />}
    </span>
    <span className="t-personaje-escena">
      <span className="t-personaje-rareza">{accesorio ? "Accesorio · " + NOMBRE_RAREZA[nivel] : NOMBRE_EDICION[edicionDe(suya.id)]}</span>
      {foto ? <img decoding="async" className="t-personaje-foto" src={foto} alt="" loading={revelada ? "eager" : "lazy"} draggable={false} /> : <Icono id="lock" />}
      {!accesorio && <SelloCarta id={tarjeta.id} />}
    </span>
    <span className="t-personaje-pie">
      <span className="t-personaje-nombre" title={tarjeta.nombre}>{accesorio ? NOMBRE_PARTE[accesorio] : tarjeta.nombre}</span>
      <span className="t-personaje-edicion">
        <span>{precio ? `${precio} monedas` : accesorio ? tarjeta.nombre : otro ? `Estilo de la carta${numero ? ` N.º ${numero}` : ""}` : bigfig ? "Bigfig" : nombreSaga(tarjeta.saga)}</span>
        {numero && !accesorio && !otro && <b className="t-personaje-numero">#{numero}</b>}
        {nivel !== "comun" && !conseguida && <Icono id="lock" />}
      </span>
    </span>
  </span>;
}
