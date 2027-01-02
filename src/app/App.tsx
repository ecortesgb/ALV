// ALV 2.0: una sola app. La entrada decide por la sesión; después manda la ruta.
// El papel del aparato lo da la ruta: #/tv/código es la Pantalla, #/sala/código un celular.
import { useHubVivo } from "./hubVivo";
import { sincronizarAvisos } from "./avisosChat";
import { VozAbierta } from "../pantallas/chat/BotonesChat";
import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { figuraActiva, useCapsulas } from "./figura3d";
import { cuentaActiva } from "../servicios/cliente";
import { esNickPerfil, recordarPerfil } from "../servicios/perfiles";
import { catalogoParaEscena, reintentarSiFallo } from "../personajes/integracion";
import { Acceso, Carga, CompletarRegistro, Inicio, SoloMayores } from "../pantallas/Acceso";
import { Recompensas } from "../pantallas/Recompensas";
import { AvisoLogro } from "../pantallas/AvisoLogro";
import { HubAzotea } from "../pantallas/azotea/HubAzotea";
import { Editor, Personalizar, SincroCapsulas, useDebeCrearFigura } from "../pantallas/Personalizar";
import { Avisos } from "../pantallas/comun";
import { refrescarSesion, useSesion } from "./sesion";
import { instalarMando } from "./mando";
import { instalarClics } from "./sonido";
import { soloAnfitrion, usePuedeEmpezar } from "./anfitrion";
import { modoLocal } from "../servicios/enlace";
import { href, type Ruta, useRuta } from "./rutas";
import { SinMando } from "../pantallas/mando/SinMando";
import { sirveDePantalla } from "./pantallaMando";
import { puertaCerrada, seExige, usePase } from "./puerta";
import { ReceptorMando } from "../pantallas/mando/ReceptorMando";
import { esTele } from "./tele";
import { GuiaDon } from "../pantallas/GuiaDon";
import type { TemaGuia } from "../content/guiaDon";
import { ActivarVoz } from "./ActivarVoz";
import { PortadasPrivadas } from "./PortadasPrivadas";
import { suscribirPortadas, versionPortadas } from "./portadas";
import { cerrarCambio, useCambio } from "./cambioPerfil";
import { usePedidoN } from "./pedidoJuego";
import { limpiarForma, pedirPantalla, ponerForma, preguntaForma, useForma } from "./forma";
import { useSalaRecordada } from "../pantallas/mando/vista";
import { VolverAlJuego } from "../pantallas/mando/VolverAlJuego";
import { MandoEspera, RegresoAlMando, VolverAlMando } from "../pantallas/mando/MandoCelular";
import { TemaMusical } from "./TemaMusical";
import { asomar } from "../foro/asomada";
import { ForoMenu } from "../foro/ForoMenu";
import { PESTANAS } from "../pantallas/azotea/Mando";
import { foroDeRuta } from "../foro/vista";
import { precargarHub } from "./precarga";
import { adelantar } from "./adelanto";

/** Página interna del Design System (sin enlace en la app): se carga aparte. */
const PaginaDS = lazy(() => import("../pantallas/ds"));
const ElegirRapido = lazy(() => import("../pantallas/ElegirRapido").then(m => ({ default: m.ElegirRapido })));
// Velocidad (28 nov): cada pantalla baja su código al abrirla. El arranque solo trae entrada, HUB y personalizador.
const Ajustes = lazy(() => import("../pantallas/Ajustes").then(m => ({ default: m.Ajustes })));
const Admin = lazy(() => import("../pantallas/Ajustes").then(m => ({ default: m.Admin })));
const PaginaConfigurar = lazy(() => import("../pantallas/ConfigurarPartida").then(m => ({ default: m.PaginaConfigurar })));
const PaginaParty = lazy(() => import("../pantallas/party/ConfigurarParty").then(m => ({ default: m.PaginaParty })));
const EsperaLobby = lazy(() => import("../pantallas/lobby/EsperaLobby").then(m => ({ default: m.EsperaLobby })));
const PaginaSolo = lazy(() => import("../pantallas/party/Solo").then(m => ({ default: m.PaginaSolo })));
const ModosJuego = lazy(() => import("../pantallas/modos/ModosJuego").then(m => ({ default: m.ModosJuego })));
const FormasJuego = lazy(() => import("../pantallas/formas/FormasJuego").then(m => ({ default: m.FormasJuego })));
const JuegoRapido = lazy(() => import("../pantallas/formas/JuegoRapido").then(m => ({ default: m.JuegoRapido })));
const Sala = lazy(() => import("../pantallas/mando/SalaOPantalla").then(m => ({ default: m.SalaOPantalla })));
const Tele = lazy(() => import("../pantallas/mando/Tele").then(m => ({ default: m.Tele })));
const ControlTele = lazy(() => import("../pantallas/mando/Tele").then(m => ({ default: m.ControlTele })));
const Logros = lazy(() => import("../pantallas/logros/Logros").then(m => ({ default: m.Logros })));
const Ranking = lazy(() => import("../pantallas/ranking/Ranking").then(m => ({ default: m.Ranking })));
const Perfil = lazy(() => import("../pantallas/perfil/Perfil").then(m => ({ default: m.Perfil })));
const PanelChat = lazy(() => import("../pantallas/chat/PanelChat").then(m => ({ default: m.PanelChat })));
const Tienda = lazy(() => import("../pantallas/tienda3d/Tienda3D").then(m => ({ default: m.Tienda3D })));
const Album = lazy(() => import("../pantallas/Album").then(m => ({ default: m.Album })));
const Mesa = lazy(() => import("../pantallas/mesa/Mesa").then(m => ({ default: m.Mesa })));
const PantallaTv = lazy(() => import("../roles/pantalla/Pantalla").then(m => ({ default: m.PantallaTv })));

/** Código de las pantallas de menú que se adelanta en ratos libres con el HUB a la vista (30 dic 2026). */
const ADELANTO = [
  () => import("../pantallas/tienda3d/Tienda3D"), () => import("../pantallas/ranking/Ranking"), () => import("../pantallas/logros/Logros"),
  () => import("../pantallas/mesa/Mesa"), () => import("../pantallas/Album"), () => import("../pantallas/perfil/Perfil"), () => import("../pantallas/Ajustes"),
  () => import("../pantallas/modos/ModosJuego"), () => import("../pantallas/formas/FormasJuego"), () => import("../pantallas/chat/PanelChat"),
  () => import("../personajes/MiPersonaje"),
];

/** Pantallas del menú detrás de las cuales el HUB se queda montado (escondido y en pausa): al volver no se arma de nuevo
 *  la escena 3D (velocidad, 28 nov). Salas, Pantalla y partidas no: ahí se libera para dejar memoria al juego. */
const MENU_CON_HUB = new Set(["personalizar", "editor", "ranking", "logros", "tienda", "coleccion", "perfil", "ajustes", "modos", "jugar", "formas"]);

// Secciones que Don ALVur explica la primera vez. El lobby y el mando la ponen ellos.
const DE_GUIA: Partial<Record<Ruta, TemaGuia>> = { inicio: "inicio", modos: "modos", configurar: "configurar", party: "party", personalizar: "personalizar", tienda: "tienda", coleccion: "coleccion", ranking: "ranking", logros: "logros", perfil: "perfil", ajustes: "ajustes", solo: "solo" };
export function App() {
  const { ruta, arg } = useRuta();
  useSyncExternalStore(suscribirPortadas, versionPortadas); // al llegar las portadas privadas, todo se vuelve a pintar
  const { fase, invitado, uid, nombre } = useSesion();
  // Perfil rápido (074): el aparato recuerda su nombre y su personaje al día para el «¿Quién va a jugar?».
  const caps = useCapsulas(uid || "nadie");
  const miFigura = figuraActiva(caps);
  useEffect(() => {
    const nick = cuentaActiva();
    if (fase === "dentro" && esNickPerfil(nick) && nombre) recordarPerfil({ slug: nick!.slice(7), nombre, figura: miFigura });
  }, [fase, nombre, miFigura]);
  // Cuenta recién creada (perfil rápido, «Entrar sin cuenta», registro): el catálogo pudo pedirse antes de que fuera mayor de
  // edad y la nube lo negó. Al quedar dentro se espera esa carga y, si falló, se pide otra vez (error de Elías, 23 dic).
  useEffect(() => {
    if (fase !== "dentro" || !uid) return;
    void catalogoParaEscena().then(c => { if (!c) reintentarSiFallo(); });
  }, [fase, uid]);
  // Con sesión, la figura del HUB empieza a bajar desde la pantalla de inicio (no en la TV: ahí no hay HUB).
  useEffect(() => { if (fase === "dentro" && ruta !== "tv") precargarHub(uid); }, [fase, uid, ruta]);
  useEffect(() => { void refrescarSesion(); }, []);
  // Dentro de una sección, el menú ya queda asomado a ella: ○ y el atrás del navegador regresan ahí.
  useEffect(() => { const p = PESTANAS.find(x => x.ruta === ruta); if (p && p.id !== "jugar") asomar(p.id); }, [ruta]);
  useEffect(instalarClics, []);
  useEffect(instalarMando, []);
  // Pantalla de inicio en cada carga o recarga, salvo al entrar por el QR de una sala o de la Pantalla.
  // La pantalla grande no tiene portada: abre en el QR para conectar un celular y de ahí pasa al lobby (Elías, 25 dic).
  const [grande] = useState(() => sirveDePantalla() && seExige()), pase = usePase(), pedidoN = usePedidoN(), forma = useForma();
  // Quien no es el administrador solo entra a la sala de él: ni elige modo ni necesita celular en la computadora.
  const puede = usePuedeEmpezar(), sinPermiso = fase === "dentro" && !puede && !esTele();
  const vedada = fase === "dentro" && !puede && soloAnfitrion(ruta, !!arg && modoLocal.abierto()?.codigo === arg);
  const pregunta = !sinPermiso && preguntaForma({ ruta, forma, grande, pase, tele: esTele() });
  const cerrada = ruta === "tele" || !sinPermiso && puertaCerrada({ pantalla: grande, exige: grande, pase, ruta, forma });
  const [inicio, setInicio] = useState(() => !grande && ruta !== "sala" && ruta !== "tv" && ruta !== "configurar" && ruta !== "party" && ruta !== "arena" && ruta !== "solo" && ruta !== "tele" && ruta !== "control" && ruta !== "modo" && !esTele());
  // Enlace directo a una forma de jugar. «Mando» en un celular se queda aquí: busca la pantalla o dice cómo ponerla.
  const directa = ruta === "modo" ? limpiarForma(arg) : null, aqui = directa === "mando" && !grande;
  useEffect(() => {
    if (!directa) return;
    setInicio(false);
    if (aqui) { ponerForma("mando"); return; }
    if (directa === "mando") pedirPantalla();
    ponerForma(directa); location.replace(href(directa === "rapido" ? "rapido" : "inicio"));
  }, [directa, aqui]);
  const terminarInicio = useCallback(() => { ponerForma(null); setInicio(false); }, []); // cada inicio vuelve a preguntar la modalidad (Elías, 26 dic)
  // Cuenta sin figura: primero su personaje. Se deja pasar a una sala o Pantalla por QR (la jornada) y a Ajustes (salir).
  const sinFigura = useDebeCrearFigura() && !["personalizar", "editor", "elegir", "sala", "tv", "configurar", "party", "arena", "ajustes", "control", "rapido", "modo"].includes(ruta);

  const deMando = useSalaRecordada(), cambio = useCambio(), chat = useHubVivo().abierto;
  useEffect(() => { if (fase !== "cargando") void sincronizarAvisos(fase === "fuera" ? null : uid); }, [fase, uid]);

  if (ruta === "ds") return <Suspense fallback={null}><PaginaDS /></Suspense>;
  // Sin sesión se entra o se crea cuenta aquí mismo: la dirección (por ejemplo la del QR) no cambia y al entrar se sigue a la sala.
  // Primero la forma de jugar (Elías, 25 dic): cada una va por su camino. La computadora la pregunta antes de pedir la cuenta.
  const pantalla = pregunta && grande ? <FormasJuego />
    : directa && !aqui ? <Carga />
    : cerrada ? <Tele /> // pide el QR antes de cualquier cosa
    : inicio ? <Inicio fase={fase} alTerminar={terminarInicio} />
    : fase === "cargando" ? (ruta === "sala" && arg && deMando?.codigo === arg && !grande ? <MandoEspera codigo={arg} /> : <Carga />)
    : fase === "fuera" ? <Acceso />
    : fase === "registro" ? <CompletarRegistro />
    : fase === "menor" ? <SoloMayores />
    : sinFigura ? <Personalizar />
    : vedada ? <EsperaLobby />
    : pregunta || ruta === "formas" ? <FormasJuego />
    : directa ? <FormasJuego directo />
    : ruta === "rapido" ? <JuegoRapido />
    : ruta === "modos" ? <ModosJuego key={(arg ?? "") + pedidoN} codigo={arg} />
    : ruta === "jugar" ? <EsperaLobby />
    : ruta === "sala" && arg ? <Sala key={arg + uid} codigo={arg} />
    : ruta === "tv" && arg ? <PantallaTv key={arg} codigo={arg} />
    : ruta === "configurar" && arg ? <PaginaConfigurar key={arg + pedidoN} codigo={arg} />
    : ruta === "arena" ? (arg ? <PaginaParty key={"arena" + arg + pedidoN} codigo={arg} arena /> : <ModosJuego key="arena" arena />)
    : ruta === "party" && arg ? <PaginaParty key={arg + pedidoN} codigo={arg} />
    : ruta === "control" && arg ? <ControlTele key={arg} clave={arg} />
    : ruta === "solo" ? <PaginaSolo />
    : ruta === "elegir" ? <ElegirRapido />
    : ruta === "personalizar" ? <Personalizar />
    : ruta === "editor" ? <Editor />
    : ruta === "ranking" ? <Ranking />
    : ruta === "logros" ? <Logros />
    : ruta === "tienda" ? <Tienda />
    : ruta === "coleccion" ? arg ? <Album arg={arg} /> : <Mesa />
    : ruta === "perfil" ? <Perfil />
    : ruta === "ajustes" ? <Ajustes />
    : ruta === "admin" ? <Admin />
    // HUB «La Azotea».
    : null;
  const enHub = pantalla === null;
  useEffect(() => { if (enHub && fase === "dentro") adelantar(ADELANTO); }, [enHub, fase]);
  // El HUB se monta la primera vez que se ve y se queda (escondido) mientras se navega por el menú.
  const [hubVivo, setHubVivo] = useState(false);
  const conservarHub = enHub || (hubVivo && !cerrada && fase === "dentro" && !inicio && !sinFigura && MENU_CON_HUB.has(ruta));
  useEffect(() => { if (enHub) setHubVivo(true); else if (!conservarHub) setHubVivo(false); }, [enHub, conservarHub]);
  // Mismo árbol visible o escondido (si cambiara de forma, React lo volvería a montar).
  const hub = conservarHub ? (
    <div style={enHub ? { display: "contents" } : { position: "fixed", inset: 0, visibility: "hidden", pointerEvents: "none", zIndex: -1, overflow: "hidden" }} aria-hidden={enHub ? undefined : true}>
      <HubAzotea oculto={!enHub} />
    </div>
  ) : null;
  // La pared de piezas es una sola para todo el menú y va detrás de las pantallas.
  const pared = fase === "dentro" && !inicio && !cerrada && (sinFigura || foroDeRuta(ruta) || conservarHub) ? <ForoMenu ruta={sinFigura ? "personalizar" : ruta === "coleccion" && !arg ? "jugar" : ruta} /> : null;
  return <>{pared}{hub}<Suspense fallback={null}>{pantalla}</Suspense>{cambio && fase === "dentro" && <div className="cambio-perfil"><Acceso cambio={cambio} alVolver={cerrarCambio} /></div>}{fase === "dentro" && <SincroCapsulas />}{fase === "dentro" && ruta !== "tv" && !cerrada && <TemaMusical />}{fase === "dentro" && uid && <ReceptorMando uid={uid} />}{fase === "dentro" && !cerrada && <SinMando />}{fase === "dentro" && uid && !inicio && !sinFigura && !cerrada && DE_GUIA[ruta] && <div className="D az"><GuiaDon tema={DE_GUIA[ruta]!} /></div>}{fase === "dentro" && uid && !inicio && <RegresoAlMando uid={uid} />}{fase === "dentro" && uid && !cerrada && <VolverAlJuego />}{fase === "dentro" && ruta !== "tv" && !cerrada && <VozAbierta />}{chat && fase === "dentro" && ruta !== "tv" && !cerrada && <Suspense fallback={null}><div className="D"><PanelChat /></div></Suspense>}{ruta === "sala" && <VolverAlMando />}{fase === "dentro" && <Recompensas />}{fase === "dentro" && ruta !== "tv" && <AvisoLogro />}{!inicio && fase === "dentro" && invitado && ruta !== "tv" && ruta !== "editor" && <span className="a-prueba" aria-label="Estás en una entrada de prueba">Prueba</span>}<PortadasPrivadas /><ActivarVoz /><Avisos /></>;
}
