// Rueda de gestos al tocar tu figura en el HUB, el Perfil, el lobby y la mesa (la misma del constructor, RuedaGestos.tsx).
// Pide el gesto a la tienda global como el menú de botones: «Especial» toca el movimiento especial que elegiste.
// Va en una capa fija porque la figura del HUB puede estar anclada al pedestal (position: fixed).
import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { pedirGesto, type Gesto } from "../../app/animaciones";
import { alAnimar } from "../../app/giro";
import { sonar } from "../../app/sonido";
import { tocarVoz } from "../../app/musica";
import { prepararVoz, urlObjeto, vozDe } from "../../app/temas";
import type { FiguraV2 } from "../../content/personaje";
import { BOTON_VOLVER, GAJO_PODERES, GAJO_TRANSFORMAR, RuedaGestos, gajosCategorias, gajosOpciones } from "./RuedaGestos";
import { conForma, seTransforma, transformar, useVersionFormas } from "../../app/formas";
import { pedirPoder, prepararPoderes } from "../../app/poderes";
import { gestosDe, movimientosDe, personajeDeFigura, poderesDe, useCatalogoV3 } from "../../personajes/integracion";
import { armarRueda, CATEGORIA_FLECHA, enCruz, pagina, type Categoria } from "./categorias";

/** Aviso de primera vez: se queda hasta que abras la rueda una vez en este aparato (Elías, 26 nov). */
const VISTA = "alv-pista-rueda-juego";
const pistaVista = () => { try { return localStorage.getItem(VISTA) === "vista"; } catch { return false; } };
const marcarVista = () => { try { localStorage.setItem(VISTA, "vista"); } catch { /* sin almacenamiento */ } };

export interface MandoRueda {
  /** Abre la rueda junto al punto tocado (coordenadas de la ventana). */
  abrir(x: number, y: number, /** Directo en una de las cuatro (las flechas del mando). */ en?: Categoria): void;
  cerrar(): void;
  /** Hace otra vez el último movimiento que se eligió aquí. */
  repetir(): void;
}

export const RuedaFigura = forwardRef<MandoRueda, { jugador: string; figura?: FiguraV2 | null;
  /** Selector de lo que se toca (tu figura): el aviso de primera vez sale arriba de ella, sin pisar textos. Sin él, no hay aviso. */
  pistaSobre?: string; /** Sale justo en ese punto, sin acomodarse a la ventana (el mando del celular, que puede ir girado). */ fija?: boolean; alCambiar?: (abierta: boolean) => void }>(function RuedaFigura({ jugador, figura, pistaSobre, fija, alCambiar }, mando) {
  const [pos, setPos] = useState<{ x: number; y: number; en?: Categoria } | null>(null);
  const [pista, setPista] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!pistaSobre || pistaVista()) { setPista(null); return; }
    const medir = () => {
      // Ya abrió la rueda: el aviso no vuelve (antes la siguiente medida lo volvía a poner).
      if (pistaVista()) { setPista(null); return; }
      const r = document.querySelector(pistaSobre)?.getBoundingClientRect();
      // En el celular se desliza a otros jugadores: el aviso es solo sobre tu figura.
      const seVe = !!r && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth;
      setPista(r && seVe && r.width > 20 && r.height > 20 ? { x: Math.max(130, Math.min(innerWidth - 130, r.left + r.width / 2)), y: Math.max(24, r.top - 8) } : null);
    };
    // Se mide otra vez un rato: la figura del HUB se acomoda en el pedestal cuando su escena carga.
    const t0 = setTimeout(medir, 1200), t1 = setInterval(medir, 1500);
    addEventListener("resize", medir);
    return () => { clearTimeout(t0); clearInterval(t1); removeEventListener("resize", medir); };
  }, [pistaSobre]);
  // Voz del personaje al hacer «Especial» (temas.ts, Elías 27 nov): se baja antes para que suene al instante.
  useEffect(() => { prepararVoz(figura, "especial"); }, [figura]);
  // El toque que cierra la rueda por fuera también suelta sobre la figura: sin esto se volvería a abrir.
  const cerro = useRef(0);

  const manos = useRef<MandoRueda | null>(null);
  useImperativeHandle(mando, () => (manos.current = {
    abrir(x, y, en) {
      if (performance.now() - cerro.current < 350) return;
      // Con el control o el teclado el clic llega sin coordenadas (0, 0): se usa el centro de tu figura.
      const r = !x && !y ? document.querySelector('[aria-label="Gestos de tu figura"]')?.getBoundingClientRect() : null;
      if (r) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
      const radio = Math.min(216, Math.max(184, innerWidth * 0.19)) / 2, borde = radio + 16;
      // Computadora: a un lado de la figura, hacia donde hay más espacio, sin taparla. Celular: no cabe al lado; se pega
      // al borde derecho (o izquierdo si tocaste a la derecha) a la altura del toque y tapa solo media figura.
      const ancho = innerWidth >= 860, haciaDerecha = x < innerWidth / 2;
      const cx = ancho ? x + (haciaDerecha ? 1 : -1) * (radio + 80) : haciaDerecha ? innerWidth - borde : borde;
      const cy = y;
      setPos(fija ? { x, y, en } : { x: Math.max(borde, Math.min(innerWidth - borde, cx)), y: Math.max(borde, Math.min(innerHeight - borde, cy)), en });
      sonar("clic");
      prepararPoderes(jugador); // se bajan ya, para que el primer poder no espere
      setPista(null); marcarVista();
    },
    cerrar: () => cerrar(),
    repetir: () => { if (ultima.current) accion(ultima.current); },
  }), [jugador, figura]); // eslint-disable-line react-hooks/exhaustive-deps
  // Las flechas del control abren aquí sus movimientos, si tu figura se ve.
  useEffect(() => fija ? undefined : alAnimar(flecha => {
    const r = [...document.querySelectorAll<HTMLElement>(pistaSobre ?? '[aria-label="Gestos de tu figura"]')].filter(e => !e.closest("[inert], [hidden]") && getComputedStyle(e).visibility !== "hidden").map(e => e.getBoundingClientRect()).find(c => c.width > 20 && c.height > 20);
    if (!r) return false;
    manos.current?.abrir(r.left + r.width / 2, r.top + r.height * .55, CATEGORIA_FLECHA[flecha]); return true;
  }), [fija, pistaSobre]);
  const abierta = !!pos, avisar = useRef(alCambiar); avisar.current = alCambiar;
  useEffect(() => { avisar.current?.(abierta); }, [abierta]);

  const ultima = useRef<Accion | null>(null);
  const accion = (a: Accion) => {
    ultima.current = a;
    if (a.tipo === "transformar") { sonar(transformar(jugador, figura) ? "poder" : "tic"); return; }
    if (a.tipo === "poder") { sonar(pedirPoder(jugador, a.id) ? (a.id.includes("-") ? "clic" : "poder") : "tic"); return; }
    // Voz del personaje en «Especial» (temas.ts).
    const voz = vozDe(figura, a.cual);
    const ok = pedirGesto(jugador, a.cual, figura);
    if (ok && voz) { void urlObjeto(voz).then(u => { if (!u || !tocarVoz(u)) sonar("poder"); }); return; }
    sonar(ok ? (a.cual === "especial" ? "poder" : "clic") : "tic");
  };
  const cerrar = useCallback(() => { cerro.current = performance.now(); setPos(null); }, []);
  if (!pos && !pista) return null;
  return (
    <div className="rg-capa">
      {pos && <RuedaAnimaciones figura={figura} jugador={jugador} x={pos.x} y={pos.y} en={pos.en} onAccion={accion} onCerrar={cerrar} />}
      {!pos && pista && <p className="rg-pista" style={{ left: `clamp(148px, ${pista.x}px, calc(100% - 148px))`, top: pista.y }} aria-hidden="true">Toca a tu personaje para animarlo</p>}
    </div>
  );
});

/** Lo que pide el círculo: un gesto (saludar, ganar, perder, especial), un poder o movimiento, o transformarse. */
export type Accion = { tipo: "gesto"; cual: Gesto } | { tipo: "poder"; id: string } | { tipo: "transformar" };

/**
 * Círculo de animaciones (categorias.ts): Baile, Festejo, Saludo y Derrota en las cuatro flechas, cada una con sus movimientos,
 * y al centro Poderes (transformarse, poderes, pelea y habilidades). Dentro, el centro es Volver. Lo usan la rueda que sale al
 * tocar tu figura (RuedaFigura) y la fija del personalizador (`fija`).
 */
export function RuedaAnimaciones({ figura, jugador, x, y, en, fija, sinTransformar, onAccion, onCerrar }: {
  figura: unknown; jugador: string; x: number; y: number; en?: Categoria; fija?: boolean; sinTransformar?: boolean;
  onAccion: (a: Accion) => void; onCerrar: () => void;
}) {
  const cat = useCatalogoV3();
  useVersionFormas();
  // En su forma de ahora: Spider-Man tiene sus poderes, Peter no.
  const enForma = figura ? conForma({ id: jugador, figura: figura as FiguraV2 }, cat).figura : null;
  const armada = armarRueda(enForma ? poderesDe(enForma, cat) : [], enForma ? movimientosDe(enForma, cat) : [], gestosDe(enForma, cat), personajeDeFigura(enForma) ?? "");
  const [sub, setSub] = useState<{ c: Categoria; pag: number } | null>(en ? { c: en, pag: 0 } : null);
  const [n, setN] = useState(0); // vuelve a montar la rueda (anima al cambiar de nivel)
  const ir = (s: { c: Categoria; pag: number } | null) => { setSub(s); setN(v => v + 1); };
  const transforma = !sinTransformar && !!figura && seTransforma(figura);
  if (transforma) armada.opciones.poderes.unshift({ cual: "transformar", txt: "Transformar", tipo: "poder" });
  const cerrarYa = useRef(onCerrar); cerrarYa.current = onCerrar;
  // Suelta: la rueda se cierra al elegir; para cambiar de nivel se queda abierta (elegir devuelve true).
  const cerrar = useCallback(() => {
    if (!fija) cerrarYa.current();
    setSub(null);
  }, [fija]);
  // Las acciones salen al momento; solo el cambio de nivel espera a que se vea lo tocado.
  const elegir = (cual: string): boolean => {
    const pasar = (s: { c: Categoria; pag: number } | null) => { setTimeout(() => ir(s), fija ? 0 : 90); return true; };
    const hacer = (a: Accion) => { onAccion(a); return false; };
    if (cual === "volver") return pasar(null);
    if (cual === "transformar") return hacer({ tipo: "transformar" });
    if (cual === "mas" && sub) return pasar({ c: sub.c, pag: sub.pag + 1 });
    if (cual.startsWith("cat:")) {
      const c = cual.slice(4) as Categoria, lista = armada.opciones[c];
      return lista.length === 1 ? elegir(lista[0]!.cual) : pasar({ c, pag: 0 }); // con uno solo se toca directo
    }
    if (cual.startsWith("poder:") || cual.startsWith("mov:")) return hacer({ tipo: "poder", id: cual.slice(cual.indexOf(":") + 1) });
    return hacer({ tipo: "gesto", cual: cual as Gesto });
  };
  const gestos = sub ? gajosOpciones(enCruz(pagina(armada.opciones[sub.c], sub.pag))).map(g => (g.cual === "transformar" ? GAJO_TRANSFORMAR : g)) : gajosCategorias(armada.principal);
  const centro = armada.opciones.poderes, boton = sub ? BOTON_VOLVER : centro.length ? { ...GAJO_PODERES, cual: "cat:poderes" } : null;
  return <RuedaGestos key={(sub ? sub.c + sub.pag : "principal") + n} gestos={gestos} boton={boton} x={x} y={y} fija={fija} grande={!fija || (!!sub && gestos.length <= 5)} onElegir={elegir} onCerrar={cerrar} />;
}
