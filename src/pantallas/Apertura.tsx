// Apertura de un sobre: escoger uno del anillo, rasgarlo, luz por rareza y pasar las cartas del mazo una por una.
// El orden viene del video que mandó Elías (Pokémon Pocket, 27 dic 2026), con nuestro sobre, cartas y botones.
// El resultado ya viene decidido (servidor o, en la demostración, la tirada local): la animación solo lo muestra.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { FiguraViva, figuraActiva, useCapsulas } from "../app/figura3d";
import { ponerPieza } from "../app/equiparPieza";
import { sesionAhora } from "../app/sesion";
import { movimientoReducido, vibrar } from "../app/preferencias";
import { sonar } from "../app/sonido";
import { useGiroLibre } from "../app/giroLibre";
import { RaizDS } from "../ds";
import { NOMBRE_RAREZA } from "../content/rarezas";
import { comodinPorId, DORSO_SOBRE, type SobreVisual } from "../content/tienda";
import type { Apertura as Resultado, Carta } from "../engine/sobresTienda";
import { ponermelo } from "../servicios/tienda";
import { aviso } from "./comun";
import { infoPieza } from "./Desbloqueo";
import { miniatura } from "./Libro";
import { ComodinIcono, Foil, Momento, srcArte } from "./Tienda";
import { arteHub } from "./azotea/Cabecera";
import { BotonMando } from "./azotea/Mando";
import { foroMenu } from "../foro/ForoMenu";
import { CartaPersonaje } from "./CartaPersonaje";
import { PERSONAJES_OCULTOS, type Tarjeta } from "../personajes/integracion";
import { cartaEspecial, fotoEspecial } from "../content/cartasEspeciales";
import { FotoEspecial } from "./CartaEspecial";
import { accesorioPorId, NOMBRE_PARTE } from "../content/accesoriosTienda";
import { archivoAro, esSaga, NOMBRE_SAGA } from "../app/medallon";

type Fase = "anillo" | "rasgar" | "extraer" | "cartas" | "resumen";
const quieto = movimientoReducido;
export const REVERSO = `${import.meta.env.BASE_URL}arte/tienda/carta-reverso-alv-v2.webp`;
/** Tarjeta que ilustra la carta: el personaje, o el dueño del traje en una carta de accesorio. */
export const tarjetaDeCarta = (c: Carta, personajes: ReadonlyMap<string, Tarjeta>) =>
  c.tipo === "personaje" ? personajes.get(c.id) : c.tipo === "accesorio" ? personajes.get(accesorioPorId(c.id)?.donante ?? c.id.split("--")[0]!) : undefined;
export function Apertura({ sobre, apertura: resultado, deEspaldas = false, personajes, alOtro, alColeccion }: { sobre: SobreVisual; apertura: Resultado; deEspaldas?: boolean; personajes: ReadonlyMap<string, Tarjeta>; alOtro: () => void; alColeccion: () => void }) {
  // Las aperturas anteriores pueden incluir cartas retiradas. Conservamos el resultado contable, no las mostramos.
  const apertura = { ...resultado, cartas: resultado.cartas.filter(c => c.tipo !== "accesorio" && c.tipo !== "pieza" && (c.tipo !== "personaje" || !PERSONAJES_OCULTOS.has(c.id))) };
  const [fase, setFase] = useState<Fase>("anillo");
  // El sobre y cada carta guardan sus grados: media vuelta enseña el otro lado. Una carta de frente está a 180.
  const [giroSobre, setGiroSobre] = useState(deEspaldas ? 180 : 0), sobreDeEspaldas = giroSobre % 360 !== 0;
  const [giros, setGiros] = useState<Record<number, number>>({});
  const [vistas, setVistas] = useState(0), [masLejos, setMasLejos] = useState(0);
  /** La carta que se está yendo al fondo del mazo, o regresando de ahí. */
  const [mueve, setMueve] = useState<{ k: number; como: "sale" | "vuelve" } | null>(null);
  const carasSobre = useRef<HTMLSpanElement>(null), carasCarta = useRef<HTMLSpanElement>(null);
  const [corte, setCorte] = useState(0);
  const arrastre = useRef<number | null>(null);
  const toqueCarta = useRef<number | null>(null);
  const deslizoCarta = useRef(false);
  const dialogo = useRef<HTMLDivElement>(null);
  const n = apertura.cartas.length, mejor = apertura.mejor;
  // El ✕ queda listo en cada paso; Enter y el control lo aprietan.
  useEffect(() => { (dialogo.current?.querySelector<HTMLElement>("[data-b=x]:not(:disabled)") ?? dialogo.current)?.focus(); }, [fase]);

  // El sello se separa primero. El mazo sale por detrás del cuerpo del sobre.
  useEffect(() => {
    if (fase !== "extraer") return;
    const reduce = quieto();
    const id = setTimeout(() => {
      setFase(n ? "cartas" : "resumen");
    }, reduce ? 0 : 1000);
    const luz = reduce ? undefined : setTimeout(() => { sonar(mejor); vibrar(40); foroMenu.current?.fiesta(); }, 240);
    return () => { clearTimeout(id); clearTimeout(luz); };
  }, [fase, mejor, n]);

  const rasgar = () => { if (fase !== "rasgar" || corte) return; setCorte(1); sonar("rasgar"); vibrar([30, 30, 60]); };
  useEffect(() => {
    if (fase !== "rasgar" || !corte) return;
    const id = setTimeout(() => setFase("extraer"), quieto() ? 0 : 280);
    return () => clearTimeout(id);
  }, [fase, corte]);
  const carta = apertura.cartas[vistas];
  const personaje = carta ? tarjetaDeCarta(carta, personajes) : undefined;
  const giroDe = (k: number) => giros[k] ?? (sobreDeEspaldas ? 0 : 180), deFrente = (k: number) => Math.abs(giroDe(k) / 180) % 2 === 1;
  const revelada = deFrente(vistas), todas = masLejos >= n - 1;
  const voltear = (medias: number) => { sonar("voltear"); setGiros(g => ({ ...g, [vistas]: giroDe(vistas) + medias * 180 })); };
  const voltearSobre = (medias: number) => { sonar("tic"); setGiroSobre(g => g + medias * 180); };
  useGiroLibre(carasSobre, voltearSobre, fase === "rasgar" && !corte);
  useGiroLibre(carasCarta, voltear, fase === "cartas");
  /** Manda la de arriba al fondo y descubre la de abajo; o regresa la última. Da la vuelta solo cuando ya se vieron todas. */
  const pasar = (d: 1 | -1) => {
    if (n < 2) return;
    if (d > 0 && !revelada) return voltear(1); // tapada: primero se descubre
    if (d < 0 && !vistas && !todas) return;
    const a = (vistas + d + n) % n;
    sonar("tic"); setMueve({ k: d > 0 ? vistas : a, como: d > 0 ? "sale" : "vuelve" }); setVistas(a); setMasLejos(m => Math.max(m, a));
  };
  const siguiente = () => { if (!revelada) voltear(1); else if (vistas + 1 >= n) setFase("resumen"); else pasar(1); };
  const destello = fase === "cartas" && carta && revelada ? destelloDe(carta, personaje) : undefined;
  // Una épica o legendaria se festeja al descubrirla: gira y se ilumina el fondo.
  useEffect(() => { if (destello) { sonar(destello); vibrar(40); } }, [destello, vistas]);
  const frenteSobre = sobre.src;

  // Capa propia sobre todo (como los avisos): dentro del marco la posición fija no cubría la pantalla.
  return createPortal(
    <RaizDS className="az a-capa t-tienda t-ap-raiz">
    <div ref={dialogo} tabIndex={-1} className={`t-ap t-fase-${fase} t-luz-${mejor}`} data-gala={destello} role="dialog" aria-modal="true" aria-label={`Abriendo ${sobre.nombre}`}
      style={{ "--c": sobre.color } as CSSProperties}>
      <div className="t-ap-rayos" aria-hidden="true" />
      {mejor === "legendaria" && fase === "extraer" && <Confeti />}

      {fase === "anillo" && <Anillo src={frenteSobre} foil={sobre.foil} deEspaldas={sobreDeEspaldas} alElegir={() => { sonar("voltear"); setFase("rasgar"); }} alSaltar={() => setFase("resumen")} />}

      {(fase === "rasgar" || fase === "extraer") && (
        <div className="t-ap-centro">
          <div className="t-ap-escenario" data-cortado={!!corte}>
          {fase === "extraer" && n > 0 && <div className="t-ap-salida" aria-hidden="true">
            {sobreDeEspaldas || !carta ? <img decoding="async" src={REVERSO} alt="" /> : <CartaFrente c={carta} personaje={personaje} />}
          </div>}
          <button type="button" className={"t-ap-sobre" + (corte ? " t-rasgado" : "")}
            disabled={!!corte} data-ir="izq der"
            aria-label={sobreDeEspaldas ? "Girar sobre al frente" : "Girar sobre al reverso"}
            onClick={() => { if (arrastre.current === null && !corte) voltearSobre(1); }}
            onPointerDown={e => { arrastre.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={e => {
              if (arrastre.current === null) return;
              const distancia = e.clientX - arrastre.current;
              if (!quieto()) e.currentTarget.style.setProperty("--t-inclinacion", `${distancia / 15}deg`);
              if (Math.abs(distancia) > 60) { arrastre.current = null; rasgar(); }
            }}
            onLostPointerCapture={e => { arrastre.current = null; e.currentTarget.style.removeProperty("--t-inclinacion"); }}>
            <span ref={carasSobre} className="t-sobre-caras t-giro-exhibidor" style={{ "--giro-sobre": giroSobre + "deg" } as CSSProperties}>
              {[frenteSobre, srcArte("tienda/" + DORSO_SOBRE)].map((arte, i) => (
                <span className={"t-sobre-cara" + (i ? " t-sobre-dorso" : "")} key={arte}>
                  <img decoding="async" className="t-ap-cuerpo" src={arte} alt="" draggable={false} />
                  <img decoding="async" className="t-ap-tira" src={arte} alt="" draggable={false} />
                  {!i && !corte && <Foil nivel={sobre.foil} src={arte} />}
                </span>
              ))}
            </span>
          </button>
          {!corte && <button type="button" className="t-ap-guia" aria-label="Rasgar sello" onClick={rasgar}
            onPointerDown={e => { arrastre.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={e => { if (arrastre.current !== null && Math.abs(e.clientX - arrastre.current) > 60) rasgar(); }}
            onLostPointerCapture={() => { arrastre.current = null; }} />}
          </div>
          <p className="t-ap-texto t-sfx">
            {!corte ? "Desliza para rasgar" : "¡Sobre abierto!"}
          </p>
          <div className="t-ap-mandos">
            <BotonMando b="o" onClick={() => setFase("resumen")}>Saltar</BotonMando>
            <BotonMando b="x" grande disabled={!!corte} onClick={rasgar}>Abrir</BotonMando>
          </div>
        </div>
      )}

      {fase === "cartas" && carta && (
        <div className="t-ap-mesa">
          <p className="t-ap-progreso" aria-live="polite">Carta {vistas + 1} de {n}{revelada ? " · " + nombreCarta(carta, personaje) + ("rareza" in carta ? " · " + NOMBRE_RAREZA[carta.rareza] : "") : ""}</p>
          <div className="t-mesa-mazo">
          {n > 1 && <button type="button" className="t-flecha t-izq" data-ir="izq" disabled={!vistas && !todas} onClick={() => pasar(-1)} aria-label="Carta anterior"><i /></button>}
          <button type="button" className="t-mazo"
            aria-label={!revelada ? "Revelar carta" : vistas + 1 === n ? "Ver resultado" : "Siguiente carta"}
            onPointerDown={e => { toqueCarta.current = e.clientX; deslizoCarta.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerCancel={() => { toqueCarta.current = null; }}
            onPointerUp={e => {
              const d = toqueCarta.current === null ? 0 : e.clientX - toqueCarta.current;
              if (Math.abs(d) >= 40) {
                deslizoCarta.current = true;
                if (d > 0 && (vistas || todas) && n > 1) pasar(-1); else siguiente();
              }
              toqueCarta.current = null;
            }}
            onClick={e => { if (e.detail === 0 || !deslizoCarta.current) siguiente(); deslizoCarta.current = false; }}>
            {apertura.cartas.map((c, k) => {
              const p = (k - vistas + n) % n, arriba = p === 0, t = tarjetaDeCarta(c, personajes);
              return <span key={k} className="t-mazo-sitio" data-mueve={mueve?.k === k ? mueve.como : undefined} data-gala={arriba ? destello : undefined} aria-hidden={!arriba}
                style={{ "--p": Math.min(p, 3), zIndex: n - p } as CSSProperties} onAnimationEnd={e => { if (e.target === e.currentTarget && mueve?.k === k) setMueve(null); }}>
                <span ref={arriba ? carasCarta : undefined} className={"t-mazo-carta" + (arriba && revelada ? " t-volteada" : "")} style={{ "--giro-sobre": giroDe(k) + "deg" } as CSSProperties}>
                  <span className="t-cara t-reverso" aria-hidden="true"><img decoding="async" src={REVERSO} alt="" /></span>
                  <span className="t-cara t-frente" aria-hidden={!deFrente(k)} data-revelado={arriba ? destello : undefined}><CartaFrente c={c} personaje={t} />{arriba && revelada && <Cuantas c={c} />}</span>
                </span>
              </span>;
            })}
          </button>
          {n > 1 && <button type="button" className="t-flecha t-der" data-ir="der" onClick={() => pasar(1)} aria-label="Carta siguiente"><i /></button>}
          </div>
          <div className="t-ap-mandos">
            <BotonMando b="o" onClick={() => setFase("resumen")}>Saltar</BotonMando>
            <BotonMando b="x" grande onClick={siguiente}>{!revelada ? "Voltear" : vistas + 1 === n ? "Ver todo" : "Siguiente"}</BotonMando>
          </div>
        </div>
      )}

      {fase === "resumen" && <Resumen apertura={apertura} personajes={personajes} alOtro={alOtro} alColeccion={alColeccion} />}
    </div>
    </RaizDS>,
    document.body,
  );
}

const nombreCarta = (c: Carta, t?: Tarjeta) => c.tipo === "personaje" ? t?.nombre ?? c.id
  : c.tipo === "coleccionable" ? cartaEspecial(c.id)?.titulo ?? c.id
  : c.tipo === "accesorio" ? `${NOMBRE_PARTE[accesorioPorId(c.id)?.parte ?? "accesorio"]} · ${t?.nombre ?? c.id}`
  : c.tipo === "pieza" ? infoPieza(c.id).nombre : c.tipo === "comodin" ? comodinPorId(c.id)?.nombre ?? c.id
  : c.tipo === "aro" ? `Aro ${esSaga(c.id) ? NOMBRE_SAGA[c.id] : c.id}` : `${c.cantidad} monedas`;
const destelloDe = (c: Carta, t?: Tarjeta) => (c.tipo === "pieza" || c.tipo === "personaje" || c.tipo === "coleccionable" || c.tipo === "accesorio" || c.tipo === "aro") && (c.rareza === "epica" || c.rareza === "legendaria")
  ? c.rareza : (c.tipo === "comodin" && c.especial) || t?.tamano === "grande" ? "epica" : undefined;

export function CartaFrente({ c, personaje }: { c: Carta; personaje?: Tarjeta }) {
  if (c.tipo === "personaje") return personaje ? <CartaPersonaje tarjeta={personaje} nivel={c.rareza} conseguida />
    : <span className={"t-carta r-" + c.rareza}><span className="t-carta-nombre">{nombreCarta(c)}</span></span>;
  if (c.tipo === "coleccionable") {
    const e = cartaEspecial(c.id);
    return e && fotoEspecial(e.id) ? <FotoEspecial carta={e} /> : <span className={"t-carta r-" + c.rareza}>
      <span className="t-carta-banda">{NOMBRE_RAREZA[c.rareza]}</span><span className="t-carta-nombre">{nombreCarta(c)}</span></span>;
  }
  if (c.tipo === "accesorio") {
    const a = accesorioPorId(c.id);
    return personaje ? <CartaPersonaje tarjeta={personaje} nivel={c.rareza} conseguida accesorio={a?.parte ?? "accesorio"} />
      : <span className={"t-carta r-" + c.rareza}><span className="t-carta-nombre">{nombreCarta(c)}</span></span>;
  }
  if (c.tipo === "pieza") {
    const info = infoPieza(c.id);
    return (
      <span className={"t-carta r-" + c.rareza}>
        <span className="t-carta-banda">{NOMBRE_RAREZA[c.rareza]}</span>
        <span className="t-carta-arte">{info.mini ? <img decoding="async" src={miniatura(info.mini)} alt="" /> : <Momento />}</span>
        <span className="t-carta-nombre">{info.nombre}</span>
        <span className="t-carta-efecto">Pieza para personalizar tu figura.</span>
        <span className="t-nuevo t-sfx">¡Nuevo!</span>
      </span>
    );
  }
  if (c.tipo === "aro") {
    return (
      <span className={"t-carta t-carta-aro r-" + c.rareza}>
        <span className="t-carta-banda">{NOMBRE_RAREZA[c.rareza]}</span>
        <span className="t-carta-arte">{esSaga(c.id) && <img decoding="async" src={srcArte(archivoAro(c.id))} alt="" draggable={false} />}</span>
        <span className="t-carta-nombre">{nombreCarta(c)}</span>
        <span className="t-carta-efecto">Aro para tu medallón. Elígelo en tu perfil.</span>
        <span className="t-nuevo t-sfx">¡Nuevo!</span>
      </span>
    );
  }
  if (c.tipo === "comodin") {
    const x = comodinPorId(c.id);
    if (x?.arte) return (
      <span className="t-carta t-carta-comodin ilustrada" data-comodin={c.id}>
        <span className="t-comodin-cab">
          <span className="t-comodin-sello">{x.trampa ? "Trampa" : c.especial ? "Especial" : "Comodín"}</span>
          <span className="t-carta-nombre">{x.nombre}</span>
          <span className="t-comodin-glifo"><ComodinIcono id={c.id} alterno={x.icono} /></span>
        </span>
        <span className="t-carta-arte"><img decoding="async" src={srcArte("tienda/" + x.arte)} alt="" loading="lazy" draggable={false} /></span>
        <span className="t-carta-efecto">{x.efecto}</span>
      </span>
    );
    return (
      <span className={"t-carta t-carta-comodin" + (c.especial ? " t-especial" : "")}>
        <span className="t-carta-banda">{c.especial ? "Comodín especial" : "Comodín"}</span>
        <span className="t-carta-arte"><ComodinIcono id={c.id} alterno={x?.icono} /></span>
        <span className="t-carta-nombre">{x?.nombre ?? c.id}</span>
        <span className="t-carta-efecto">{x?.efecto}</span>
      </span>
    );
  }
  return (
    <span className="t-carta t-carta-monedas">
      <span className="t-carta-banda">Ya tienes 9</span>
      <span className="t-carta-arte"><img decoding="async" className="t-moneda t-moneda-xl" src={arteHub("moneda")} alt="" /></span>
      <span className="t-carta-nombre">+{c.cantidad} monedas</span>
      <span className="t-carta-efecto">Se agregaron a tu saldo.</span>
    </span>
  );
}

/** «¡Nueva!» o cuántas llevas ya de esa carta. */
function Cuantas({ c }: { c: Carta }) {
  if (c.tipo !== "personaje" && c.tipo !== "coleccionable" || !c.cantidad) return null;
  return c.cantidad === 1 ? <span className="t-cuantas nueva">¡Nueva!</span> : <span className="t-cuantas">Repetida ×{c.cantidad}</span>;
}

function Resumen({ apertura, personajes, alOtro, alColeccion }: { apertura: Resultado; personajes: ReadonlyMap<string, Tarjeta>; alOtro: () => void; alColeccion: () => void }) {
  const piezas = apertura.cartas.filter((c): c is Extract<Carta, { tipo: "pieza" }> => c.tipo === "pieza");
  const [elegida, setElegida] = useState<string | null>(piezas[piezas.length - 1]?.id ?? null);
  const [puestas, setPuestas] = useState<Set<string>>(new Set());
  const caps = useCapsulas(sesionAhora().uid || "nadie");
  const actual = figuraActiva(caps);
  const vista = useMemo(() => (elegida && !puestas.has(elegida) ? ponerPieza(actual, elegida) ?? actual : actual), [actual, elegida, puestas]);

  const poner = () => {
    if (!elegida) return;
    const k = ponermelo(elegida);
    if (!k) { aviso("No se pudo poner esa pieza."); return; }
    sonar("encaje"); vibrar(30);
    setPuestas(s => new Set([...s, elegida]));
    aviso(`¡Listo! Ya la traes puesta (espacio ${k}).`);
  };

  return (
    <div className={"t-ap-resumen" + (piezas.length ? "" : " sin-figura")} data-cartas={apertura.cartas.length}>
      {piezas.length > 0 && (
        <div className="t-ap-figura">
          <FiguraViva figura={vista} className="t-ap-viva" />
          <div className="t-ap-pedestal" aria-hidden="true" />
        </div>
      )}
      <div className="t-ap-lado">
        <h2 className="t-sfx">{apertura.cartas.length ? "¡Lo que te salió!" : "No hay cartas visibles en esta apertura"}</h2>
        <div className="t-ap-lista">
          {apertura.cartas.map((c, k) => (
            <button key={k} type="button" disabled={c.tipo !== "pieza"}
              className={"t-ap-item" + (c.tipo === "pieza" && c.id === elegida ? " t-on" : "")}
              onClick={() => { if (c.tipo === "pieza") { sonar("tic"); setElegida(c.id); } }}>
              <CartaFrente c={c} personaje={tarjetaDeCarta(c, personajes)} /><Cuantas c={c} />
              {c.tipo === "pieza" && puestas.has(c.id) && <span className="t-puesta">Puesta</span>}
            </button>
          ))}
        </div>
        <div className="t-ap-botones">
          <BotonMando b="o" onClick={alOtro}>Volver</BotonMando>
          <BotonMando b="c" onClick={alColeccion}>Colección</BotonMando>
          {elegida ? <BotonMando b="x" grande disabled={puestas.has(elegida)} onClick={poner}>{puestas.has(elegida) ? "Puesta" : "Ponérmelo"}</BotonMando>
            : <BotonMando b="x" grande onClick={alOtro}>Otro sobre</BotonMando>}
        </div>
      </div>
    </div>
  );
}

const EN_ANILLO = 12;
/** Sobres iguales en círculo para tomar uno. Las cartas ya vienen decididas desde la compra: cualquiera trae lo mismo, y así lo dice. */
function Anillo({ src, foil, deEspaldas, alElegir, alSaltar }: { src: string; foil?: string; deEspaldas: boolean; alElegir: () => void; alSaltar: () => void }) {
  const [i, setI] = useState(0), aro = useRef<HTMLSpanElement>(null), toque = useRef<number | null>(null), deslizo = useRef(false);
  const paso = (d: number) => { sonar("tic"); setI(x => x + d); };
  const inclina = (dx: number) => { const e = aro.current; if (!e) return; if (dx) { e.setAttribute("data-arrastre", ""); e.style.setProperty("--arrastre", dx / 5 + "deg"); } else { e.removeAttribute("data-arrastre"); e.style.removeProperty("--arrastre"); } };
  useGiroLibre(aro, n => paso(-n), true, 360 / EN_ANILLO); // la palanca derecha también le da vuelta
  return <div className="t-ap-centro t-ap-anillo">
    <p className="t-ap-texto t-sfx">Toma un sobre</p>
    <div className="t-anillo-zona">
      <button type="button" className="t-flecha t-izq" data-ir="izq" onClick={() => paso(-1)} aria-label="Sobre anterior"><i /></button>
      <button type="button" className="t-anillo" aria-label="Tomar este sobre"
        onPointerDown={e => { toque.current = e.clientX; deslizo.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { if (toque.current === null) return; const dx = e.clientX - toque.current; if (Math.abs(dx) > 8) { deslizo.current = true; inclina(dx); } }}
        onPointerUp={e => { if (toque.current === null) return; const n = -Math.round((e.clientX - toque.current) / 5 / (360 / EN_ANILLO)); toque.current = null; inclina(0); if (n) paso(n); }}
        onLostPointerCapture={() => { toque.current = null; inclina(0); }}
        onClick={e => { if (e.detail === 0 || !deslizo.current) alElegir(); }}>
        <span ref={aro} className="t-anillo-aro" style={{ "--giro": -i * 360 / EN_ANILLO + "deg" } as CSSProperties}>
          {Array.from({ length: EN_ANILLO }, (_, k) => <span key={k} className="t-anillo-sobre" data-frente={(i % EN_ANILLO + EN_ANILLO) % EN_ANILLO === k || undefined} style={{ "--a": k * 360 / EN_ANILLO + "deg" } as CSSProperties}>
            <img decoding="async" src={deEspaldas ? srcArte("tienda/" + DORSO_SOBRE) : src} alt="" draggable={false} />
            {!deEspaldas && (i % EN_ANILLO + EN_ANILLO) % EN_ANILLO === k && <Foil nivel={foil} src={src} />}
          </span>)}
        </span>
      </button>
      <button type="button" className="t-flecha t-der" data-ir="der" onClick={() => paso(1)} aria-label="Sobre siguiente"><i /></button>
    </div>
    <p className="t-anillo-nota">Escoge el de la suerte. Todos traen lo mismo.</p>
    <div className="t-ap-mandos">
      <BotonMando b="o" onClick={alSaltar}>Saltar</BotonMando>
      <BotonMando b="x" grande onClick={alElegir}>Este</BotonMando>
    </div>
  </div>;
}

function Confeti() {
  const piezas = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ i, x: Math.random() * 100, d: Math.random() * 0.8, r: Math.random() * 360, c: ["#ffd23f", "#ffb21f", "#fff4c2", "#ff3fb4", "#3fb6ff"][i % 5] })), []);
  return (
    <div className="t-ap-confeti" aria-hidden="true">
      {piezas.map(p => <i key={p.i} style={{ left: `${p.x}%`, animationDelay: `${p.d}s`, background: p.c, transform: `rotate(${p.r}deg)` }} />)}
    </div>
  );
}
