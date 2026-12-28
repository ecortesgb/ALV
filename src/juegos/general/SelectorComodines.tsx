// Comodines en la partida (Elías, 27 nov, Maestro v1.72): un botón abre tu colección con los comodines que sirven en
// este juego y en este momento. Si tienes copias, «Usar»; si ya gastaste todas pero la descubriste, «Comprar y usar» al
// precio de reposición; si nunca te salió en un sobre, no se puede. El servidor descuenta o cobra y la jugada llega a la TV.
import { arteComodin, brilloComodin } from "../../app/portadas";
import { ConIco, Ico } from "../../ds/Ico";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { comodinPorId, rarezaComodin } from "../../content/tienda";
import { CON_OBJETIVO, EFECTO_EN_PARTIDA, REGLAS, TEXTO_SUERTE, esComodinPartida } from "../../content/comodinesPartida";
import { cargarTienda, inventarioDe, usarComodin, useTienda, type Inventario } from "../../servicios/tienda";
import type { MiVista } from "./celular";
import { sugeridosDe } from "../../engine/vistas";
import { conTurnoTv } from "../../pantallas/mesaEstado";
import { nombreDe, type Publico } from "./texto";
import { BrilloRareza } from "../../pantallas/BrilloRareza";
import { Ficha } from "../../pantallas/azotea/Mando";
import "./comodines.css";

const arte = (n: string) => `${import.meta.env.BASE_URL}arte/tienda/${n}`;

/** Lista vieja (mano de la partida): solo la usan partidas guardadas antes de la v1.72. */
export function SelectorComodinesMano({ cantidad, children }: { cantidad: number; children: ReactNode }) {
  return <details className="a-selector-comodines">
    <summary><Ico id="rayo" /> Comodines ({cantidad})</summary>
    <div className="a-mano" aria-label="Tus comodines">{children}</div>
  </details>;
}

let cargada = false;
/** Partidas a las que ya se les dijo qué comodines trae cada quien (Campo magnético y Cambio de humor los prestan). */
const dichas = new Set<string>();
/** A quién va un comodín: una persona o, en Cuarta pared, una regla. */
export const destino = (v: Publico, id: string) => REGLAS.find(r => r.id === id)?.texto ?? nombreDe(v, id);

/** Colección de quien tiene el turno: la de esta sesión (tienda) o la de otra cuenta que juega en este aparato. */
function useInventario(mi: MiVista): { inv: Inventario | null; fijar: (id: string, monedas: number, cantidad: number) => void } {
  const t = useTienda();
  const propio = !mi.cliente;
  const [otro, setOtro] = useState<{ yo: string; inv: Inventario } | null>(null);
  useEffect(() => {
    if (propio) { if (!cargada && mi.cuenta) { cargada = true; void cargarTienda(); } return; }
    let vivo = true;
    void inventarioDe(mi.cliente!).then(inv => { if (vivo && inv) setOtro({ yo: mi.yo, inv }); });
    return () => { vivo = false; };
  }, [propio, mi.yo, mi.cuenta]); // eslint-disable-line react-hooks/exhaustive-deps
  if (propio) return { inv: { monedas: t.monedas, comodines: t.comodines, precios: t.preciosReposicion }, fijar: () => { /* la tienda ya se actualizó */ } };
  const inv = otro?.yo === mi.yo ? otro.inv : null;
  return { inv, fijar: (id, monedas, cantidad) => setOtro(o => o && { ...o, inv: { ...o.inv, monedas, comodines: { ...o.inv.comodines, [id]: cantidad } } }) };
}

type MandarCarta = (tipo: "carta", datos: Record<string, unknown>) => Promise<boolean>;

/** El celular hecho mando los abre con SELECT sostenido: ahí van dentro del mando (que puede estar girado), sin botón flotante. */
export interface EnMando { abierto: boolean; alCerrar: () => void; /** Cuántos sirven ahora; 0 si no se puede usar ninguno. */ alPoder: (cuantos: number) => void }

export function SelectorComodines({ v, mi, mandar, enMando }: { v: Publico; mi: MiVista; /** Para decir a quién va un comodín dirigido. */ mandar?: MandarCarta; enMando?: EnMando }) {
  const { inv, fijar } = useInventario(mi);
  const [flota, setFlota] = useState(false), [omitida, setOmitida] = useState("");
  const setAbierto = (a: boolean) => { if (!enMando) setFlota(a); else if (!a) enMando.alCerrar(); };
  const [enviando, setEnviando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Comodín dirigido (Maestro v1.74): primero se elige a quién va y luego se paga.
  const [eligiendo, setEligiendo] = useState<{ id: string; comprar: boolean } | null>(null);
  const [explicando, setExplicando] = useState<string | null>(null);
  const usables = (mi.misComodines ?? []).filter(esComodinPartida);
  // Al cambiar de momento (otra etapa, otra ronda, otra persona con el teléfono) se cierra y se limpia el aviso.
  const clave = `${v.ronda}-${mi.yo}-${usables.join(",")}`;
  useEffect(() => { setAviso(null); setEligiendo(null); if (!usables.length) setAbierto(false); }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sin forma de decir a quién va, los dirigidos no se ofrecen.
  const lista = !v.comodines || !mi.cuenta || !mi.partida || !inv ? [] : usables.filter(id => !CON_OBJETIVO.includes(id) || (!!mandar && (mi.misObjetivos?.[id]?.length ?? 0) > 0));
  const gratis = mi.misGratis ?? [];
  const puedeDecir = !!v.cartasNuevas && !!mandar && !!mi.cuenta && !!inv && Object.keys(inv.precios).length > 0 && v.fase !== "terminada", dicha = `${mi.partida}|${mi.yo}`;
  useEffect(() => {
    if (!puedeDecir || dichas.has(dicha)) return;
    dichas.add(dicha);
    void mandar!("carta", { que: "tengo", lista: Object.fromEntries(Object.entries(inv!.comodines).filter(([, n]) => n > 0)) }).then(ok => { if (!ok) dichas.delete(dicha); });
  }, [puedeDecir, dicha]); // eslint-disable-line react-hooks/exhaustive-deps
  lista.sort((a, b) => Number(gratis.includes(b)) - Number(gratis.includes(a)));
  // Sugerencia del turno (Elías, 27 dic 2026): los que trae y le sirven con esta carta, con «Usar» y «Omitir». Se pregunta una vez por carta.
  const momento = `${v.ronda}-${mi.yo}-${v.fase}-${v.carta?.id ?? ""}`;
  const sugeridas = conTurnoTv(v) && !v.pausada && omitida !== momento ? sugeridosDe(v, mi.yo, lista).filter(id => gratis.includes(id) || (inv?.comodines[id] ?? 0) > 0).slice(0, 3) : [];
  const sugiere = sugeridas.length > 0, abierto = enMando ? enMando.abierto || sugiere : flota;
  const omitir = () => { setOmitida(momento); setEligiendo(null); setAviso(null); };
  // En el mando, lo que falta contestar (un reto extra o El Anillo Único) va en el mismo panel.
  const falta = enMando && mandar ? porContestar(v, mi) : false;
  const cuantos = lista.length + (falta ? 1 : 0), alPoder = enMando?.alPoder;
  useEffect(() => { alPoder?.(cuantos); }, [cuantos, alPoder]);
  useEffect(() => () => alPoder?.(0), [alPoder]);
  if (!cuantos || !inv) return null;

  const usar = async (id: string, comprar: boolean, a?: string) => {
    if (CON_OBJETIVO.includes(id as never) && !a) { setEligiendo({ id, comprar }); return; }
    setEnviando(id); setAviso(null);
    if (a && !(await mandar!("carta", { que: "apunta", a }))) { setEnviando(null); setAviso("No se pudo usar. Intenta otra vez."); return; }
    if (gratis.includes(id)) {
      const ok = await mandar!("carta", { que: "gratis", carta: id });
      setEnviando(null); setEligiendo(null);
      if (ok) { setAbierto(false); setExplicando(null); } else setAviso("No se pudo usar. Intenta otra vez.");
      return;
    }
    const r = await usarComodin({ partida: mi.partida!, cliente: mi.cliente, espejo: mi.espejo }, id, comprar);
    setEnviando(null); setEligiendo(null);
    if (typeof r === "string") setAviso(r); else { fijar(id, r.monedas, r.cantidad); setAbierto(false); setExplicando(null); }
  };

  // Elías (28 nov): un botón abajo a la izquierda (junto a Herramientas si eres anfitrión) abre un panel con scroll;
  // cada carta muestra imagen, nombre y botón, y la explicación solo al tocar «?».
  const contenido = <>
      {eligiendo ? (() => {
        const c = comodinPorId(eligiendo.id);
        return <div className="cm-elige" role="group" aria-label={`${c?.nombre ?? "Comodín"}: elige a quién`}>
          <b className="cm-panel-titulo">{c?.nombre} · {eligiendo.id === "cuarta-pared" ? "¿qué regla?" : "¿a quién?"}</b>
          <small className="cm-efecto">{EFECTO_EN_PARTIDA[eligiendo.id as keyof typeof EFECTO_EN_PARTIDA]}</small>
          <div className="cm-gente">
            {(mi.misObjetivos?.[eligiendo.id] ?? []).map(j => (
              <button key={j} type="button" className="cm-persona" disabled={!!enviando} onClick={() => void usar(eligiendo.id, eligiendo.comprar, j)}>{enviando ? "…" : destino(v, j)}</button>
            ))}
          </div>
          {aviso && <p className="cm-aviso" role="alert">{aviso}</p>}
          <button type="button" className="cm-volver" disabled={!!enviando} onClick={() => setEligiendo(null)}>Volver</button>
        </div>;
      })() : <>
        {sugiere ? <b className="cm-panel-titulo">¿Usas un comodín? <small>{v.fase === "contestando" && (v.verdadReto?.responde ?? v.turnoDe) === mi.yo ? "Estos te sirven con esta carta" : "Estos te sirven ahora"}</small></b>
          : <b className="cm-panel-titulo">En cualquier momento <small>Uno por ronda · {inv.monedas} monedas</small></b>}
        {falta && !sugiere && <Pendientes v={v} mi={mi} mandar={mandar!} />}
        <ul className="cm-rejilla" aria-label="Comodines de tu colección que sirven ahora">
          {(sugiere ? sugeridas : lista).map(id => {
            const c = comodinPorId(id), quedan = inv.comodines[id] ?? 0, precio = inv.precios[id] ?? c?.reposicion ?? 0;
            const faltan = Math.max(0, precio - inv.monedas), libre = gratis.includes(id);
            const info = explicando === id, suya = (quedan > 0 || libre) && c ? arteComodin(id) : null;
            return (
              <li key={id} className="cm-carta">
                <span className={"cm-carta-img" + (suya ? " cm-con-marco br-carta" : "")} data-rareza={suya && c ? rarezaComodin(c) : undefined}>
                  {quedan < 1 && !libre ? <img decoding="async" src={arte("carta-reverso-alv-v2.webp")} alt="" loading="lazy" /> : suya || c?.arte ? <img decoding="async" src={suya ?? arte(c!.arte!)} alt="" loading="lazy" /> : <span className="cm-ico" aria-hidden="true"><Ico id="rayo" color /></span>}
                  {suya && c && <BrilloRareza id={id} nivel={rarezaComodin(c)} mascara={brilloComodin(id)} />}
                  <button type="button" className="cm-info" aria-expanded={info} aria-label={`Qué hace ${c?.nombre ?? id}`}
                    onClick={() => setExplicando(info ? null : id)}>?</button>
                  <span className="cm-copias">{libre ? "Gratis" : quedan > 0 ? `×${quedan}` : "0"}</span>
                </span>
                <b className="cm-nombre">{c?.nombre ?? id}</b>
                {(info || sugiere && !enMando) && <small className="cm-efecto">{EFECTO_EN_PARTIDA[id]}</small>}
                {quedan > 0 || libre ? <button type="button" className="cm-usar" disabled={!!enviando} onClick={() => void usar(id, false)}>{enviando === id ? "…" : "Usar"}</button>
                  : <button type="button" className="cm-usar cm-comprar" disabled={!!enviando || faltan > 0} onClick={() => void usar(id, true)}>
                      {enviando === id ? "…" : <>Comprar y usar<small>{faltan > 0 ? `Te faltan ${faltan}` : `${precio} monedas`}</small></>}
                    </button>}
              </li>
            );
          })}
        </ul>
        {aviso && <p className="cm-aviso" role="alert">{aviso}</p>}
        {sugiere && <button type="button" className="cm-omitir" disabled={!!enviando} onClick={omitir}>{v.fase === "contestando" && v.verdadReto?.responde === mi.yo ? `Omitir y ${v.verdadReto.eleccion === "reto" ? "hacer el reto" : "contestar"}` : "Omitir"}</button>}
      </>}
  </>;
  if (sugiere && !enMando) return <section className={"cm-hoja" + (sugeridas.length < 3 ? " pocas" : "")} aria-label="Comodines sugeridos">{contenido}</section>;
  if (enMando) return abierto ? <section className="cm-mando" role="dialog" aria-modal="true" aria-label="Tus comodines">
    {contenido}
    <button type="button" className="cm-mando-cerrar" data-b="o" aria-label="Cerrar comodines" onClick={() => { if (sugiere) omitir(); enMando.alCerrar(); }}><Ficha b="o" /></button>
  </section> : null;
  return createPortal(<PanelFlotante abierto={abierto} setAbierto={setAbierto} cuantos={cuantos}>{contenido}</PanelFlotante>, document.body);
}

/** Botón fijo abajo a la izquierda y, al abrir, el panel encima con scroll. Se cierra con Escape o tocando fuera. */
function PanelFlotante({ abierto, setAbierto, cuantos, children }: { abierto: boolean; setAbierto: (a: boolean) => void; cuantos: number; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    addEventListener("keydown", tecla); addEventListener("pointerdown", fuera);
    return () => { removeEventListener("keydown", tecla); removeEventListener("pointerdown", fuera); };
  }, [abierto, setAbierto]);
  return <div ref={caja} className={"cm-flotante" + (abierto ? " abierto" : "")}>
    {abierto && <div className="cm-panel">{children}</div>}
    <button type="button" className="cm-flotante-btn" data-b="r1" aria-expanded={abierto} aria-label={abierto ? "Cerrar comodines" : `Comodines (${cuantos})`} onClick={() => setAbierto(!abierto)}>
      <b><Ico id={abierto ? "no" : "rayo"} /></b><small>{abierto ? "Ocultar" : "Comodines"}</small>
    </button>
  </div>;
}

/** Lo que dejaron los comodines en esta ronda: chips para todos y, a quien usó Dos caminos, las dos cartas para elegir. */
export function EfectosComodines({ v, yo, mi, mandar, alElegir }: { v: Publico; yo: string; mi?: MiVista; mandar?: MandarCarta; alElegir: (i: 0 | 1) => void }) {
  const ef = v.efectos;
  const duran = avisosDuraderos(v, yo);
  const falta = mi && mandar && porContestar(v, mi) ? <Pendientes v={v} mi={mi} mandar={mandar} /> : null;
  if (!ef || v.fase !== "contestando") return <>{falta}{duran.length > 0 && <ul className="cm-efectos" aria-label="Comodines en juego">{duran.map(c => <li key={c}><ConIco>{c}</ConIco></li>)}</ul>}</>;
  const objetivo = v.verdadReto ? v.verdadReto.responde : v.turnoDe;
  const chips: string[] = [...duran];
  if (ef.suerte) chips.push("✦ " + TEXTO_SUERTE[ef.suerte] + (ef.suerte === "pasa" && ef.pasoA ? ` Ahora le toca a ${nombreDe(v, ef.pasoA)}.` : ""));
  if (ef.rebaja && ef.suerte !== "suaviza") chips.push("½ Micro tamaño: se hace a la mitad.");
  if (ef.segundo === "listo") chips.push("↶ Viaje en el tiempo: si falla, lo intenta otra vez.");
  if (ef.segundo === "usado") chips.push("↶ Viaje en el tiempo: ¡otra vez!");
  if (ef.extra) chips.push(`⌛ +${ef.extra} s`);
  if (ef.contrarreloj) chips.push("◷ Bomba de tiempo: este turno tiene la mitad del tiempo.");
  if (ef.ayuda) chips.push(`✦ Mano amiga: ${nombreDe(v, ef.ayuda)} lo hace con ${nombreDe(v, objetivo)}.`);
  if (ef.duelo) chips.push(`⚄ Duelo: ${nombreDe(v, ef.duelo.reta)} sacó ${ef.duelo.dados[0]} y ${nombreDe(v, ef.duelo.rival)} sacó ${ef.duelo.dados[1]}. Lo cumple ${nombreDe(v, ef.duelo.pierde)}.`);
  if (ef.congelado) chips.push(`✦ ${nombreDe(v, ef.congelado)} pierde este turno.`);
  if (ef.velocidad) chips.push(`✦ Velocidad extrema: ${nombreDe(v, ef.velocidad)} hace otra carta después de esta.`);
  if (ef.turnoExtra) chips.push("✦ Velocidad extrema: segunda carta.");
  if (ef.mandado) chips.push(`✦ El Anillo Único: la hace ${nombreDe(v, ef.mandado)}.`);
  for (const j of ef.telarana ?? []) chips.push(`✦ Telaraña: ${nombreDe(v, j)} contesta sin levantarse y sin comodines.`);
  for (const [j, a] of Object.entries(ef.ladoOscuro ?? {})) chips.push(`✦ Lado oscuro: lo que gane ${nombreDe(v, j)} es de ${nombreDe(v, a)}.`);
  return (
    <>
      {falta}
      {chips.length > 0 && <ul className="cm-efectos" aria-label="Comodines de esta ronda">{chips.map(c => <li key={c}><ConIco>{c}</ConIco></li>)}</ul>}
      {ef.caminos && (objetivo === yo ? (
        <section className="cm-caminos" aria-label="Dos caminos: elige una carta">
          <span className="a-kick">Dos caminos · elige una</span>
          {ef.caminos.map((c, i) => <button key={c.id} type="button" className="cm-camino" onClick={() => alElegir(i as 0 | 1)}>{c.texto}</button>)}
        </section>
      ) : <p className="a-suave">{nombreDe(v, objetivo)} está eligiendo entre dos cartas…</p>)}
    </>
  );
}

/** Lo que sigue vivo entre rondas o en la ronda, para todos: mesero, castigos tocados por comodines, trampas contra ti y candados. */
export function avisosDuraderos(v: Publico, yo: string): string[] {
  const d = v.duraderos, ef = v.efectos, l: string[] = [];
  if (d?.mesero) l.push(d.mesero.jugador === yo
    ? "🍹 Eres el mesero: sirves de beber a todos hasta que acabe este juego (lo que cada quien pida, agua vale)."
    : `🍹 ${nombreDe(v, d.mesero.jugador)} es el mesero hasta que acabe este juego.`);
  for (const t of d?.trampas ?? []) if (t.a === yo) l.push(`${t.carta === "doble-castigo" ? "×2" : t.carta === "contrarreloj" ? "◷" : "✦"} ${nombreDe(v, t.de)} te lanzó ${comodinPorId(t.carta)?.nombre}: ${{
    "doble-castigo": "tu siguiente castigo va doble.", contrarreloj: "tu siguiente turno tiene la mitad del tiempo.", congelado: "pierdes tu siguiente turno.",
    telarana: "tu siguiente turno va sin levantarte y sin comodines.", "lado-oscuro": "lo que ganes en tu siguiente turno es suyo." }[t.carta]}`);
  l.push(...avisosNuevos(v, yo));
  if (d?.candados?.some(c => c.jugador === yo && c.ronda === v.ronda)) l.push("🔒 Tu Campo de fuerza te cuida esta ronda.");
  if (ef?.bloqueo) l.push(`🔒 El Campo de fuerza de ${nombreDe(v, ef.bloqueo.a)} paró el ${comodinPorId(ef.bloqueo.carta)?.nombre ?? "comodín"} de ${nombreDe(v, ef.bloqueo.de)}.`);
  const r = v.ruleta;
  if (r && r.ronda === v.ronda) {
    if (r.anulado) l.push(`◉ Castigo de ${nombreDe(v, r.jugador)} cancelado.`);
    else {
      if (r.de) l.push(`⇢ ${nombreDe(v, r.de)} pasó su castigo a ${nombreDe(v, r.jugador)}: ${r.texto}`);
      if (r.mitad) l.push(`½ El castigo de ${nombreDe(v, r.jugador)} va a la mitad.`);
      if (r.doble) l.push(`×2 El castigo de ${nombreDe(v, r.jugador)} va doble.`);
    }
  }
  return l;
}

/** Cartas nuevas que siguen vivas: las de todos y las mías. */
function avisosNuevos(v: Publico, yo: string): string[] {
  const d = v.duraderos, l: string[] = [], hasta = (r: number) => (r <= v.ronda ? "esta ronda" : `hasta la ronda ${r}`);
  if (d?.regla) l.push(`✦ Cuarta pared, ${hasta(d.regla.hasta)}: ${destino(v, d.regla.id).toLowerCase()}.`);
  if (d?.anillo) l.push(`✦ ${nombreDe(v, d.anillo.de)} tiene El Anillo Único ${hasta(d.anillo.hasta)}: decide quién hace cada carta.`);
  if (d?.reto && !debeReto(v, yo)) l.push(`✦ ${comodinPorId(d.reto.tipo)?.nombre} (${d.reto.tipo === "penitencia" ? nombreDe(v, d.reto.para[0]) : "todos"}): ${d.reto.texto}`);
  const k = d?.sinComodines?.find(x => x.jugador === yo);
  if (k) l.push(`✦ Kriptonita: no puedes usar comodines ${hasta(k.hasta)}.`);
  const r = d?.reliquias?.find(x => x.jugador === yo);
  if (r) l.push(`✦ Las Reliquias te cuidan de los castigos ${hasta(r.hasta)}.`);
  if (d?.furia?.includes(yo)) l.push("✦ Furia verde: tu próxima carta vale el doble.");
  if (d?.piedra?.includes(yo)) l.push("✦ Piel de piedra: tu próximo castigo va a la mitad.");
  const g = d?.guantelete?.find(x => x.jugador === yo);
  if (g) l.push(`✦ Infinity Gauntlet: te ${g.quedan === 1 ? "queda 1 comodín" : `quedan ${g.quedan} comodines`} gratis.`);
  return l;
}

/** ¿Tengo algo que decidir? Un reto extra sin contestar o El Anillo Único. */
const debeReto = (v: Publico, yo: string) => { const r = v.duraderos?.reto; return !!r && r.tipo !== "kraken" && v.fase !== "terminada" && !v.pausada && r.para.includes(yo) && !(yo in r.hechos); };
const porContestar = (v: Publico, mi: MiVista) => debeReto(v, mi.yo) || (mi.puedoMandar?.length ?? 0) > 0;

function Pendientes({ v, mi, mandar }: { v: Publico; mi: MiVista; mandar: MandarCarta }) {
  const [espera, setEspera] = useState(false), r = v.duraderos?.reto;
  const enviar = async (datos: Record<string, unknown>) => { setEspera(true); await mandar("carta", datos); setEspera(false); };
  return <>
    {debeReto(v, mi.yo) && <section className="cm-pendiente" aria-label={comodinPorId(r!.tipo)?.nombre}>
      <b className="cm-panel-titulo">{comodinPorId(r!.tipo)?.nombre}</b><p>{r!.texto}</p>
      <div className="cm-gente">
        <button type="button" className="cm-persona" disabled={espera} onClick={() => void enviar({ que: "reto", cumplio: true })}>Lo cumplí</button>
        <button type="button" className="cm-persona" disabled={espera} onClick={() => void enviar({ que: "reto", cumplio: false })}>No lo hice (−1)</button>
      </div>
      <small className="cm-efecto">Si no contestas antes de la siguiente ronda, pierdes 1 punto.</small>
    </section>}
    {(mi.puedoMandar?.length ?? 0) > 0 && <section className="cm-pendiente" aria-label="El Anillo Único">
      <b className="cm-panel-titulo">El Anillo Único</b><p>¿Quién hace esta carta? Si no eliges, se queda {nombreDe(v, v.verdadReto?.responde ?? v.turnoDe)}.</p>
      <div className="cm-gente">{mi.puedoMandar!.map(j => <button key={j} type="button" className="cm-persona" disabled={espera} onClick={() => void enviar({ que: "manda", a: j })}>{nombreDe(v, j)}</button>)}</div>
    </section>}
  </>;
}

/** El botón y los avisos juntos, para las pantallas que no los traían (El impostor, ALV FÍSICO). */
export function BloqueComodines({ v, mi, mandar }: { v: Publico; mi: MiVista; mandar: MandarCarta }) {
  return <div className="cm-bloque">
    <EfectosComodines v={v} yo={mi.yo} mi={mi} mandar={mandar} alElegir={i => void mandar("carta", { que: "camino", i })} />
    <SelectorComodines v={v} mi={mi} mandar={mandar} />
  </div>;
}
