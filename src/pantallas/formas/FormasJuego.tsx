// «¿Cómo quieren jugar?» (Elías, 25 dic 2026): tres caminos separados desde el inicio. Mando: se ve en una pantalla y el
// celular solo controla. Solo: todo en este celular. Juego rápido: escoger uno y empezar.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usarControl } from "../../app/controlFisico";
import { type Forma, formaPasada, pedirPantalla, ponerForma } from "../../app/forma";
import { quitarPase, seExige } from "../../app/puerta";
import { leerPantallaMando, sirveDePantalla, soltarPantalla } from "../../app/pantallaMando";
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
import { GuiaControl } from "./GuiaControl";
import { Marco, aviso, confirmar } from "../comun";
import { useCelularEnEspera } from "../mando/useCelularEnEspera";
import { olvidarMando, recordarMando, useSalaRecordada, type SalaRecordada } from "../mando/vista";
import { srcArte } from "../TarjetasConfig";
import "../azotea/azotea.css";
import "./formas.css";

const TARJETAS: { id: Forma; nombre: string; texto: string; datos: string; color: string }[] = [
  { id: "mando", nombre: "Mando", texto: "Se ve en la tele o en una computadora. Tu celular es el control.", datos: "Con una pantalla o un control de Xbox", color: "#2f7fd6" },
  { id: "solo", nombre: "En mi celular", texto: "Todo se ve y se juega aquí. Los demás entran con su QR, o juegas contra el CPU.", datos: "Con el menú completo", color: "#8a4fd8" },
  { id: "rapido", nombre: "Juego rápido", texto: "Escoge un juego y empieza. Aquí o en la pantalla.", datos: "Sin pasar por el menú", color: "#e8a417" },
];

/** En una computadora, «Mando» es ser la pantalla. */
const EN_COMPU: Partial<Record<Forma, { nombre?: string; texto: string; datos: string }>> = {
  mando: { nombre: "Pantalla", texto: "Aquí se ve todo. Los celulares son los controles.", datos: "También con control de Xbox" },
  solo: { nombre: "En esta computadora", texto: "Se ve y se juega aquí, con teclado y ratón. Los demás entran con su QR.", datos: "Con el menú completo" },
  rapido: { texto: "Escoge un juego y empieza en esta computadora.", datos: "Sin pasar por el menú" },
};

/** ¿Ya hay una pantalla abierta con mi sala? La última que manejé o la que abrió mi cuenta en otro aparato (esa solo se mira). */
export function usePantallaViva() {
  const s = useSalaRecordada(), { uid, fase } = useSesion(), [hallada, setHallada] = useState<SalaRecordada | null>(null);
  const otra = hallada && hallada.id !== s?.id ? hallada : null, cual = otra ?? s, m = useMandoDeSala(cual?.id, uid, !!otra), hay = !!m.pantalla;
  useEffect(() => {
    if (hay || fase !== "dentro" || sirveDePantalla()) return;
    let v = true;
    const ver = () => void enlace.miSala("mando").then(async x => x ?? await enlace.miSala()).then(x => { if (v && x) setHallada(h => (h?.id === x.id ? h : { id: x.id, codigo: x.codigo })); });
    ver(); const r = setInterval(ver, 4000);
    return () => { v = false; clearInterval(r); };
  }, [hay, uid, fase]);
  return cual && m.pantalla ? { ...cual, soltar: m.soltar, otros: m.pantalla.celulares.filter(x => x !== uid).length, mia: m.pantalla.alcance.anfitrion === uid } : null;
}
type Viva = ReturnType<typeof usePantallaViva>;

/** Ir a la pantalla como mando sin volver a escanear. false: todavía no se conecta ninguna. `alSeguir`: prefirió la partida abierta. */
export function useIrALaPantalla(viva: Viva) {
  const s = useSalaRecordada();
  return async (alSeguir?: () => void): Promise<boolean> => {
    const c = caminoAlMando({ viva: viva?.codigo ?? null, sala: s?.codigo ?? null, recien: recienConectada(), clave: miPantalla() });
    if (c.a === "guia") return false;
    if (c.a === "conectar") { ponerForma("mando"); pedirRegreso(); ir("control", c.clave); return true; }
    // Una partida que quedó abierta: se pregunta, nunca se entra a ella sin avisar (Elías, 26 dic).
    const mia = await enlace.miSala(), p = mia?.codigo === c.codigo && mia.anfitrionId === sesionAhora().uid ? await enlace.partida(mia) : null;
    if (p && !p.terminada) {
      const antes = location.hash, otra = await confirmar({ titulo: `Quedó abierta una partida de ${JUEGOS.find(j => j.id === p.juego)?.nombre ?? "otro juego"}`, texto: "Si empiezan otra, esa se termina y reparte los puntos como van.", si: "Empezar otra", no: "Seguir esa" });
      if (location.hash !== antes) return true;
      if (otra) { if (!await control(p.id, "terminar")) { aviso("No se pudo terminar esa partida. Intenta otra vez."); return true; } } else alSeguir?.();
    }
    if (viva) recordarMando({ id: viva.id, codigo: viva.codigo });
    ponerForma("mando"); ir("sala", c.codigo); return true;
  };
}

/** `directo`: llegó por la liga de Mando, ya no se le pregunta. */
export function FormasJuego({ directo = false }: { directo?: boolean }) {
  const [guia, setGuia] = useState(directo), viva = usePantallaViva(), irALaPantalla = useIrALaPantalla(viva), [compu] = useState(() => sirveDePantalla() && seExige()), lista = !!viva || recienConectada(), pasada = formaPasada() ?? "mando";
  useCelularEnEspera(compu && !leerPantallaMando().activa);
  // Con las instrucciones a la vista, en cuanto aparece su pantalla se conecta sola (una vez por sala).
  const fui = useRef(""), codigoVivo = viva?.codigo ?? "", va = useRef(irALaPantalla); va.current = irALaPantalla;
  useEffect(() => { if (!guia || !codigoVivo || fui.current === codigoVivo) return; fui.current = codigoVivo; void va.current(); }, [guia, codigoVivo]);
  useEffect(() => { if (directo && miPantalla()) void va.current(); }, [directo]);
  const elegir = async (f: Forma) => {
    usarControl(false);
    if (compu) {
      // Dejar de ser la pantalla: los celulares de esa sala siguen con el juego completo.
      if (f === "mando") { if (leerPantallaMando().activa && leerPantallaMando().sala) { ponerForma(f); ir("sala", leerPantallaMando().sala!.codigo); return; } pedirPantalla(); }
      else { soltarPantalla(); quitarPase(); }
      ponerForma(f); ir(f === "rapido" ? "rapido" : "inicio"); return;
    }
    // Con más gente en la pantalla, el anfitrión decide si se pasan todos a sus celulares o solo él.
    if (f === "solo" && viva?.mia && viva.otros > 0) {
      const antes = location.hash, todos = await confirmar({ titulo: "¿Quién cambia de modo?", texto: "Todos: la pantalla se suelta y cada quien sigue en su celular. Solo yo: los demás siguen en la pantalla.", si: "Todos", no: "Solo yo" });
      if (location.hash !== antes) return;
      if (todos) { viva.soltar(); await new Promise(r => setTimeout(r, 500)); viva.soltar(); await new Promise(r => setTimeout(r, 400)); await enlace.mover({ id: viva.id, codigo: viva.codigo, modo: "mesa", anfitrionId: sesionAhora().uid }, "solo"); olvidarMando(); ponerForma("solo"); ir("sala", viva.codigo); return; }
    }
    if (f === "mando") { void irALaPantalla().then(si => { if (!si) setGuia(true); }); return; }
    ponerForma(f); ir(f === "rapido" ? "rapido" : "inicio");
  };
  if (guia) return <GuiaPantalla alVolver={() => setGuia(false)} alMenu={() => { ponerForma("mando"); ir("inicio"); }} />;
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="fiesta" />}>
      <main className="fj-caja">
        <h1>¿Cómo quieren jugar?</h1>
        <div className="fj-tarjetas" data-mando>
          {TARJETAS.map(t => ({ ...t, ...(compu ? EN_COMPU[t.id] : null) })).map((t, i) => <button key={t.id} type="button" autoFocus={t.id === pasada} className="fj-carta" style={{ "--vc": t.color, "--i": i } as CSSProperties} onClick={() => void elegir(t.id)}>
            <img src={srcArte(ARTE_FORMAS[t.id]!)} alt="" draggable={false} decoding="async" />
            <span><b>{t.nombre}</b><em>{t.texto}</em><small>{t.id === "mando" && !compu && lista ? "Tu pantalla ya está lista" : t.datos}</small></span><Ficha b="x" /></button>)}
        </div>
        <p className="fj-nota">Puedes cambiarlo cuando quieras desde el inicio.</p>
      </main>
    </Marco>
  );
}

const DIRECCION = "ecortesgb.github.io/ALV/tv";
/** Cómo poner la pantalla. El QR sale allá y se lee con la cámara: al leerlo, este celular queda de mando. */
export function GuiaPantalla({ alVolver, alMenu, juego }: { alVolver: () => void; alMenu?: () => void; juego?: string }) {
  const ancho = innerWidth >= 900 && innerHeight >= 500, [xbox, setXbox] = useState(false);
  const copiar = async () => { const url = `https://${DIRECCION}`; try { if (navigator.share) await navigator.share({ title: "ALV en la pantalla", url }); else { await navigator.clipboard.writeText(url); aviso("Dirección copiada."); } } catch { /* cerró la hoja */ } };
  if (xbox) return <GuiaControl alVolver={() => setXbox(false)} alJugar={() => { usarControl(true); ponerForma("solo"); ir("inicio"); }} />;
  return (
    <Marco clase="az fj" fondo={<FondoPartida escena="accion" />}>
      <main className="fj-caja fj-guia">
        <h1>Pon la pantalla</h1>
        <ol>
          <li>En la tele o la computadora abre<b>{DIRECCION}</b></li>
          <li>Lee con la cámara de este celular el QR que sale ahí.</li>
          <li>{juego ? <>Toca «Conectar esta pantalla» y se abre {juego}.</> : <>Toca «Conectar esta pantalla». Tu celular queda como control. Si allá ya está tu cuenta, se conecta solo.</>}</li>
        </ol>
        <p className="fj-nota">¿Laptop con cable HDMI? Ábrela en la laptop y pásala a la tele.</p>
        {ancho && <p className="fj-nota">¿Esta es la tele? <button type="button" className="fj-esta" onClick={() => { ir("tele"); setTimeout(() => location.reload(), 60); }}>Usarla de pantalla</button></p>}
        <div className="fj-pie"><BotonAtras onClick={alVolver} /><BotonMando b="c" onClick={() => void copiar()}>Mandar la dirección</BotonMando>{!juego && <BotonMando b="x" onClick={() => setXbox(true)}>Usar control de Xbox</BotonMando>}{alMenu && <BotonMando b="t" onClick={alMenu}>Ver el menú aquí</BotonMando>}</div>
      </main>
    </Marco>
  );
}
