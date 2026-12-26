// Elegir a qué se juega (Elías, 25 dic 2026). «¡Jugar!» entra al lobby; al «Continuar», el anfitrión escoge aquí el juego por
// tema y el formato (una partida, al mejor de 3 o torneo). Antes había modos (Físico, Party, Desmadre, Tablero y NALVideños):
// ya no existen, todos los juegos están juntos. Sin código de sala (#/modos): abre o encuentra el lobby.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ir } from "../../app/rutas";
import { olvidarPedido, pedidoDe, pedirJuego, textoPedido, type Pedido } from "../../app/pedidoJuego";
import { JUEGOS_TORNEO, nuevaSerie, ponerSerie, siguienteJuego, tituloSerie, useSerie, type Formato } from "../../app/serie";
import { useSesion } from "../../app/sesion";
import { useLatido } from "../../app/latido";
import { useLobby, useLobbyAbierto } from "../../app/lobby";
import { hayNube } from "../../servicios/cliente";
import { soyAdmin } from "../../servicios/admin";
import { enlace, esLocal, type SalaV } from "../../servicios/enlace";
import { useSala } from "../../roles/sala";
import { nombreJuego } from "../../juegos/general/texto";
import { ElegirJuego } from "../catalogo/ElegirJuego";
import type { Tarjeta } from "../mando/catalogoMando";
import { FondoPartida } from "../../foro/FondoPartida";
import { Marco, aviso } from "../comun";
import { BotonMando } from "../azotea/Mando";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "./modos.css";
const FiestaEnVivo = lazy(() => import("../fiesta-vivo/FiestaEnVivo").then(m => ({ default: m.FiestaEnVivo })));

export function ModosJuego({ codigo }: { codigo?: string }) {
  return codigo ? <ElegirModo codigo={codigo} /> : <EntrarLobby />;
}

/** Sin sala: «¡Jugar!» lleva directo al lobby. Si hay uno abierto o ya estás en uno, adentro; si no, el administrador lo abre. */
function EntrarLobby() {
  const s = useSesion();
  const lobby = useLobby();
  const info = useLobbyAbierto();
  const [sala, setSala] = useState<SalaV | null | undefined>(undefined);
  const [espero, setEspero] = useState(true);
  const hecho = useRef(false);
  // Si la persona se regresa mientras se abre el lobby, ya no se le cambia de pantalla (auditoría 28 nov).
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  useEffect(() => { let v = true; void enlace.miSala().then(x => { if (v) setSala(x); }); return () => { v = false; }; }, [s.uid]);
  // El aviso del lobby abierto llega por la red: se le da un momento antes de concluir que no hay ninguno.
  useEffect(() => { const t = setTimeout(() => setEspero(false), 1500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (hecho.current || sala === undefined) return;
    const destino = sala?.codigo ?? info?.codigo ?? lobby;
    if (destino) { hecho.current = true; ir("sala", destino); return; }
    if (espero) return;
    hecho.current = true;
    void (async () => {
      const puede = hayNube ? await soyAdmin() : true;
      if (!montado.current) return;
      if (!puede) { ir("jugar"); return; }
      const r = await enlace.abrir("mesa");
      if (!montado.current) return;
      if (typeof r === "string") { aviso(r); ir("inicio"); return; }
      ir("sala", r.codigo);
    })();
  }, [sala, info, lobby, espero]);
  return (
    <Marco clase="az mj a-centro" fondo={<FondoPartida escena="duelo" />}>
      <p className="mj-entrando a-pulso" role="status">Entrando al lobby…</p>
    </Marco>
  );
}

/** Con sala: el anfitrión elige el tema, el juego y el formato; «Atrás» regresa al lobby. */
function ElegirModo({ codigo }: { codigo: string }) {
  const [reto, setReto] = useState(() => pedidoDe(codigo, "reto")), [fiestaVivo, setFiestaVivo] = useState(!!reto);
  useEffect(() => olvidarPedido("reto"), []);
  // «Juego rápido» con celulares: ya se sabía a qué iban, el catálogo no se vuelve a preguntar.
  const [directo] = useState(() => pedidoDe(codigo, "juego") ? "configurar" as const : pedidoDe(codigo, "mini") ? "party" as const : null);
  useEffect(() => { if (directo) ir(directo, codigo); }, [directo, codigo]);
  const ses = useSesion(), s = useSala(codigo, ses.uid), sala = s.sala?.anfitrionId === ses.uid ? s.sala : null, serie = useSerie(sala?.id ?? "");
  useLatido(sala && !esLocal(sala.id) ? sala.id : undefined, ses.uid);
  const [formato, setFormato] = useState<Formato>("normal"), [lista, setLista] = useState<string[]>([]), ids = lista.map(x => x.slice(6));
  const abrir = (p: Pedido) => {
    if (p.tipo === "reto") { setReto(p.id); setFiestaVivo(true); return; }
    pedirJuego(codigo, p); ir(p.tipo === "mini" ? "party" : "configurar", codigo);
  };
  const elegir = (t: Tarjeta) => {
    if (!sala) return;
    if (formato === "torneo") {
      const x = textoPedido(t.p);
      if (t.p.tipo !== "juego") { aviso(t.p.tipo === "mini" ? "Para varios minijuegos está la Copa ALV." : "Los retos con cosas tienen su propia copa."); return; }
      if (!lista.includes(x) && lista.length >= JUEGOS_TORNEO.max) { aviso(`El torneo lleva máximo ${JUEGOS_TORNEO.max} juegos.`); return; }
      setLista(l => (l.includes(x) ? l.filter(y => y !== x) : [...l, x])); return;
    }
    // Los minijuegos y los retos llevan su formato en sus propios ajustes.
    ponerSerie(formato === "mejor3" && t.p.tipo === "juego" ? nuevaSerie(sala.id, "mejor3", [t.p.id]) : null);
    abrir(t.p);
  };
  const torneo = () => { if (!sala || lista.length < JUEGOS_TORNEO.min) return; ponerSerie(nuevaSerie(sala.id, "torneo", ids)); abrir({ tipo: "juego", id: ids[0]! }); };
  if (directo) return null;
  if (fiestaVivo) return <Suspense fallback={<Marco clase="az mj a-centro" fondo={<FondoPartida escena="fiesta" />}><p role="status">Preparando los retos…</p></Marco>}>
    <FiestaEnVivo codigo={codigo} pedido={reto} alSalir={() => { setReto(null); setFiestaVivo(false); }} /></Suspense>;
  const sigue = serie && siguienteJuego(serie);
  return <ElegirJuego gente={s.miembros.length || null} volver="Lobby" alVolver={() => ir("sala", codigo)} alElegir={elegir} elegidos={formato === "torneo" ? lista : undefined}
    pie={<div className="ej-pie">
      {serie && sigue && serie.hechas.length ? <><p>{tituloSerie(serie)}. Sigue {nombreJuego(sigue)}.</p><BotonMando b="t" onClick={() => abrir({ tipo: "juego", id: sigue })}>Seguir</BotonMando><BotonMando b="c" onClick={() => ponerSerie(null)}>Dejarlo</BotonMando></>
        : <><div className="ej-formato" role="group" aria-label="Formato de la partida">{([["normal", "Una partida"], ["mejor3", "Al mejor de 3"], ["torneo", "Torneo"]] as const).map(([id, t]) => <button key={id} type="button" aria-pressed={formato === id} onClick={() => { setFormato(id); setLista([]); }}>{t}</button>)}</div>
          {formato === "torneo" && (lista.length < JUEGOS_TORNEO.min ? <p>Elige de {JUEGOS_TORNEO.min} a {JUEGOS_TORNEO.max} juegos. Van {lista.length}.</p> : <BotonMando b="t" grande onClick={torneo}>Empezar torneo ({lista.length})</BotonMando>)}</>}
    </div>} />;
}
