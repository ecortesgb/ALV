// Tienda y recompensas ALV (Maestro v1.48, enfoque A; dirección visual: mockups de Elías del 18 nov).
// Estilo de videojuego (tanda 4, 23 dic 2026): el sobre va parado en la columna de ladrillos de la pared del menú.
import { Ico, type IcoId } from "../ds/Ico";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sonar } from "../app/sonido";
import { movimientoReducido } from "../app/preferencias";
import { ir } from "../app/rutas";
import { COMODINES, DORSO_SOBRE, MONEDAS_SI_TOPE, PAGO_REPETIDA, SOBRES_ALV, TOPE_COMODIN, type SobreAlv, type SobreVisual } from "../content/tienda";
import { rarezaPersonaje } from "../content/personajesTienda";
import { CARTAS_ESPECIALES } from "../content/cartasEspeciales";
import { tarjetas, useCatalogoV3 } from "../personajes/integracion";
import { NOMBRE_RAREZA } from "../content/rarezas";
import { RAREZAS, type Apertura, type Pozo } from "../engine/sobresTienda";
import { abrirAlv, cargarTienda, useTienda } from "../servicios/tienda";
import { portadaPrivada } from "../app/portadas";
import { Apertura as VistaApertura } from "./Apertura";
import { aviso, confirmar } from "./comun";
import { SeccionMenu, SubPestanas } from "./SeccionMenu";
import { arteHub } from "./azotea/Cabecera";
import { BotonMando, Ficha } from "./azotea/Mando";
import { useSostener } from "./azotea/sostener";
import { useGiroLibre } from "../app/giroLibre";
import { foroMenu, sitioMenu } from "../foro/ForoMenu";
import { ArosTienda } from "./medallon/Aros";
import { CLAVE_PESTANA_TIENDA } from "../servicios/aros";
import "./tienda.css";
import "./tienda-vitrina.css";

type Pestana = "sobres" | "aros";
const PESTANAS: { id: Pestana; nombre: string }[] = [
  { id: "sobres", nombre: "Sobres" }, { id: "aros", nombre: "Aros" },
];
function pestanaInicial(): Pestana {
  try { if (sessionStorage.getItem(CLAVE_PESTANA_TIENDA) === "aros") return "aros"; } catch { /* nada */ }
  return "sobres";
}
export const srcArte = (n: string) => `${import.meta.env.BASE_URL}arte/${n}`;
const MONEDA = <img decoding="async" className="t-moneda" src={arteHub("moneda")} width={160} height={160} alt="" />;
/** Con acceso a los personajes, la portada con su protagonista; si no, la pública. */
const artesDe = (s: SobreAlv) => {
  const l = s.disenos.flatMap(d => { const src = portadaPrivada(`sobres/${s.id}-${d.id}.webp`); return src ? [{ ...d, src }] : []; });
  return l.length ? l : [{ id: "alv", nombre: "ALV", src: srcArte(`tienda/sobre-${s.id}-alv.webp`) }];
};
/** Reflejo que recorre el empaque del épico y del legendario; el sobre mismo lo recorta. */
export const Foil = ({ nivel, src }: { nivel?: string; src: string }) => nivel === "epico" || nivel === "legendario"
  ? <span className="t-foil" data-nivel={nivel} style={{ "--sobre": `url("${src}")` } as CSSProperties} aria-hidden="true" /> : null;

/** Sobres en el anillo de la vitrina: los diseños del nivel, repetidos hasta dar la vuelta. */
export const EN_ANILLO = 12;
const vuelta = (n: number, de: number) => (n % de + de) % de;
/** Cuántos lugares girar para tener enfrente el diseño `k`, por el lado más corto. */
export const haciaDiseno = (i: number, k: number, disenos: number) => {
  for (let d = 0; d <= EN_ANILLO; d++) for (const x of [d, -d]) if (vuelta(i + x, EN_ANILLO) % disenos === k) return x;
  return 0;
};

export function Tienda() {
  const catalogo = useCatalogoV3();
  const personajes = useMemo(() => new Map((catalogo ? tarjetas(catalogo.catalogo) : []).map(x => [x.id, x])), [catalogo]);
  const t = useTienda();
  const [pestana, setPestana] = useState<Pestana>(pestanaInicial);
  const [abierto, setAbierto] = useState<{ sobre: SobreVisual; apertura: Apertura; deEspaldas: boolean } | null>(null);
  useEffect(() => { void cargarTienda(); try { sessionStorage.removeItem(CLAVE_PESTANA_TIENDA); } catch { /* nada */ } }, []);
  // Con un sobre en exhibición la cámara enseña la columna; en lo demás (y al abrirlo) queda solo la pared.
  const enColumna = pestana === "sobres" && !abierto;
  useEffect(() => { foroMenu.current?.vista(enColumna ? "vitrina" : "seccion"); }, [enColumna]);

  return (
    <SeccionMenu clase={"t-tienda" + (abierto ? " t-abriendo" : "")} activa="tienda" titulo="Tienda" enTienda
      subs={<SubPestanas hombros etiqueta="Secciones de la tienda" valor={pestana} alElegir={p => { sonar("clic"); setPestana(p); }} opciones={PESTANAS.map(p => ({ id: p.id, texto: p.nombre }))} />}
      extra={t.demo && <p className="t-demo">Monedas de prueba</p>}
      fijo={abierto && <VistaApertura sobre={abierto.sobre} apertura={abierto.apertura} deEspaldas={abierto.deEspaldas} personajes={personajes}
        alOtro={() => setAbierto(null)} alColeccion={() => ir("coleccion")} />}>
      {pestana === "sobres" && <Sobres ids={[...personajes.keys()]} alAbrir={(sobre, apertura, deEspaldas) => setAbierto({ sobre, apertura, deEspaldas })} />}
      {pestana === "aros" && <div className="sm-cuerpo"><ArosTienda /></div>}
    </SeccionMenu>
  );
}

// ---------- Sobres ----------
function Sobres({ ids, alAbrir }: { ids: readonly string[]; alAbrir: (s: SobreVisual, a: Apertura, deEspaldas: boolean) => void }) {
  const t = useTienda();
  const [i, setI] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  /** Cuánto se ha girado el anillo. */ const [lugar, setLugar] = useState(0);
  const s = SOBRES_ALV[i]!, precio = s.precio, artes = artesDe(s), frente = vuelta(lugar, EN_ANILLO), k = frente % artes.length, arte = artes[k]!, sorpresas = s.ranuras.length - 3;
  const pozo = useMemo<Pozo>(() => ({ personaje: ids.map(id => ({ id, rareza: rarezaPersonaje(id) })), coleccionable: CARTAS_ESPECIALES }), [ids]);
  const abierta = t.activa && !!t.cartas && ids.length > 0;
  const [giro, setGiro] = useState(0);
  const deEspaldas = giro % 360 !== 0;
  const caras = useRef<HTMLSpanElement>(null), aro = useRef<HTMLSpanElement>(null);
  const toque = useRef<{ id: number; x: number } | null>(null);
  const omitirClic = useRef(false);
  const alcanza = t.monedas >= precio;
  const elegir = (k: number) => { sonar("tic"); setI((k + SOBRES_ALV.length) % SOBRES_ALV.length); setGiro(0); };
  /** Gira el anillo: los hay iguales y diferentes, todos del mismo nivel. */
  const pasar = (d: number) => { if (!d) return; sonar("tic"); setLugar(x => x + d); setGiro(0); };
  const voltear = (d = 1) => {
    sonar("voltear");
    setGiro(x => x + d * 180);
  };
  const soltar = () => {
    toque.current = null;
    aro.current?.removeAttribute("data-arrastre");
    aro.current?.style.removeProperty("--arrastre");
  };

  useGiroLibre(caras, n => { sonar("voltear"); setGiro(x => x + n * 180); }, !ocupado);
  const puede = () => {
    if (ocupado || !abierta) return false;
    if (!alcanza) { sonar("error"); aviso(`Te faltan ${precio - t.monedas} monedas. Gánalas jugando.`); }
    return alcanza;
  };
  const comprar = async (pregunta = false) => {
    if (!puede()) return;
    setOcupado(true);
    try {
      const ok = !pregunta || await confirmar({ titulo: "¿Comprar " + s.nombre + "?", texto: "Cuesta " + precio + " monedas. Te quedan " + (t.monedas - precio) + ".", si: "¡Comprar!", no: "Ahora no" });
      if (!ok) return;
      const r = await abrirAlv(s.id, pozo);
      if (typeof r === "string") { sonar("error"); aviso(r); return; }
      alAbrir({ color: s.color, nombre: s.nombre, src: arte.src, foil: s.id }, r, deEspaldas);
    } catch {
      sonar("error");
      aviso("No se pudo abrir el sobre. Revisa tu conexión.");
    } finally {
      setOcupado(false);
    }
  };
  const sostener = useSostener(() => void comprar(), () => void comprar(true), puede);
  // El sobre sigue el punto de la columna mientras la cámara viaja.
  const zona = useRef<HTMLDivElement>(null);
  useEffect(() => sitioMenu(p => {
    const z = zona.current; if (!z) return;
    // Nunca tapa las pestañas: si el hueco es bajo, el sobre se achica.
    const hueco = p.y - (z.parentElement?.getBoundingClientRect().top ?? 0) - 4;
    z.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; z.style.setProperty("--alto", `${Math.max(90, Math.min(p.alto * 1.12, hueco)).toFixed(1)}px`);
  }), []);

  return (
    <div className="t-sobres">
      <div ref={zona} className="t-escaparate">
        <div className="t-sobre-zona">
          <button type="button" className="t-anillo t-sobre-elige" disabled={ocupado}
            aria-label={`Girar ${s.nombre} ${deEspaldas ? "al frente" : "al reverso"}`}
            onClick={e => {
              if (e.detail !== 0 && omitirClic.current) return;
              voltear();
            }}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              omitirClic.current = false;
              toque.current = { id: e.pointerId, x: e.clientX };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (toque.current?.id !== e.pointerId) return;
              const dx = e.clientX - toque.current.x;
              omitirClic.current ||= Math.abs(dx) > 8;
              if (!omitirClic.current || movimientoReducido()) return;
              aro.current?.setAttribute("data-arrastre", "");
              aro.current?.style.setProperty("--arrastre", dx / 5 + "deg");
            }}
            onPointerUp={e => {
              if (toque.current?.id !== e.pointerId) return;
              const dx = e.clientX - toque.current.x;
              omitirClic.current ||= Math.abs(dx) > 8;
              soltar();
              if (omitirClic.current) pasar(-(Math.round(dx / 5 / (360 / EN_ANILLO)) || (Math.abs(dx) >= 44 ? Math.sign(dx) : 0)));
            }}
            onLostPointerCapture={e => { if (toque.current?.id === e.pointerId) soltar(); }}>
            <span key={s.id} ref={aro} className="t-anillo-aro" style={{ "--giro": -lugar * 360 / EN_ANILLO + "deg" } as CSSProperties}>
              {Array.from({ length: EN_ANILLO }, (_, n) => {
                const a = artes[n % artes.length]!, cara = <img decoding="async" className="t-sobre-img" src={a.src} width={512} height={768} alt="" draggable={false} />;
                return <span key={n} className="t-anillo-sobre" data-frente={n === frente || undefined} style={{ "--a": n * 360 / EN_ANILLO + "deg" } as CSSProperties}>
                  {n !== frente ? cara : <span ref={caras} className="t-sobre-caras t-giro-exhibidor" style={{ "--giro-sobre": giro + "deg" } as CSSProperties}>
                    <span className="t-sobre-cara">{cara}<Foil nivel={s.id} src={a.src} /></span>
                    <img decoding="async" className="t-sobre-img t-sobre-cara t-sobre-dorso" src={srcArte("tienda/" + DORSO_SOBRE)} width={512} height={768} alt="" draggable={false} />
                  </span>}
                </span>;
              })}
            </span>
          </button>
          <>
            <button type="button" className="t-flecha t-izq" data-ir="izq" disabled={ocupado} onClick={() => pasar(-1)} aria-label="Sobre anterior"><i /></button>
            <button type="button" className="t-flecha t-der" data-ir="der" disabled={ocupado} onClick={() => pasar(1)} aria-label="Sobre siguiente"><i /></button>
          </>
        </div>
      </div>

      <section className="pf-bloque t-lado" aria-label="Sobre elegido">
        <SubPestanas chico flechas={["arr", "aba"]} etiqueta="Tipos de sobres" valor={s.id} desactivado={ocupado} opciones={SOBRES_ALV.map(x => ({ id: x.id, texto: x.corto }))} alElegir={id => elegir(SOBRES_ALV.findIndex(x => x.id === id))} />
        {artes.length > 1 && <div className="t-minis" role="group" aria-label="Diseño del sobre">
          {artes.map((a, n) => <button key={a.id} type="button" disabled={ocupado} aria-pressed={n === k} aria-label={a.nombre} onClick={() => pasar(haciaDiseno(lugar, n, artes.length))}><img decoding="async" src={a.src} width={512} height={768} alt="" /></button>)}
          <p><b>{arte.nombre}</b>Escoge tu sobre de la suerte. Todos traen lo mismo.</p>
        </div>}
        <div className="t-ficha sm-desliza" key={s.id}>
          <h2>{s.nombre}</h2>
          <p className="t-cartas"><span>1 comodín</span><span>1 coleccionable</span><span>1 personaje</span>{sorpresas > 0 && <span className="t-sorpresa">+{sorpresas} {sorpresas > 1 ? "sorpresas" : "sorpresa"}</span>}</p>
          <p className="t-frase">{s.frase}</p>
          <ul className="t-odds" aria-label="Probabilidad de cada personaje o coleccionable">
            {RAREZAS.map(r => <li key={r} data-rareza={r}><b>{NOMBRE_RAREZA[r]}</b><strong>{porcentaje(s.pesos[r] / 100)}</strong></li>)}
          </ul>
          <details className="t-contenido-posible">
            <summary data-b="c"><Ficha b="c" />Cómo salen las cartas</summary>
            <p className="t-tasas-nota">Los porcentajes son de cada personaje y cada coleccionable.{s.asegura && ` Si ninguna sale ${NOMBRE_RAREZA[s.asegura].toLowerCase()}${s.asegura === "epica" ? " o mejor" : ""}, una se cambia por una así.`}{sorpresas > 0 && " Una sorpresa es mitad de las veces personaje y mitad coleccionable."}</p>
            <p className="t-tasas-nota">Pueden salir repetidas y también personajes que ya usas, pero nunca dos iguales en el mismo sobre. En Colección ves cuántas tienes y las cambias por {PAGO_REPETIDA.comun}, {PAGO_REPETIDA.rara}, {PAGO_REPETIDA.epica} o {PAGO_REPETIDA.legendaria} monedas, según su rareza.</p>
            <p className="t-tasas-nota">Comodines: los {COMODINES.length} salen por igual. Con {TOPE_COMODIN} copias, otro igual se cambia por {MONEDAS_SI_TOPE} monedas.</p>
          </details>
        </div>
        <div className="t-pagar">
          {!abierta ? <p className="t-precio-toque">Todavía no se puede comprar</p>
            : <BotonMando b="x" grande disabled={ocupado} aria-label={`Comprar ${s.nombre} por ${precio} monedas. Déjalo presionado`} {...sostener}>
              <b>{ocupado ? "Un momento…" : "Comprar"}</b><span className="t-precio">{MONEDA}{precio}</span></BotonMando>}
          {abierta && !ocupado && <p className="t-precio-toque">{alcanza ? "Déjalo presionado para comprar" : `Te faltan ${precio - t.monedas} monedas`}</p>}
        </div>
      </section>
    </div>
  );
}
/** Paquete de momentos (no tiene miniatura). */
export const Momento = () => <span className="t-mom"><span className="t-mini-ico"><Ico id="estallido" color /></span><small>Momentos</small></span>;
/** Símbolos sueltos de los comodines (los que tienen dibujo propio); los demás usan el suyo de texto. */
const DE_COMODIN: Record<string, IcoId> = { turno: "saltar", cambio: "cambio", escudo: "escudo", candado: "candado", suerte: "brillo", "mano-amiga": "mano", mesero: "vaso", prorroga: "espera", contrarreloj: "crono", "duelo-dados": "dado" };
export const ComodinIcono = ({ id, alterno }: { id: string; alterno?: string }) =>
  <span className={"t-mini-ico t-ico-" + id} aria-hidden="true">{DE_COMODIN[id] ? <Ico id={DE_COMODIN[id]!} /> : alterno ?? <Ico id="naipe" />}</span>;
const formatoTasa = new Intl.NumberFormat("es-MX", { style: "percent", maximumFractionDigits: 2 });
const porcentaje = (p: number) => p > 0 && p < 0.0001 ? "< 0.01 %" : formatoTasa.format(Math.min(1, Math.max(0, p)));
