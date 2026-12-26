// Pantalla de carga de ALV PARTY (Elías, 27 nov 2026): mini tutorial del minijuego antes de empezar, igual que la de
// los juegos de mesa (Elías, 28 nov: «el tutorial debe ser igual que los de los demás juegos»).
// Proyectar se decide en el lobby: si la sala tiene Pantalla, el juego se abre ahí y cada celular queda como mando.
// El anfitrión avisa por la difusión de la sala («party-<sala>»); la Pantalla y los celulares del lobby lo oyen,
// enseñan el tutorial y abren su parte. Lo que llega se valida (leerAvisoParty); nunca decide nada del juego.
import { useEffect, useRef, useState } from "react";
import { useSesion } from "../../app/sesion";
import { AMBIENTES_PARTY, CLIMAS_PARTY, CATEGORIAS_PARTY, MODALIDADES_PARTY, PORTADA_COPA, miniDe, urlsParty, leerAvisoParty, type AvisoParty } from "../../content/party";
import { PUNTOS_COPA } from "../../content/copa";
import { PantallaCarga, type TarjetaCarga } from "../../juegos/general/ComoJugar";
import { explicaTexto } from "../../content/narradorVoz";
import { personajeDeFigura } from "../../personajes/integracion";
import { usePantallaMando } from "../../app/pantallaMando";
import { abriendoJuego } from "../../app/puerta";
import { BotonMando } from "../azotea/Mando";
import { abrirDifusion, type Difusion } from "../../servicios/difusion";
import { yaAbre } from "./arranque";
import "./party.css";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;

/** El anfitrión avisa a la sala que empieza un minijuego. */
export function avisarParty(salaId: string, aviso: AvisoParty) {
  const d = abrirDifusion(`party-${salaId}`);
  d.enviar("abrir", { ...aviso });
  setTimeout(() => d.cerrar(), 5000);
}

/** Oye los avisos de minijuego de la sala. */
export function useAvisoParty(salaId: string | undefined): [AvisoParty | null, () => void] {
  const [aviso, setAviso] = useState<AvisoParty | null>(null);
  useEffect(() => {
    if (!salaId) return;
    const d = abrirDifusion(`party-${salaId}`, (e, datos) => { if (e === "abrir") { const a = leerAvisoParty(datos); if (a) setAviso(a); } });
    return d.cerrar;
  }, [salaId]);
  return [aviso, () => setAviso(null)];
}

/** Tarjetas de la carga: de qué se trata, los 3 pasos (con los botones del mando) y el escenario. */
export function tarjetasParty(aviso: Pick<AvisoParty, "juego" | "ambiente" | "clima" | "modalidad" | "copa">): TarjetaCarga[] {
  const m = miniDe(aviso.juego)!;
  const cat = CATEGORIAS_PARTY.find(c => c.id === m.categoria);
  const amb = AMBIENTES_PARTY.find(a => a.id === aviso.ambiente);
  const mod = aviso.modalidad ? MODALIDADES_PARTY.find(x => x.id === aviso.modalidad) : undefined;
  const clima = CLIMAS_PARTY.find(c => c.id === aviso.clima);
  const botones = m.botones.map(b => ({ src: `${import.meta.env.BASE_URL}arte/ui/mando/x-${b === "stick2" ? "stick" : b}.webp`, nombre: b === "stick" ? "Palanca izquierda: moverse" : b === "stick2" ? "Palanca derecha: agarrar" : ({ equis: "✕", circulo: "○", cuadro: "□", triangulo: "△" } as Record<string, string>)[b] ?? b.toUpperCase() }));
  const escenario: TarjetaCarga[] = amb ? [{ grupo: "escenario", titulo: `${amb.nombre} · ${clima?.nombre ?? "Al azar"}`, texto: [amb.texto, clima?.texto].filter(Boolean).join(" · "), imagen: amb.arte }] : [];
  // En la Copa cada juego enseña cómo se juega justo antes de empezar; aquí solo va lo de la Copa.
  if (aviso.copa) return [
    { grupo: "juego", titulo: `Copa de ${aviso.copa.length}`, texto: aviso.copa.map(id => miniDe(id)!.nombre).join(", "), imagen: PORTADA_COPA, consejo: "Antes de cada juego sale cómo se juega." },
    { grupo: "juego", titulo: "Puntos", texto: `Del primero al cuarto: ${PUNTOS_COPA.join(", ")}. El último juego vale doble.`, imagen: miniDe(aviso.copa[1]!)!.portada },
    ...escenario,
  ];
  return [
    { grupo: "juego", titulo: m.nombre, texto: m.descripcion, imagen: m.portada, consejo: mod ? `${mod.nombre}: ${mod.texto}` : cat?.texto },
    ...m.tutorial.map((t, i): TarjetaCarga => ({ grupo: "juego", titulo: `Paso ${i + 1}`, texto: t, imagen: m.portada, ...(i === 0 || i === 1 ? { botones } : {}) })),
    ...escenario,
  ];
}

/**
 * La misma pantalla de carga de los juegos de mesa (PantallaCarga). En el celular, «¡Iniciar!» u «Omitir» abren el
 * mando (o la TV si este aparato muestra el juego); en la Pantalla se abre sola al pasar todas las tarjetas.
 */
export function CargaParty({ aviso, rol, nombre, figura, alCancelar, salaId, soloMuestra = false, soyAnfitrion = false }: { aviso: AvisoParty; soyAnfitrion?: boolean; /** Para avisarse entre el celular y la pantalla; la pantalla con celulares ya la sabe. */ salaId?: string; /** Es la pantalla de todos: muestra el juego y nadie juega en ella. */ soloMuestra?: boolean; rol: "tv" | "mando"; nombre?: string; figura?: unknown; alCancelar?: () => void }) {
  const m = miniDe(aviso.juego)!;
  // Sin Pantalla, el aparato del anfitrión muestra el juego y además es su mando (botones encima).
  const destino = urlsParty(aviso, aviso.sala, BASE(), nombre, personajeDeFigura(figura), rol === "tv" && !!alCancelar && !soloMuestra, soyAnfitrion)[rol];
  const ses = useSesion(), p = usePantallaMando(), canalId = salaId ?? p.sala?.id, difusion = useRef<Difusion | null>(null), fue = useRef(false);
  const [habia] = useState(p.celulares), [listos, setListos] = useState<string[]>([]);
  const abrir = () => {
    if (fue.current) return; fue.current = true;
    // El celular avisa antes de irse a su control; el respiro es para que el aviso alcance a salir.
    // La pantalla avisa «abre»: los celulares que se quedaron como mando se van a su control en ese momento.
    if (!difusion.current) { location.assign(destino); return; }
    if (rol === "mando") difusion.current.enviar("ya", { id: ses.uid }); else difusion.current.enviar("abre", { ...aviso }); setTimeout(() => location.assign(destino), 250);
  };
  const oir = useRef({ abrir, alCancelar }); oir.current = { abrir, alCancelar };
  useEffect(() => {
    if (!canalId) return;
    const d = abrirDifusion(`party-${canalId}`, (e, x) => { if (rol === "tv" && e === "ya" && typeof x.id === "string") { const id = x.id.slice(0, 60); setListos(l => (l.includes(id) || l.length > 20 ? l : [...l, id])); } else if (rol === "mando" && e === "abre") oir.current.abrir(); else if (rol === "mando" && e === "quita") oir.current.alCancelar?.(); });
    difusion.current = d; return () => { difusion.current = null; d.cerrar(); };
  }, [canalId, rol]);
  useEffect(() => (rol === "tv" ? abriendoJuego() : undefined), [rol]);
  useEffect(() => { if (rol === "tv" && yaAbre({ anfitrion: p.sala?.anfitrion, habia, listos, quedan: p.celulares })) abrir(); }, [rol, listos, p.celulares]); // eslint-disable-line react-hooks/exhaustive-deps
  // En una TV del lobby nadie toca: se abre sola. Si este aparato muestra el juego y nadie toca, también.
  const solo = rol === "tv";
  const cancelar = alCancelar && <BotonMando b="t" className="cg-omitir" onClick={() => { if (rol === "tv") difusion.current?.enviar("quita"); alCancelar(); }}>Cambiar</BotonMando>;
  return (
    <div className="D pt-carga">
      <PantallaCarga nombre={aviso.copa ? "Copa ALV" : m.nombre} color={m.color} tarjetas={tarjetasParty(aviso)} don={explicaTexto(aviso.copa ? "copa" : m.id)} arte={aviso.copa ? PORTADA_COPA : m.portada} modo={rol === "mando" || alCancelar || p.activa ? "celular" : "tv"}
        alCerrar={abrir} alVuelta={solo ? abrir : undefined} menu={cancelar}
        notaTv={`Entren con su celular a la sala ${aviso.sala}. El juego se abre al terminar.`} />
    </div>
  );
}

/** Para el lobby (celulares) y la Pantalla: si el anfitrión empieza un minijuego, enseña el tutorial y abre su parte. */
export function EscuchaParty({ salaId, rol, figura }: { salaId: string | undefined; rol: "tv" | "mando"; figura?: unknown }) {
  const ses = useSesion();
  const [aviso, quitar] = useAvisoParty(salaId);
  return aviso ? <CargaParty salaId={salaId} aviso={aviso} rol={rol} nombre={ses.nombre} figura={figura} alCancelar={quitar} /> : null;
}
