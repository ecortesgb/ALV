// «¿Cómo quieren jugar?» (Elías, 25 dic 2026): tres caminos separados desde el inicio. Mando: se ve en una pantalla y el
// celular solo controla. Solo: todo en este celular. Juego rápido: escoger uno y empezar.
import { useState, type CSSProperties } from "react";
import { type Forma, formaPasada, ponerForma } from "../../app/forma";
import { caminoAlMando, miPantalla, pedirRegreso, recienConectada } from "../../app/pantallaMia";
import { JUEGOS } from "../../content/catalogo";
import { control } from "../../roles/pantalla/motor";
import { enlace } from "../../servicios/enlace";
import { ir } from "../../app/rutas";
import { sesionAhora, useSesion } from "../../app/sesion";
import { ARTE_FORMAS } from "../../content/arteRetos";
import { FondoPartida } from "../../foro/FondoPartida";
import { useMandoDeSala } from "../../servicios/mandoSala";
import { BotonAtras, BotonMando, Ficha } from "../azotea/Mando";
import { Marco, aviso, confirmar } from "../comun";
import { useSalaRecordada } from "../mando/vista";
import { srcArte } from "../TarjetasConfig";
import "../azotea/azotea.css";
import "./formas.css";

const TARJETAS: { id: Forma; nombre: string; texto: string; datos: string; color: string }[] = [
  { id: "mando", nombre: "Mando", texto: "Se ve en la tele o en una computadora. Tu celular es el control.", datos: "Necesita una pantalla", color: "#2f7fd6" },
  { id: "solo", nombre: "En mi celular", texto: "Todo se ve y se juega aquí. Los demás entran con su QR, o juegas contra el CPU.", datos: "Con el menú completo", color: "#8a4fd8" },
  { id: "rapido", nombre: "Juego rápido", texto: "Escoge un juego y empieza. Aquí o en la pantalla.", datos: "Sin pasar por el menú", color: "#e8a417" },
];

/** ¿Ya hay una pantalla abierta con mi sala? */
export function usePantallaViva() {
  const s = useSalaRecordada(), { uid } = useSesion(), { pantalla } = useMandoDeSala(s?.id, uid);
  return s && pantalla ? s.codigo : null;
}

/** Ir a la pantalla como mando sin volver a escanear. false: todavía no se conecta ninguna. `alSeguir`: prefirió la partida abierta. */
export function useIrALaPantalla() {
  const s = useSalaRecordada(), viva = usePantallaViva();
  return async (alSeguir?: () => void): Promise<boolean> => {
    const c = caminoAlMando({ viva, sala: s?.codigo ?? null, recien: recienConectada(), clave: miPantalla() });
    if (c.a === "guia") return false;
    if (c.a === "conectar") { ponerForma("mando"); pedirRegreso(); ir("control", c.clave); return true; }
    // Una partida que quedó abierta: se pregunta, nunca se entra a ella sin avisar (Elías, 26 dic).
    const mia = await enlace.miSala(), p = mia?.codigo === c.codigo && mia.anfitrionId === sesionAhora().uid ? await enlace.partida(mia) : null;
    if (p && !p.terminada) {
      const antes = location.hash, otra = await confirmar({ titulo: `Quedó abierta una partida de ${JUEGOS.find(j => j.id === p.juego)?.nombre ?? "otro juego"}`, texto: "Si empiezan otra, esa se termina y reparte los puntos como van.", si: "Empezar otra", no: "Seguir esa" });
      if (location.hash !== antes) return true;
      if (otra) { if (!await control(p.id, "terminar")) { aviso("No se pudo terminar esa partida. Intenta otra vez."); return true; } } else alSeguir?.();
    }
    ponerForma("mando"); ir("sala", c.codigo); return true;
  };
}

export function FormasJuego() {
  const [guia, setGuia] = useState(false), viva = usePantallaViva(), irALaPantalla = useIrALaPantalla(), lista = !!viva || recienConectada(), pasada = formaPasada() ?? "mando";
  const elegir = (f: Forma) => {
    if (f === "mando") { void irALaPantalla().then(si => { if (!si) setGuia(true); }); return; }
    ponerForma(f); ir(f === "rapido" ? "rapido" : "inicio");
  };
  if (guia) return <GuiaPantalla alVolver={() => setGuia(false)} alMenu={() => { ponerForma("mando"); ir("inicio"); }} />;
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="fiesta" />}>
      <main className="fj-caja">
        <h1>¿Cómo quieren jugar?</h1>
        <div className="fj-tarjetas" data-mando>
          {TARJETAS.map((t, i) => <button key={t.id} type="button" autoFocus={t.id === pasada} className="fj-carta" style={{ "--vc": t.color, "--i": i } as CSSProperties} onClick={() => elegir(t.id)}>
            <img src={srcArte(ARTE_FORMAS[t.id]!)} alt="" draggable={false} decoding="async" />
            <span><b>{t.nombre}</b><em>{t.texto}</em><small>{t.id === "mando" && lista ? "Tu pantalla ya está lista" : t.datos}</small></span><Ficha b="x" /></button>)}
        </div>
        <p className="fj-nota">Puedes cambiarlo cuando quieras desde el inicio.</p>
      </main>
    </Marco>
  );
}

const DIRECCION = "ecortesgb.github.io/ALV/tv";
/** Cómo poner la pantalla. El QR sale allá y se lee con la cámara: al leerlo, este celular queda de mando. */
export function GuiaPantalla({ alVolver, alMenu, juego }: { alVolver: () => void; alMenu?: () => void; juego?: string }) {
  const copiar = async () => { const url = `https://${DIRECCION}`; try { if (navigator.share) await navigator.share({ title: "ALV en la pantalla", url }); else { await navigator.clipboard.writeText(url); aviso("Dirección copiada."); } } catch { /* cerró la hoja */ } };
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="accion" />}>
      <main className="fj-caja fj-guia">
        <h1>Pon la pantalla</h1>
        <ol>
          <li>En la tele o la computadora abre<b>{DIRECCION}</b></li>
          <li>Lee con la cámara de este celular el QR que sale ahí.</li>
          <li>{juego ? <>Toca «Conectar esta pantalla» y se abre {juego}.</> : <>Toca «Conectar esta pantalla». Tu celular queda como control.</>}</li>
        </ol>
        <p className="fj-nota">¿Laptop con cable HDMI? Ábrela en la laptop y pásala a la tele.</p>
        <div className="fj-pie"><BotonAtras onClick={alVolver} /><BotonMando b="c" onClick={() => void copiar()}>Mandar la dirección</BotonMando>{alMenu && <BotonMando b="t" onClick={alMenu}>Ver el menú aquí</BotonMando>}</div>
      </main>
    </Marco>
  );
}
