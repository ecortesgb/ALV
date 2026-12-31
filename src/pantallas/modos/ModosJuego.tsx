// Elegir a qué se juega (Elías, 25 dic 2026). «¡Jugar!» entra al lobby; al «Continuar», el anfitrión escoge aquí la modalidad
// (partida rápida, al mejor de 3, torneo, tablero, parejas, equipos o hándicap) y luego el juego por tema. Antes había modos (Físico, Party, Desmadre, Tablero y NALVideños):
// ya no existen, todos los juegos están juntos. Sin código de sala (#/modos): abre o encuentra el lobby.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ir } from "../../app/rutas";
import { destinoPedido, leerItem, olvidarPedido, pedidoDe, pedirJuego, type Pedido } from "../../app/pedidoJuego";
import { ponerSerie, serieDe, siguienteJuego, sumar, tituloSerie, useSerie } from "../../app/serie";
import { useSesion } from "../../app/sesion";
import { useLatido } from "../../app/latido";
import { elegirArena } from "../../app/salaArena";
import { useLobby, useLobbyAbierto } from "../../app/lobby";
import { hayNube } from "../../servicios/cliente";
import { leerForma } from "../../app/forma";
import { soyAdmin } from "../../servicios/admin";
import { enlace, esLocal, type SalaV } from "../../servicios/enlace";
import { useSala } from "../../roles/sala";
import { claveFiesta, recuperarFiesta } from "../fiesta-vivo/persistencia";
import { ElegirJuego } from "../catalogo/ElegirJuego";
import { ElegirModalidad, Ventajas } from "../catalogo/ElegirModalidad";
import { razonCon } from "../catalogo/modalidad";
import { Modalidades, useModalidad } from "../catalogo/Modalidades";
import { rellenarHasta } from "../../app/relleno";
import { abrirDeSerie, armarSerie, completar, lugaresDeReto, motivoSerie, nombreItem, olvidarReto } from "../catalogo/serieAbrir";
import { FondoPartida } from "../../foro/FondoPartida";
import { Marco, aviso } from "../comun";
import { BotonMando } from "../azotea/Mando";
import "../azotea/azotea.css";
import "../perfil/perfil.css";
import "./modos.css";
const FiestaEnVivo = lazy(() => import("../fiesta-vivo/FiestaEnVivo").then(m => ({ default: m.FiestaEnVivo })));

export function ModosJuego({ codigo, arena = false }: { codigo?: string; /** Sin código: al lobby, con Arena elegida. */ arena?: boolean }) {
  return codigo ? <ElegirModo codigo={codigo} /> : <EntrarLobby arena={arena} />;
}

/** Sin sala: «¡Jugar!» lleva directo al lobby. Si hay uno abierto o ya estás en uno, adentro; si no, el administrador lo abre. */
function EntrarLobby({ arena }: { arena: boolean }) {
  const s = useSesion();
  const lobby = useLobby();
  const info = useLobbyAbierto();
  const [sala, setSala] = useState<SalaV | null | undefined>(undefined);
  const [espero, setEspero] = useState(true);
  const hecho = useRef(false);
  // Si la persona se regresa mientras se abre el lobby, ya no se le cambia de pantalla (auditoría 28 nov).
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  useEffect(() => { let v = true; void enlace.miSala(leerForma()).then(x => { if (v) setSala(x); }); return () => { v = false; }; }, [s.uid]);
  // Antes de concluir que no hay lobby se pregunta a la red y se sigue en cuanto contesta (sin espera fija, 30 dic 2026).
  // Si no puede contestar, queda el tope de siempre.
  const [abierto, setAbierto] = useState<string | null>(null);
  useEffect(() => {
    let v = true;
    const t = setTimeout(() => setEspero(false), 1500);
    void enlace.lobbyAbierto().then(x => { if (!v || x === undefined) return; setAbierto(x?.codigo ?? null); setEspero(false); });
    return () => { v = false; clearTimeout(t); };
  }, []);
  useEffect(() => {
    if (hecho.current || sala === undefined) return;
    const destino = sala?.codigo ?? info?.codigo ?? abierto ?? lobby;
    if (destino) { hecho.current = true; elegirArena(arena ? destino : null); ir("sala", destino); return; }
    if (espero) return;
    hecho.current = true;
    void (async () => {
      const puede = hayNube ? await soyAdmin() : true;
      if (!montado.current) return;
      if (!puede) { ir("jugar"); return; }
      const r = await enlace.abrir("mesa", leerForma() ?? "solo");
      if (!montado.current) return;
      if (typeof r === "string") { aviso(r); ir("inicio"); return; }
      elegirArena(arena ? r.codigo : null);
      ir("sala", r.codigo);
    })();
  }, [sala, info, lobby, espero, abierto]);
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
  const [directo] = useState(() => pedidoDe(codigo, "juego") ? "configurar" as const : pedidoDe(codigo, "mini") ? (pedidoDe(codigo, "mini") === "arena" ? "arena" as const : "party" as const) : null);
  useEffect(() => { if (directo) { if (directo === "arena") elegirArena(codigo); ir(directo, codigo); } }, [directo, codigo]);
  const ses = useSesion(), s = useSala(codigo, ses.uid), sala = s.sala?.anfitrionId === ses.uid ? s.sala : null, serie = useSerie(sala?.id ?? "");
  useLatido(sala && !esLocal(sala.id) ? sala.id : undefined, ses.uid);
  const m = useModalidad(), local = esLocal(sala?.id);
  const abrirReto = (id: string) => { olvidarReto(codigo); setReto(id); setFiestaVivo(true); };
  const [conVentaja, setConVentaja] = useState<Pedido | null>(null); // hándicap: falta decir a quién se le da
  const llenando = useRef(false);
  const abrir = (q: Pedido, ventajas?: Record<string, number>) => {
    if (!sala || llenando.current) return;
    // Falta gente y el CPU sirve: entra a la sala antes de armar el juego.
    const p = completar(q, s.miembros.length);
    if (p.gente) {
      const { gente: g, ...sin } = p; llenando.current = true;
      void enlace.miembros(sala).then(l => rellenarHasta(sala, g, (l ?? []).map(x => x.nombre))).then(() => s.refrescar()).finally(() => { llenando.current = false; abrirCon(sin); });
      return;
    }
    abrirCon(p, ventajas);
  };
  const abrirCon = (p: Pedido, ventajas?: Record<string, number>) => {
    if (!sala) return;
    elegirArena(null);
    const no = motivoSerie(p, s.miembros, ses.uid, local);
    if (no) { aviso(no); return; }
    if (p.modo === "handicap" && !ventajas) { setConVentaja(p); return; }
    armarSerie(sala, p, s.miembros.map(x => ({ id: x.id, nombre: x.nombre, puntos: ventajas?.[x.id] ?? 0 })));
    if (p.modo === "handicap") { setConVentaja(null); seguir(`${p.tipo}:${p.id}`); return; }
    if (p.modo === "torneo") { seguir(p.lista![0]!); return; }
    if (p.tipo === "reto") { abrirReto(p.id); return; }
    pedirJuego(codigo, p); ir(destinoPedido(p), codigo);
  };
  const seguir = (item: string) => {
    if (!sala) return;
    const p = leerItem(item);
    if (p?.tipo === "reto") abrirReto(p.id); else abrirDeSerie({ sala, local, item, miembros: s.miembros, yo: ses.uid, nombre: ses.nombre });
  };
  // Reto dentro de un marcador: en cuanto sale su podio se suma, una sola vez por cada vez que se juega.
  const [contado, setContado] = useState(false), armado = useRef(false), gente = useRef(s.miembros);
  gente.current = s.miembros;
  useEffect(() => {
    if (!fiestaVivo || !reto || !sala?.id) return;
    armado.current = false; setContado(false);
    const t = setInterval(() => {
      let f = null;
      try { f = recuperarFiesta(sessionStorage.getItem(claveFiesta(codigo))).f; } catch { /* sin almacenamiento */ }
      if (f?.fase !== "final") { armado.current = true; return; }
      const x = serieDe(sala.id);
      if (!armado.current || !x || siguienteJuego(x) !== `reto:${reto}` || f.retos.join() !== reto) return;
      armado.current = false;
      ponerSerie(sumar(x, `reto-${x.hechas.length + 1}`, lugaresDeReto(f, gente.current))); setContado(true);
    }, 500);
    return () => clearInterval(t);
  }, [fiestaVivo, reto, sala?.id, codigo]);
  if (directo) return null;
  if (fiestaVivo) return <Suspense fallback={<Marco clase="az mj a-centro" fondo={<FondoPartida escena="fiesta" />}><p role="status">Preparando los retos…</p></Marco>}>
    <FiestaEnVivo codigo={codigo} pedido={reto} alSalir={() => { setReto(null); setFiestaVivo(false); if (contado) ir("sala", codigo); }} />
    {contado && <button type="button" className="ej-flota" onClick={() => ir("sala", codigo)}>Ver el marcador</button>}</Suspense>;
  const sigue = serie && siguienteJuego(serie);
  if (!m.modo && !sigue) return <ElegirModalidad gente={s.miembros.length || null} volver="Lobby" alVolver={() => ir("sala", codigo)} alElegir={m.poner} alArena={() => { elegirArena(codigo); ir("arena", codigo); }} />;
  return <ElegirJuego gente={s.miembros.length || null} volver={sigue ? "Lobby" : "Modalidad"} alVolver={() => (sigue ? ir("sala", codigo) : m.poner(null))} sirve={m.sirve} razon={(t, n) => razonCon(t, m.modo ?? "normal", n)} alElegir={t => { const p = m.tocar(t); if (p) abrir(p); }} elegidos={m.eligiendo ? m.lista : undefined}
    pie={serie && sigue ? <div className="ej-pie"><p>{tituloSerie(serie)}. Sigue {nombreItem(sigue)}.</p><BotonMando b="t" onClick={() => seguir(sigue)}>Seguir</BotonMando><BotonMando b="c" onClick={() => ponerSerie(null)}>Dejarlo</BotonMando></div>
      : <Modalidades m={m} gente={s.miembros.length || null} sirve={t => !(local && t.p.tipo === "mini" && s.miembros.some(x => !x.bot && x.id !== ses.uid))} alAbrir={p => abrir(p)} />}
    encima={conVentaja && <Ventajas gente={s.miembros} juego={nombreItem(`${conVentaja.tipo}:${conVentaja.id}`)} alVolver={() => setConVentaja(null)} alEmpezar={v => abrir(conVentaja, v)} />} />;
}
