// Juego rápido (Elías, 25 dic 2026): escoger uno y empezar. Sin menú ni lobby: con quién y dónde se ve, y ya.
import { useEffect, useState } from "react";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { guardarEspera, leerForma, ponerForma } from "../../app/forma";
import { recienConectada } from "../../app/pantallaMia";
import { sirveDePantalla } from "../../app/pantallaMando";
import { destinoPedido, leerItem, pedirJuego, type Pedido } from "../../app/pedidoJuego";
import { rellenar } from "../../app/relleno";
import { ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { FondoPartida } from "../../foro/FondoPartida";
import { hayNube } from "../../servicios/cliente";
import { enlace, modoLocal } from "../../servicios/enlace";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { ElegirJuego } from "../catalogo/ElegirJuego";
import { ElegirModalidad } from "../catalogo/ElegirModalidad";
import { Modalidades, useModalidad } from "../catalogo/Modalidades";
import { abrirDeSerie, armarSerie } from "../catalogo/serieAbrir";
import { Marco, aviso } from "../comun";
import { tarjetaDe, type Tarjeta } from "../mando/catalogoMando";
import { srcArte } from "../TarjetasConfig";
import { GuiaPantalla, useIrALaPantalla, usePantallaViva } from "./FormasJuego";
import { conCpu, deInicio, rango, type Quien } from "./rapido";

/** Los minijuegos sin sala viven en #/solo: su pedido se guarda con este código. */
export const CODIGO_SOLO = "solo";

export function JuegoRapido() {
  const [p, setP] = useState<Pedido | null>(null), m = useModalidad();
  useEffect(() => { if (leerForma() !== "rapido") ponerForma("rapido"); }, []);
  // Aquí todavía no se sabe quién juega: parejas, equipos y hándicap se arman desde el lobby.
  if (!p && !m.modo) return <ElegirModalidad gente={null} volver="Cambiar modo" sin={["parejas", "equipos", "handicap"]} alVolver={() => { ponerForma(null); ir("inicio"); }} alElegir={m.poner} />;
  if (!p) return <ElegirJuego gente={null} titulo="Juego rápido" volver="Modalidad" alVolver={() => m.poner(null)} alElegir={t => { const x = m.tocar(t); if (x) setP(x); }}
    elegidos={m.eligiendo ? m.lista : undefined} pie={<Modalidades m={m} gente={null} alAbrir={x => { const f = fichaDe(x); if (f.min > f.max) { aviso("Esos juegos no coinciden en cuántos juegan."); return; } setP(x); }} />} />;
  return <Armar key={p.id} t={fichaDe(p)} alVolver={() => setP(null)} />;
}

/** La ficha de lo escogido; un torneo junta lo que piden todos sus juegos. */
function fichaDe(p: Pedido): Tarjeta {
  if (p.modo !== "torneo") return { ...tarjetaDe(p)!, p };
  const l = p.lista!.map(x => tarjetaDe(leerItem(x)!)!);
  return { ...l[0]!, p, nombre: `Torneo de ${l.length} juegos`, arte: "party/copa.webp", texto: l.map(x => x.nombre).join(" · "), min: Math.max(...l.map(x => x.min)), max: Math.min(...l.map(x => x.max)), pares: l.some(x => x.pares) };
}

const QUIEN: { id: Quien; nombre: string }[] = [{ id: "cpu", nombre: "El CPU" }, { id: "yo", nombre: "Los llevo yo" }, { id: "celulares", nombre: "Con su celular" }];

function Armar({ t, alVolver }: { t: Tarjeta; alVolver: () => void }) {
  const ses = useSesion(), figura = figuraActiva(useCapsulas(ses.uid)), viva = usePantallaViva(), irALaPantalla = useIrALaPantalla(viva), grande = sirveDePantalla();
  const torneo = t.p.modo === "torneo", mini = t.p.tipo === "mini" && !torneo, r = rango(t);
  const conMini = mini || !!(torneo && t.p.lista!.some(x => x.startsWith("mini:")));
  // Un minijuego con más gente se juega en una pantalla con mandos; en un solo celular es contra el CPU.
  const [tocado, setDonde] = useState<"aqui" | "pantalla" | null>(null), donde = tocado ?? (viva || recienConectada() ? "pantalla" : "aqui");
  const opciones = QUIEN.filter(q => (q.id !== "cpu" || conCpu(t)) && (q.id !== "yo" || !conMini) && !(conMini && donde === "aqui" && !grande && q.id === "celulares"));
  // Un torneo con minijuegos y retos en un solo celular no tiene quién lo juegue: se explica y no deja empezar.
  const [elegido, setQuien] = useState<Quien>("cpu"), quien: Quien = opciones.some(q => q.id === elegido) ? elegido : opciones[0]?.id ?? "celulares";
  const sinQuien = !opciones.length;
  const [n, setN] = useState(deInicio(t)), [ocupado, setOcupado] = useState(false), [guia, setGuia] = useState(false);
  const p: Pedido = quien === "celulares" ? t.p : { ...t.p, gente: { como: quien, n } };

  /** Con `ajustar` abre los ajustes; sin él, la partida empieza de una vez. */
  const empezar = async (ajustar = false) => {
    if (ocupado) return;
    if (donde === "pantalla" && !grande) { guardarEspera(p); if (!await irALaPantalla(() => guardarEspera(null))) setGuia(true); return; }
    if (mini && quien === "cpu") { pedirJuego(CODIGO_SOLO, p, !ajustar); ir("solo"); return; }
    setOcupado(true);
    try {
      if (quien === "celulares") {
        const mia = await enlace.miSala("rapido"), sala = mia ?? await enlace.abrir("mesa", "rapido");
        if (typeof sala === "string") { aviso("El lobby para conectar celulares lo abre el administrador."); return; }
        if (sala.anfitrionId === ses.uid) { armarSerie(sala, t.p); pedirJuego(sala.codigo, t.p); }
        ir("sala", sala.codigo); return;
      }
      // Un solo aparato: sala nueva solo para este juego, sin tocar el lobby de los demás.
      const vieja = modoLocal.abierto(); if (vieja) await enlace.cerrar(vieja);
      const sala = modoLocal.abrir({ id: ses.uid, nombre: ses.nombre, figura });
      await rellenar(sala, { como: quien, n }, [ses.nombre]);
      armarSerie(sala, p);
      if (torneo) { abrirDeSerie({ sala, local: true, item: p.lista![0]!, miembros: await enlace.miembros(sala) ?? [], yo: ses.uid, nombre: ses.nombre, gente: p.gente, ya: !ajustar }); return; }
      pedirJuego(sala.codigo, p, !ajustar); ir(destinoPedido(t.p), sala.codigo);
    } catch (e) { console.error("juego rápido", e); aviso("No se pudo abrir. Intenta otra vez."); } finally { setOcupado(false); }
  };
  if (guia) return <GuiaPantalla juego={t.nombre} alVolver={() => { guardarEspera(null); setGuia(false); }} />;
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="accion" />}>
      <main className="fj-caja">
        <h1>{t.nombre}</h1>
        <div className="fj-rap">
          <div className="fj-port"><img src={srcArte(t.arte ?? "")} alt="" draggable={false} decoding="async" />{torneo && <p>{t.texto}</p>}</div>
          <div className="fj-ops" data-mando>
            {!grande && <fieldset><legend>¿Dónde se ve?</legend><div className="fj-seg">
              <button type="button" aria-pressed={donde === "aqui"} onClick={() => setDonde("aqui")}>En este celular</button>
              <button type="button" aria-pressed={donde === "pantalla"} onClick={() => setDonde("pantalla")}>En la pantalla</button></div></fieldset>}
            <fieldset><legend>¿Quién más juega?</legend><div className="fj-seg">
              {opciones.map(q => <button key={q.id} type="button" aria-pressed={quien === q.id} onClick={() => setQuien(q.id)}>{q.nombre}</button>)}</div>
              {sinQuien ? <small>En un solo celular este torneo no se puede: los minijuegos son contra el CPU y los retos no los juega el CPU. Quita unos u otros.</small> : quien === "celulares" ? <small>{hayNube ? "Sale un código QR. Cada quien elige su perfil y entra." : "Sin servidor no se pueden conectar celulares."}</small>
                : <div className="fj-cuantos"><span>{quien === "cpu" ? "Cuántos rivales" : "Cuántos más, pasando el celular"}</span>
                  <button type="button" aria-label="Menos" disabled={n <= r.min} onClick={() => setN(n - r.paso)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button><b aria-live="polite">{n}</b>
                  <button type="button" aria-label="Más" disabled={n >= r.max} onClick={() => setN(n + r.paso)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button></div>}
            </fieldset>
          </div>
        </div>
        <div className="fj-pie"><BotonAtras onClick={alVolver}>Otro juego</BotonAtras>{quien !== "celulares" && donde === "aqui" && !(torneo && t.p.tipo !== "juego") && <BotonMando b="t" disabled={ocupado} onClick={() => void empezar(true)}>Ajustes</BotonMando>}<BotonMando b="x" grande autoFocus disabled={ocupado || sinQuien || (quien === "celulares" && !hayNube)} onClick={() => void empezar()}>{ocupado ? "Abriendo…" : "Jugar"}</BotonMando></div>
      </main>
    </Marco>
  );
}
