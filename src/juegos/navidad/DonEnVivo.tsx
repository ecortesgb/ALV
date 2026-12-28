// Don ALVur durante los juegos: explica al empezar y comenta la ronda (arranque, últimos segundos, puntos, quién gana) con
// frases propias de cada juego, datos, coplas y plática. Solo en la pantalla que todos ven (la TV, o el teléfono que se pasan).
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { leerNarrador } from "../../app/narrador";
import { callarVoz, decirVoz, suenaVozNarrador, useVozBloqueada } from "../../app/vozNarrador";
import { JUEGOS_NAVIDAD } from "../../content/configurar";
import { EXPLICACIONES, GRABADAS, type ClaveExplica } from "../../content/narradorVoz";
import { CLAVE_MEMORIA_NARRADOR, hechoMesa, hechoNavidad, leerMemoriaNarrador, momentoDeRonda, momentosDelFin, puntosNuevos, rellenoMesa, rellenoNavidad, sacarFraseJuego, sacarFrasePersistente, type Momento, type PulsoMesa } from "../../content/narrador";
import { quedaCrono, selFisico } from "../fisico/herramientas";
import { nombreDe, type Publico } from "../general/texto";
import { conTurnoTv, entradaDon, planoDe, type EntradaDon } from "../../pantallas/mesaEstado";
import { DonFigura } from "./DonFigura";
import "./don.css";

/** Explica el juego al empezar cada partida; se calla al cerrar la carga. */
export function useExplicaNavidad(juego: string, suena: boolean) {
  useEffect(() => {
    if (!suena || !JUEGOS_NAVIDAD.includes(juego) || !(juego in EXPLICACIONES) || leerNarrador() === "apagado") return;
    // En desarrollo React monta dos veces: con la espera solo suena la que se queda.
    const t = setTimeout(() => { decirVoz(`explica-${juego}`, EXPLICACIONES[juego as ClaveExplica].d); }, 500);
    return () => { clearTimeout(t); callarVoz(); };
  }, [juego, suena]);
}

const GRANDE = "(min-width: 900px) and (min-height: 500px)";
/** Don ALVur presenta la partida sin estar en ella (Elías, 27 dic 2026): se asoma al cuadro, dice lo suyo y se va. En pausa se calla. */
export function DonEnVivo({ v }: { v: Publico }) {
  const [dice, setDice] = useState<{ t: string; n: number; m: Momento; dura: number } | null>(null), ultimo = useRef(Date.now()), vista = useRef(v), n = useRef(0);
  const bloqueada = useVozBloqueada();
  vista.current = v;
  const nav = JUEGOS_NAVIDAD.includes(v.juegoId), toca = v.juegoId !== "jeopardy" /* ahí es el anfitrión */;
  useEffect(() => {
    if (!toca) return;
    const pulso = (x: Publico): PulsoMesa => ({ revelada: x.fase !== "contestando", esperados: x.esperados.length, faltan: x.esperados.filter(id => !x.contestaron.includes(id)).length, ronda: x.ronda, crono: selFisico(x).herr?.n ?? 0, queda: x.fase === "contestando" ? quedaCrono(x) : null, puntos: JSON.stringify(x.puntos) });
    let antes = pulso(vista.current), marcador = vista.current.puntos, pendiente: Momento | null = null, quien: string | undefined, cuantos: number | undefined, acabo = vista.current.fase === "terminada";
    const r = setInterval(() => {
      const x = vista.current, tono = leerNarrador();
      if (x.pausada || tono === "apagado") return;
      const ahora = pulso(x), nuevo = nav ? hechoNavidad(antes, ahora) : hechoMesa(antes, ahora);
      let hecho: Momento | null = nuevo ?? pendiente; const callado = Date.now() - ultimo.current;
      if (nuevo) quien = cuantos = undefined;
      if (ahora.puntos !== antes.puntos) {
        const p = x.grupos ? null : puntosNuevos(marcador, x.puntos); marcador = x.puntos;
        // En los de familia alterna lo suyo con decir a quién le tocó.
        if (p?.id && (!nav || Math.random() < 0.5)) { hecho = p.momento; quien = nombreDe(x, p.id); cuantos = p.cuantos; } else if (!nav && !p && !x.grupos) hecho = null;
      }
      if (x.fase === "terminada" && !acabo) {
        const puestos = x.jugadores.map(j => ({ id: j.id, lugar: 1 + x.jugadores.filter(o => (x.puntos[o.id] ?? 0) > (x.puntos[j.id] ?? 0)).length })), fin = x.grupos ? undefined : momentosDelFin(puestos)[0];
        hecho = fin && fin.momento !== "ultimo" ? fin.momento : null; quien = fin?.id && nombreDe(x, fin.id);
      }
      acabo = x.fase === "terminada"; antes = ahora; pendiente = null;
      if (acabo && !hecho) return;
      // Lo urgente (arranca, diez segundos, tiempo) corta lo que esté diciendo; lo demás espera a que termine.
      if (hecho && callado < 0 && /^(nav-punto|nav-ronda|mesa-(ronda|varios|revela|todos))$/.test(hecho)) { pendiente = hecho; return; }
      let m: Momento | null = hecho ?? (nav ? rellenoNavidad(x.juegoId, (ahora.queda ?? 0) > 12, callado) : rellenoMesa(x.motor, (ahora.queda ?? 0) > 12, callado)), nombre = hecho ? quien : undefined;
      if ((hecho === "nav-punto" || hecho === "mesa-varios") && Math.random() < 0.6) {
        const puestos = x.jugadores.map(j => ({ id: j.id, puntos: x.puntos[j.id] ?? 0 })).sort((a, b) => b.puntos - a.puntos), va = x.grupos ? null : momentoDeRonda([], puestos);
        if (va) { m = va.momento; nombre = va.id && nombreDe(x, va.id); }
      }
      if (!m) return;
      const tipo = ["nav-arranca", "mesa-arranca", "nav-ronda", "mesa-ronda"].includes(m) ? "arranque" : ["nav-tiempo", "mesa-revela"].includes(m) || acabo ? "cierre" : "relleno";
      const idsPropios = [`catalogo:${x.juegoId}`, `party:${x.juegoId}`, `fiesta:${x.juegoId}`];
      // Las de cada juego no están grabadas: con la voz encendida casi siempre habla, y de vez en cuando sale una escrita.
      const eligePropia = Math.random() < (bloqueada || !suenaVozNarrador() ? 0.6 : 0.2);
      let texto: string | undefined;
      if (eligePropia) {
        for (const id of idsPropios) {
          let memoria;
          try { memoria = leerMemoriaNarrador(localStorage.getItem(CLAVE_MEMORIA_NARRADOR)); } catch { memoria = leerMemoriaNarrador(null); }
          const propia = sacarFraseJuego(id, tipo, tono, memoria);
          if (!propia) continue;
          texto = propia.texto;
          try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(propia.memoria)); } catch { /* sin almacenamiento */ }
          break;
        }
      }
      let memoria;
      try { memoria = leerMemoriaNarrador(localStorage.getItem(CLAVE_MEMORIA_NARRADOR)); } catch { memoria = leerMemoriaNarrador(null); }
      const f = texto ? null : sacarFrasePersistente(m, tono, { nombre, otro: cuantos ? String(cuantos) : undefined }, memoria, suenaVozNarrador() && !bloqueada ? 9000 : undefined);
      if (!texto && !f) return;
      if (f) try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(f.memoria)); } catch { /* sin almacenamiento */ }
      // Un comentario de texto nunca corta una grabación que ya va a la mitad.
      const dura = Math.max(4500, (GRABADAS.find(g => g.v === f?.v)?.d ?? 0) * 1000 + 800);
      ultimo.current = Date.now() + dura; if (f?.v) decirVoz(f.v);
      setDice({ t: texto ?? f!.texto, n: ++n.current, m, dura });
    }, 1000);
    return () => clearInterval(r);
  }, [toca, nav, v.juegoId, bloqueada]);
  useEffect(() => { if (v.pausada) callarVoz(); }, [v.pausada]);
  useEffect(() => { if (!dice) return; const t = setTimeout(() => setDice(null), Math.max(4500, ultimo.current - Date.now())); return () => clearTimeout(t); }, [dice]);
  if (!toca) return null;
  // Por dónde entra: nunca encima del reto, la palabra ni el reloj. Si la carta sale mientras habla, se pasa a la franja.
  return <DonAsoma dice={dice} bloqueada={bloqueada} entra={v.impostor || v.aldeanos ? "franja" /* las palabras, los votos y el título van arriba */ : entradaDon(dice?.m ?? "mesa-ronda", conTurnoTv(v) ? planoDe(v, "pregunta") : null, v.fase === "contestando", !!v.tablero && (v.tablero.etapa.e === "casilla" || v.tablero.etapa.e === "moviendo" && !!v.tablero.etapa.pregunta))} />;
}

/** Don ALVur asomado al cuadro con lo que dice escrito. Sin nada que decir, no está. */
export function DonAsoma({ dice, entra, bloqueada }: { dice: { t: string; n: number; dura: number } | null; entra: EntradaDon; bloqueada?: boolean }) {
  const [grande] = useState(() => matchMedia(GRANDE).matches), caja = useRef<HTMLDivElement>(null);
  // Una frase que corta a otra vuelve a empezar su entrada.
  useEffect(() => { caja.current?.getAnimations({ subtree: true }).forEach(a => { if ("animationName" in a && String(a.animationName).startsWith("don")) { a.cancel(); a.play(); } }); }, [dice]);
  // En la raíz del documento: algunas mesas se escalan con transform y ahí «fixed» deja de ser la ventana.
  return createPortal(<div className="alv D az gd-raiz"><div ref={caja} style={{ "--dura": `${dice?.dura ?? 5000}ms` } as CSSProperties} className={"don-caja" + (grande ? " con-figura" : "") + (grande ? " don-asoma " + entra : "") + (dice ? "" : " callado")}>
    {dice && <p className="don-vivo" role="status" key={dice.n}><b>Don ALVur</b>{dice.t}</p>}
    {bloqueada && <button type="button" aria-label="Activar sonido" style={{ position: "fixed", right: 16, bottom: 16, zIndex: 1001, minHeight: 44, fontSize: 14, padding: "8px 16px" }}>Activar sonido</button>}
    {grande && <DonFigura className="don-figura" cual={dice ? (dice.n % 3 ? "saludar" : "bailar") : "espera"} n={dice?.n ?? 1000} />}
  </div></div>, document.body);
}

/** Al volver al lobby con los resultados abiertos: Don ALVur anuncia quién ganó. `suena`: solo en la pantalla que todos ven. */
export function DonResultado({ v, suena }: { v: Publico; suena: boolean }) {
  const bloqueada = useVozBloqueada();
  const [f] = useState<{ texto: string; v?: string } | null>(() => {
    const tono = leerNarrador(); if (tono === "apagado" || v.grupos || !Object.values(v.puntos).some(x => x > 0)) return null;
    const fin = momentosDelFin(v.jugadores.map(j => ({ id: j.id, lugar: 1 + v.jugadores.filter(o => (v.puntos[o.id] ?? 0) > (v.puntos[j.id] ?? 0)).length })))[0];
    if (!fin || fin.momento === "ultimo") return null;
    let memoria;
    try { memoria = leerMemoriaNarrador(localStorage.getItem(CLAVE_MEMORIA_NARRADOR)); } catch { memoria = leerMemoriaNarrador(null); }
    const propia = sacarFraseJuego(`catalogo:${v.juegoId}`, "cierre", tono, memoria);
    if (!suena || bloqueada) {
      if (propia) try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(propia.memoria)); } catch { /* sin almacenamiento */ }
      return propia ? { texto: propia.texto } : null;
    }
    const r = sacarFrasePersistente(fin.momento, tono, { nombre: fin.id && nombreDe(v, fin.id) }, memoria, 9000);
    if (r) try { localStorage.setItem(CLAVE_MEMORIA_NARRADOR, JSON.stringify(r.memoria)); } catch { /* sin almacenamiento */ }
    return r ?? (propia ? { texto: propia.texto } : null);
  });
  const [grande] = useState(() => matchMedia(GRANDE).matches);
  useEffect(() => { if (!f?.v || !suena || bloqueada) return; const t = setTimeout(() => decirVoz(f.v), 500); return () => clearTimeout(t); }, [f, suena, bloqueada]);
  if (!f || !grande) return null;
  return createPortal(<div className="alv D az gd-raiz"><div className="don-caja con-figura don-final"><p className="don-vivo" role="status"><b>Don ALVur</b>{f.texto}</p>{bloqueada && <button type="button" aria-label="Activar sonido" style={{ position: "fixed", right: 16, bottom: 16, zIndex: 1001, minHeight: 44, fontSize: 14, padding: "8px 16px" }}>Activar sonido</button>}<DonFigura className="don-figura" cual="bailar" n={1} /></div></div>, document.body);
}
