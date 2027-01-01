// Página especial de un personaje, dentro de las hojas de su sección: su figura a un lado y todas sus cartas en bolsas de tamaño normal.
// Primero las de la serie, luego las especiales que le tocan y los lugares de las que vienen; cierra con su expediente. Tocar una carta
// la pone en figura; tocarla otra vez la abre. Con la serie completa, las cartas saltan de sus bolsas, regresan y la figura festeja.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Escena3D, figuraActiva, useCapsulas } from "../../app/figura3d";
import { aplicarPoderRemoto } from "../../app/poderes";
import { arteCartaV2, reintentarFoto } from "../../app/portadas";
import { movimientoReducido } from "../../app/preferencias";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { BIOS } from "../../content/bios";
import { cartaV2, NOMBRE_EDICION, edicionDe, overall } from "../../content/cartasV2";
import { FICHAS_PERSONAJES } from "../../content/fichasPersonajes";
import type { FiguraV2 } from "../../content/personaje";
import { figurasDe, movimientosDe, personajeTalCual, poderesDe, trajeDe, type CatalogoV3, type Principal } from "../../personajes/integracion";
import { fondoDe } from "../../personajes/niveles/paraAlbum";
import { estaCompleto, sellosVistos } from "../albumMotion";
import { Avance } from "../AlbumPiezas";
import { BotonMando } from "../azotea/Mando";
import { CartaOculta, CartaPersonaje } from "../CartaPersonaje";
import { avance, type CartaAlbum } from "../coleccionDatos";
import { SeccionMenu } from "../SeccionMenu";
import { Bolsas, type Bolsa, type MandoBolsas, type Vecina } from "./Bolsas";
import type { Especial } from "./especiales";
import { useSueltas } from "./useSueltas";

const YO = "especial", SELLOS = "alv-album-sellos";
const leerSellos = () => { try { return sellosVistos(localStorage.getItem(SELLOS)); } catch { return []; } };
const ponSello = (k: string) => { try { localStorage.setItem(SELLOS, JSON.stringify([...new Set([...leerSellos(), k])])); } catch { /* vale por esta visita */ } };
/** Cuál se estaba viendo en cada página: al volver de una ficha sigue la misma. */
const quedo = new Map<string, string>();

export function PaginaEspecial({ e, clave, quien, sueltas, nuevas, catalogo, puedeUsar, comprar, jugar, verCarta, subs, antes, despues, alAtras }: { e: Especial; /** Recuerda en qué hoja se quedó. */ clave: string; quien: Principal; /** Artes y tácticas que van aquí. */ sueltas: readonly CartaAlbum[]; nuevas: ReadonlySet<string>; catalogo: CatalogoV3; puedeUsar: (id: string) => boolean;
  comprar: (id: string, nombre: string) => void; jugar: (id: string, nombre: string) => void; verCarta: (id: string, de: HTMLElement) => void; /** Las lengüetas de la saga. */ subs?: ReactNode; antes?: Vecina; despues?: Vecina; alAtras: () => void }) {
  const { uid } = useSesion(), caps = useCapsulas(uid), { bolsa: bolsaSuelta, detalle } = useSueltas(sueltas, catalogo), bolsas = useRef<MandoBolsas | null>(null);
  const piezas = useMemo(() => { const f = new Map(figurasDe(quien).map(t => [t.id, t])); return e.piezas.flatMap(([id, corto]) => { const t = f.get(id); return t ? [{ id, corto, t }] : []; }); }, [e, quien]);
  const mias = piezas.filter(p => puedeUsar(p.id)).length, completo = estaCompleto(mias, piezas.length), otras = avance(sueltas);
  const [cual, setCual] = useState(() => quedo.get(e.id) ?? (piezas.find(p => p.id === e.id && puedeUsar(p.id)) ?? piezas.find(p => puedeUsar(p.id)) ?? piezas[0]!).id), P = piezas.find(p => p.id === cual) ?? piezas[0]!, mia = puedeUsar(P.id);
  const ficha = FICHAS_PERSONAJES[P.id], carta = cartaV2(P.id), enJuego = personajeTalCual(figuraActiva(caps)) === P.id;
  const elige = (id: string) => { if (id === P.id) return; sonar("encaje"); quedo.set(e.id, id); setCual(id); };

  // La figura: se pide cuando ya nadie va pasando de una a otra. Una escena para toda la página; mientras llega se ve su foto.
  const [pide, setPide] = useState<string | null>(null), [lista, setLista] = useState<string | null>(null), quieto = movimientoReducido();
  useEffect(() => { if (!mia) return; const r = setTimeout(() => setPide(P.id), 380); return () => clearTimeout(r); }, [P.id, mia]);
  const figuras = useMemo(() => { const f = pide && trajeDe(catalogo, pide); return f ? [{ id: YO, figura: f as unknown as FiguraV2, color: e.lugar.color2, columna: 0 }] : []; }, [catalogo, pide, e]);
  const pedida = useRef(pide); pedida.current = pide;
  const enVivo = mia && lista === P.id;
  /** Hace su poder más vistoso, o su primer movimiento. */
  const mueve = useCallback((id: string) => {
    const f = trajeDe(catalogo, id), poderes = poderesDe(f, catalogo), que = e.festejo.flatMap(x => poderes.find(p => p.id === x) ?? [])[0]?.id ?? poderes[0]?.id ?? movimientosDe(f, catalogo)[0]?.movs[0]?.id;
    if (que) aplicarPoderRemoto(YO, que, Math.floor(Date.now() / 100));
  }, [catalogo, e]);

  // ---------- Festejo ----------
  const raiz = useRef<HTMLDivElement>(null), [fiesta, setFiesta] = useState<"arma" | "lista" | null>(null), anima = useRef<Animation[]>([]), relojes = useRef<number[]>([]), visto = useRef(leerSellos().includes("e." + e.id));
  const termina = useCallback(() => { relojes.current.forEach(clearTimeout); relojes.current = []; anima.current.forEach(a => a.cancel()); anima.current = []; setFiesta(null); }, []);
  const festeja = useCallback(() => {
    relojes.current.forEach(clearTimeout); const luego = (ms: number, f: () => void) => { relojes.current.push(window.setTimeout(f, ms)); };
    ponSello("e." + e.id); visto.current = true;
    const girar = bolsas.current?.hoja ? 520 : 0; if (girar) bolsas.current!.ir(0);
    if (movimientoReducido()) { setFiesta("lista"); sonar("logroLegendario"); luego(4200, termina); return; }
    setFiesta("arma");
    luego(girar, () => {
      sonar("poder");
      const l = [...raiz.current?.querySelectorAll<HTMLElement>(".ab-hoja:not([inert]) .ab-bolsa[data-serie]") ?? []], paso = 130;
      // Las cartas salen de sus bolsas, flotan y regresan una por una, cada una medio tono más arriba.
      anima.current = l.map((x, i) => {
        const lado = i % 2 ? 1 : -1, fuera = `translate(${lado * (14 + i * 17 % 26)}%, ${(i * 23 % 40) - 24}%) rotate(${lado * (5 + i * 3 % 8)}deg) scale(1.08)`, total = 700 + i * paso + 260;
        return x.animate([{ transform: "none", easing: "cubic-bezier(.3, 0, .2, 1)" }, { transform: fuera, offset: 420 / total, easing: "linear" }, { transform: fuera, offset: (700 + i * paso) / total, easing: "cubic-bezier(.5, 0, .6, 1.3)" }, { transform: "none" }], { duration: total, fill: "both" });
      });
      l.forEach((_, i) => luego(900 + i * paso, () => sonar("encaje", 2 ** (i / 12))));
      const fin = 1050 + l.length * paso;
      luego(fin, () => { setFiesta("lista"); sonar("logroLegendario"); mueve(pedida.current ?? e.id); });
      luego(fin + 3600, termina);
    });
  }, [e, termina, mueve]);
  useEffect(() => { if (!completo || visto.current) return; const r = setTimeout(festeja, 1300); return () => clearTimeout(r); }, [completo, festeja]);
  useEffect(() => () => { relojes.current.forEach(clearTimeout); anima.current.forEach(a => a.cancel()); }, []);
  useEffect(() => { if (!fiesta) return; const k = (x: KeyboardEvent) => { if (x.key === "Escape") { x.stopPropagation(); termina(); } }; document.addEventListener("keydown", k, true); return () => document.removeEventListener("keydown", k, true); }, [fiesta, termina]);
  // La carta recién conseguida cae en su bolsa.
  const tenia = useRef(new Set(piezas.filter(p => puedeUsar(p.id)).map(p => p.id))), nueva = piezas.find(p => puedeUsar(p.id) && !tenia.current.has(p.id))?.id;
  useEffect(() => { if (nueva) { sonar("guardar"); const r = setTimeout(() => tenia.current.add(nueva), 900); return () => clearTimeout(r); } }, [nueva]);

  const cartas: Bolsa[] = [...piezas.map((p): Bolsa => {
    const tiene = puedeUsar(p.id), elegida = p.id === P.id, nivel = edicionDe(p.id);
    return { clave: p.id, serie: true, tipo: "Personaje", mia: tiene, elegida, llega: p.id === nueva, rareza: nivel, foto: tiene ? arteCartaV2(p.id)?.arte : undefined, etiqueta: `${p.corto}${tiene ? "" : ", te falta"}. ${elegida ? tiene ? "Abrir su carta" : "Conseguirla" : "Verla en figura"}`,
      cara: tiene ? <CartaPersonaje tarjeta={p.t} conseguida estilo /> : <CartaOculta nombre={p.corto} nivel={nivel} figura={p.t.foto} />, alEnfocar: () => elige(p.id),
      abrir: x => { if (!elegida) { elige(p.id); bolsas.current?.ir(0); } else if (tiene) verCarta(p.id, x); else comprar(p.id, p.t.nombre); } };
  }), ...sueltas.map(bolsaSuelta), ...e.huecos.map(([tipo, que]): Bolsa => ({ clave: "pronto-" + que, tipo, etiqueta: que, pronto: true, mia: false, rareza: "comun", cara: null, abrir: () => {} }))];

  const portada = <div className="ab-taller" role="group" aria-label="Figura" style={{ "--lugar": `url("${fondoDe(e.lugar.fondo)}")` } as CSSProperties}>
    <i className="ab-taller-luz" aria-hidden="true" />
    <div className="ab-taller-nombre"><h2 key={P.id}>{P.corto}</h2><p><b data-rareza={edicionDe(P.id)}>{NOMBRE_EDICION[edicionDe(P.id)]}</b>{carta && <span>{overall(carta)}</span>}</p>{ficha && <small>{ficha.primera}</small>}</div>
    <div className="ab-taller-figura" data-vivo={enVivo || undefined}>
      {P.t.foto && <img key={P.id} className={mia ? undefined : "sombra"} src={P.t.foto} alt={P.t.nombre} draggable={false} onError={reintentarFoto} />}
      {figuras.length > 0 && <Escena3D modo="sala" figuras={figuras} columnas={1} sinPedestal className="bio-3d" alAviso={d => { if (d.tipo === "v3") setLista(pedida.current); }} />}
    </div>
    <div className="ab-acciones">{mia ? <><BotonMando b="c" onClick={() => mueve(P.id)} disabled={!enVivo || quieto}>Poder</BotonMando><BotonMando b="t" className="ab-jugar" disabled={enJuego} onClick={() => jugar(P.id, P.t.nombre)}>{enJuego ? "En uso" : "Jugar"}</BotonMando></>
      : <BotonMando b="t" className="ab-jugar" onClick={() => comprar(P.id, P.t.nombre)}>Conseguir</BotonMando>}</div>
  </div>;
  const f = FICHAS_PERSONAJES[e.id], bio = BIOS[e.id], real = cartaV2(e.id)?.real;
  const cierre = <div className="ab-expediente"><h2>{e.serie}</h2>
    {completo ? <button type="button" className="ab-repite" data-sin-clic onClick={festeja}>✓ Completa · Repetir festejo</button> : <p className="lema">{e.lema}: <b>{mias} de {piezas.length}</b></p>}
    {bio && <blockquote>«{bio.frases[0]}»</blockquote>}
    {f && <dl>{real && <div><dt>Nombre real</dt><dd>{real}</dd></div>}<div><dt>Quién es</dt><dd>{f.descripcion}</dd></div><div><dt>Primera aparición</dt><dd>{f.primera}</dd></div>{f.autores && <div><dt>Creado por</dt><dd>{f.autores}</dd></div>}<div><dt>Dato curioso</dt><dd>{f.dato}</dd></div></dl>}</div>;

  return <SeccionMenu limpia clase="t-coleccionador ab ab-dentro ab-especial" activa="coleccion" titulo={quien.nombre} alAtras={alAtras} fijo={detalle} subs={subs}
    extra={<div className="ab-extra"><Avance mias={mias + otras.mias} total={piezas.length + otras.total} nombre={quien.nombre} nuevas={sueltas.filter(c => nuevas.has(c.clave)).length} /></div>}>
    <div ref={raiz} className="ab-cuerpo" data-fondo="" data-seccion="" style={{ "--sg": e.lugar.color, "--sg2": e.lugar.color2, "--papel": e.lugar.papel, "--fondo": `url("${fondoDe(e.lugar.fondo)}")` } as CSSProperties}>
      <Bolsas mando={bolsas} clave={clave} lista={cartas} vacio="" portada={portada} cierre={cierre} antes={antes} despues={despues}
        encima={fiesta && <div className="ab-fiesta" role="dialog" aria-label={`${e.serie}, completa`} onClick={termina}>
          {fiesta === "lista" && <><i className="ab-barrido" aria-hidden="true" /><span className="ladrillos" aria-hidden="true">{Array.from({ length: 26 }, (_, k) => <i key={k} style={{ "--x": `${(k * 61.8 + 4) % 100}%`, "--k": k % 9, "--g": `${k * 47 % 360}deg`, "--c": k % 3 ? k % 3 > 1 ? e.lugar.color2 : e.lugar.color : "#ffd23f" } as CSSProperties} />)}</span>
            <strong role="status"><small>Página especial</small>¡{e.serie}!<em>{mias} de {piezas.length}</em></strong></>}
          <BotonMando b="x" className="ab-salta" onClick={termina}>Seguir</BotonMando></div>} />
    </div>
  </SeccionMenu>;
}
