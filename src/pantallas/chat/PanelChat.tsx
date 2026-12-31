// Chat a pantalla completa (Elías, 27 dic 2026): perfiles en línea y fuera de línea, mensajes guardados, grupos, chat de la
// sala, mensajes rápidos, voz, amigos y bloqueos. Cada botón tiene su botón físico: arriba y abajo cambian de chat, de lado el mensaje rápido.
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { FotoFigura, figuraActiva, useCapsulas } from "../../app/figura3d";
import { abrirChat, bloquear, canalAbierto, dejarAmigo, dejarGrupo, enviarChat, hacerAmigo, hacerGrupo, nombreDe, otroDe, pantallaDeTodos, seEnsena, tituloDe, useHubVivo, verCanal, verPersona } from "../../app/hubVivo";
import { ofrecerAvisos } from "../../app/avisosChat";
import { leerForma } from "../../app/forma";
import { botonDeTecla, pulsar } from "../../app/mando";
import { ir, leerRuta } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { hablarEn, salirDeVoz, silenciar, useGenteEnVoz, useVoz } from "../../app/voz";
import { MAX_GRUPO, MAX_TEXTO, codigoInvitado, invitacion, type Canal, type PerfilChat, type Relacion } from "../../servicios/chat";
import { hayNube } from "../../servicios/cliente";
import { enlace, modoLocal } from "../../servicios/enlace";
import { BotonAtras, BotonMando, Gatillo } from "../azotea/Mando";
import { Retrato, aviso, confirmar } from "../comun";
import { SubPestanas } from "../SeccionMenu";
import { useHayMas } from "../useHayMas";
import { hace, nombreGrupo } from "./textos";
import "../azotea/mando.css";
import "../seccion.css";
import "./chat.css";

/** No es un texto: manda el código de mi sala. */
const INVITAR = "Invitar a mi sala";
const TODOS_RAPIDOS = ["¿Jugamos?", INVITAR, "¡Ya voy!", "Abran sala", "Revancha", "Al rato", "¡Buena partida!", "Entra a la voz"];
type Pestana = "chats" | "amigos" | "todos";
const hora = (t: number) => new Date(t).toLocaleString("es-MX", { ...(Date.now() - t > 72e6 ? { day: "numeric", month: "short" } : {}), hour: "numeric", minute: "2-digit" });
/** La sala que se ve detrás del chat. */
const salaAqui = () => { const r = leerRuta(location.hash); return ["sala", "configurar", "party", "arena", "modos"].includes(r.ruta) ? r.arg : undefined; };
const escribiendo = () => document.activeElement instanceof HTMLInputElement;

export function PanelChat() {
  const v = useHubVivo(), s = useSesion(), voz = useVoz(), mia = figuraActiva(useCapsulas(s.uid)), deTodos = pantallaDeTodos();
  const [pestana, setPestana] = useState<Pestana>("chats"), [elegido, setRapido] = useState(0), [escribe, setEscribe] = useState(false), [texto, setTexto] = useState(""), [ventana, setVentana] = useState<"grupo" | "persona" | null>(null), [manda, setManda] = useState(false);
  const caja = useRef<HTMLDivElement>(null), lista = useRef<HTMLDivElement>(null), fin = useRef<HTMLOListElement>(null), campo = useRef<HTMLInputElement>(null), baja = useRef({ alFinal: true, top: 0 });
  const canal = v.canales.find(c => c.id === v.viendo) ?? null, persona = v.persona ?? (canal && otroDe(canal, s.uid)), p = v.perfiles.find(x => x.id === persona) ?? null;
  const enLinea = useMemo(() => new Set(v.enLinea.map(x => x.id)), [v.enLinea]), figs = useMemo(() => new Map(v.perfiles.map(x => [x.id, x.figura])), [v.perfiles]);
  const mensajes = (v.viendo && v.mensajes[v.viendo]) || [], titulo = canal ? tituloDe(canal, v) : persona ? nombreDe(persona, v) : "Chat";
  const enVoz = useGenteEnVoz(canal && canal.tipo !== "general" ? canal.id : null), hablo = !!canal && voz.canal === canal.id;
  const rel = persona ? v.relaciones[persona] : undefined, cortado = rel === "bloqueado", mePiden = v.perfiles.filter(x => v.relaciones[x.id] === "te_pide").length;
  const RAPIDOS = canal?.tipo === "sala" ? TODOS_RAPIDOS.filter(t => t !== INVITAR) : TODOS_RAPIDOS, rapido = elegido % RAPIDOS.length; // en la sala ya están todos
  const conVoz = canal ? canal.tipo !== "general" : !!persona && !cortado;
  const pestanas = [{ id: "chats", texto: "Chats" }, { id: "amigos", texto: "Amigos", punto: mePiden > 0, largo: mePiden ? `Amigos, ${mePiden} por contestar` : "Amigos" }, { id: "todos", texto: "Todos", largo: "Todos los perfiles" }] as const;

  const tiraRapidos = useRef<HTMLDivElement>(null);
  useHayMas(tiraRapidos, `${v.viendo}|${v.persona}|${escribe}|${cortado}`);
  useEffect(() => { caja.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { baja.current.alFinal = true; fin.current?.scrollTo({ top: fin.current.scrollHeight }); }, [mensajes.length, v.viendo, v.persona]);
  // Al girar el celular o abrir el teclado cambia el alto: quien veía el último mensaje lo sigue viendo. Solo se
  // deja de seguir si la lista subió: al girar llega un aviso de movimiento con las medidas nuevas y parecía que la habían subido.
  useEffect(() => {
    const l = fin.current; if (!l) return;
    const ro = new ResizeObserver(() => { if (baja.current.alFinal) l.scrollTop = l.scrollHeight; }); ro.observe(l); return () => ro.disconnect();
  }, []);
  useEffect(() => { lista.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest" }); }, [v.viendo, v.persona, pestana]);
  useEffect(() => { if (escribe) campo.current?.focus({ preventScroll: true }); }, [escribe]);
  // En una ventana abierta el teclado de los menús solo cierra: aquí hace lo mismo que el control.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (escribiendo()) { if (e.key === "Escape") { e.preventDefault(); (document.activeElement as HTMLElement).blur(); setEscribe(false); } return; }
      const b = botonDeTecla(e.key);
      if (!b || e.ctrlKey || e.altKey || e.metaKey || !e.isTrusted || e.key === " " || document.querySelector("[role=alertdialog]")) return;
      e.preventDefault(); if (!e.repeat || /^Arrow/.test(e.key)) pulsar(b);
    };
    document.addEventListener("keydown", tecla); return () => document.removeEventListener("keydown", tecla);
  }, []);

  const cerrar = () => { setVentana(null); caja.current?.focus({ preventScroll: true }); };
  const enviar = async (t: string, e?: FormEvent) => {
    e?.preventDefault(); if (manda || cortado || !t.trim()) return;
    setManda(true); const r = await enviarChat(t); setManda(false);
    if (r) aviso(r); else { if (escribe) setTexto(""); if (persona || canal?.tipo === "grupo") void ofrecerAvisos(); }
    if (escribe) campo.current?.focus({ preventScroll: true });
  };
  const mandarRapido = async (k: number) => {
    if (RAPIDOS[k] !== INVITAR) return enviar(RAPIDOS[k]!);
    if (manda) return;
    // La de solo este aparato no sirve: nadie más puede entrar.
    const aqui = salaAqui(); setManda(true);
    const codigo = aqui && modoLocal.abierto()?.codigo !== aqui ? aqui : (await enlace.miSala(leerForma()))?.codigo; setManda(false);
    if (codigo) await enviar(invitacion(codigo)); else aviso("No tienes una sala en línea abierta.");
  };
  // La última invitación que me mandaron es la que se abre con R2. En la pantalla de todos no: movería la partida.
  const invita = deTodos || cortado ? undefined : [...mensajes].reverse().find(m => m.de !== s.uid && codigoInvitado(m.texto));
  const entrar = async (codigo: string) => {
    if (manda) return;
    const ya = salaAqui();
    if (ya && ya !== codigo && !await confirmar({ titulo: "¿Cambiar de sala?", texto: "Dejas la sala en la que estás ahora.", si: "Cambiar" })) return;
    if (ya !== codigo) { setManda(true); const r = await enlace.unirse(codigo); setManda(false); if (typeof r === "string") { aviso(r); return; } }
    void abrirChat(false); if (ya !== codigo) ir("sala", codigo);
  };
  const hablar = async () => {
    if (hablo) { salirDeVoz(); return; }
    const id = await canalAbierto(); if (!id) { aviso("No se pudo entrar a la voz."); return; }
    // Si no hay nadie, se le avisa a quien no está viendo este chat.
    if (await hablarEn(id, titulo, { id: s.uid, nombre: s.nombre }) && !enVoz.length) void enviarChat("Estoy en la voz, ¿entras?");
  };

  const partes: { titulo?: string; filas: Fila[] }[] = pestana === "chats" || deTodos ? [{ filas: v.canales.filter(c => seEnsena(c, deTodos)).map(c => deCanal(c)) }] : dePerfiles();
  function deCanal(c: Canal): Fila {
    const o = otroDe(c, s.uid);
    return { id: c.id, nombre: tituloDe(c, v), nota: c.texto ?? (c.tipo === "general" ? "Lo leen todos" : c.tipo === "sala" ? "Los de tu sala" : "Sin mensajes"), punto: o ? enLinea.has(o) : null, quien: o, n: c.sinLeer, si: c.id === v.viendo, abre: () => verCanal(c.id) };
  }
  function dePerfil(x: PerfilChat): Fila {
    const on = enLinea.has(x.id);
    return { id: x.id, nombre: x.nombre, nota: NOTA[v.relaciones[x.id]!] ?? (on ? "En línea" : hace(x.visto)), punto: on, quien: x.id, n: v.canales.find(c => otroDe(c, s.uid) === x.id)?.sinLeer ?? 0, si: x.id === persona, abre: () => verPersona(x.id) };
  }
  function dePerfiles() {
    const de = (f: (r: Relacion | undefined, x: PerfilChat) => boolean) => v.perfiles.filter(x => f(v.relaciones[x.id], x)).map(dePerfil), on = (x: PerfilChat) => enLinea.has(x.id);
    return (pestana === "amigos"
      ? [{ titulo: "Quieren ser tus amigos", filas: de(r => r === "te_pide") }, { titulo: "En línea", filas: de((r, x) => r === "amigo" && on(x)) }, { titulo: "Fuera de línea", filas: de((r, x) => r === "amigo" && !on(x)) }, { titulo: "Esperando respuesta", filas: de(r => r === "pedida") }]
      : [{ titulo: "En línea", filas: de((r, x) => r !== "bloqueado" && on(x)) }, { titulo: "Fuera de línea", filas: de((r, x) => r !== "bloqueado" && !on(x)) }, { titulo: "Bloqueados", filas: de(r => r === "bloqueado") }]).filter(q => q.filas.length);
  }
  const orden = partes.flatMap(q => q.filas), i = orden.findIndex(f => f.si), n = orden.length;
  const flecha = (k: number, total: number, de: number, menos: string, mas: string) => [k === (de - 1 + total) % total && menos, k === (de + 1) % total && mas].filter(Boolean).join(" ") || undefined;
  const fila = (f: Fila) => {
    const k = orden.indexOf(f);
    return <button key={f.id} type="button" className={"ch-fila" + (f.punto === false ? " fuera" : "")} aria-pressed={f.si} tabIndex={-1} data-ir={flecha(k, n, i < 0 ? n - 1 : i, "arr", "aba")} onClick={f.abre}>
      <Cara nombre={f.nombre} id={f.quien} figura={f.quien ? figs.get(f.quien) : undefined} punto={f.punto} />
      <span className="ch-dos"><b>{f.nombre}</b><small>{f.nota}</small></span>
      {f.n > 0 && <i className="ch-n" aria-label={`${f.n} sin leer`}>{f.n > 9 ? "9+" : f.n}</i>}
    </button>;
  };
  const estadoP = cortado ? "Bloqueado" : p ? enLinea.has(p.id) ? "En línea" : hace(p.visto) : canal?.tipo === "grupo" ? `${canal.miembros.length} personas` : canal?.tipo === "general" ? "Lo leen todos" : "Los de tu sala";

  return (
    <div ref={caja} className="ch" role="dialog" aria-modal="true" aria-label="Chat de ALV" tabIndex={-1}>
      <header className="ch-top">
        <BotonAtras onClick={() => void abrirChat(false)} />
        <h1>Chat</h1>
        {!deTodos && <SubPestanas hombros etiqueta="Qué ver" opciones={pestanas} valor={pestana} alElegir={setPestana} />}
      </header>
      <main className="ch-cuerpo">
        <nav ref={lista} className="ch-caja ch-lista" aria-label={pestana === "chats" ? "Chats" : pestana === "amigos" ? "Amigos" : "Perfiles"}>
          {partes.map((q, k) => <Fragment key={q.titulo ?? k}>{q.titulo && <h2>{q.titulo}</h2>}{q.filas.map(fila)}</Fragment>)}
          {!n && pestana !== "chats" && <p className="ch-nada">{pestana === "amigos" ? "Aún no tienes amigos. Elige a alguien en Todos y mándale solicitud desde Opciones." : "Aún no hay otros perfiles."}</p>}
          {deTodos && <p className="ch-nada">Esta pantalla la ven todos. Tus chats privados están en tu celular.</p>}
        </nav>
        <section className="ch-caja ch-charla" aria-label={titulo}>
          <div className="ch-quien"><b>{titulo}</b><small>{estadoP}</small></div>
          {conVoz && (enVoz.length > 0 || hablo) && <ul className="ch-voz" aria-label="En la voz">
            {voz.entrando && hablo && <li>Entrando a la voz…</li>}
            {enVoz.map(g => <li key={g.con} className={g.mudo ? "mudo" : ""}><Micro mudo={g.mudo} />{g.id === s.uid ? "Tú" : g.nombre}{hablo && voz.fallan.includes(g.con) && <em>sin conexión</em>}</li>)}
          </ul>}
          <ol ref={fin} className="ch-mensajes" aria-live="polite" onScroll={e => { const l = e.currentTarget, x = baja.current; if (l.scrollHeight - l.clientHeight - l.scrollTop < 24) x.alFinal = true; else if (l.scrollTop < x.top) x.alFinal = false; x.top = l.scrollTop; }}>
            {(s.rapida || p?.rapida) && persona && <li className="ch-aviso">{s.rapida ? "Quien sepa tu nombre puede entrar a tu perfil y leer esto." : `Quien sepa el nombre de ${titulo} puede entrar a su perfil y leer esto.`}</li>}
            {cortado ? <li className="ch-aviso">Bloqueaste a {titulo}. No pueden escribirse ni llamarse.</li> : v.falla ? <li className="ch-aviso">El chat no responde. Inténtalo en un momento.</li> : !mensajes.length && <li className="ch-aviso">Todavía no hay mensajes. Manda uno rápido.</li>}
            {mensajes.map((m, k) => <li key={m.id} className={m.de === s.uid ? "yo" : ""}>{m.de !== s.uid && !persona && mensajes[k - 1]?.de !== m.de && <small>{nombreDe(m.de, v)}</small>}<span>{m.texto}</span><time>{hora(m.t)}</time>{m === invita && <button type="button" className="mn-b ch-entrar" data-b="r2" tabIndex={-1} disabled={manda} onClick={() => void entrar(codigoInvitado(m.texto)!)}><Gatillo b="r2" /><b>Entrar a la sala</b></button>}</li>)}
            {p && !cortado && !enLinea.has(p.id) && <li className="ch-aviso">{p.nombre} no está. Lo verá cuando entre.</li>}
          </ol>
          {cortado ? null : escribe
            ? <form className="ch-escribir" onSubmit={e => void enviar(texto, e)}><input ref={campo} value={texto} onChange={e => setTexto(e.target.value)} maxLength={MAX_TEXTO} placeholder="Escribe un mensaje…" aria-label="Mensaje" autoComplete="off" enterKeyHint="send" /></form>
            : <div ref={tiraRapidos} className="ch-rapidos" role="group" aria-label="Mensajes rápidos">
              {RAPIDOS.map((_, k) => (rapido + k) % RAPIDOS.length).map(k => <button key={k} type="button" tabIndex={-1} aria-pressed={k === rapido} data-ir={flecha(k, RAPIDOS.length, rapido, "izq", "der")} onClick={e => { setRapido(k); if (e.isTrusted) void mandarRapido(k); }}>{RAPIDOS[k]}</button>)}
            </div>}
        </section>
        <aside className={"ch-caja ch-figura" + (p && !enLinea.has(p.id) ? " fuera" : "")}>
          {p ? <FotoFigura figura={p.figura ?? undefined} size={420} nombre={p.nombre} /> : canal?.tipo === "grupo" ? <ul className="ch-gente">{canal.miembros.map(m => <li key={m}><Cara nombre={nombreDe(m, v)} id={m} figura={m === s.uid ? mia : figs.get(m)} punto={enLinea.has(m)} /><span>{m === s.uid ? "Tú" : nombreDe(m, v)}</span></li>)}</ul>
            : <FotoFigura figura={mia ?? undefined} size={420} nombre={s.nombre} />}
          <b>{p ? titulo : canal?.tipo === "grupo" ? titulo : s.nombre}</b>{p && <small>{estadoP} · Nivel {p.nivel}</small>}
        </aside>
      </main>
      <footer className="ch-pie">
        {!deTodos && (!s.invitado || !hayNube) && (p
          ? <BotonMando b="start" className={rel === "te_pide" ? "ch-verde" : ""} onClick={() => setVentana("persona")}>{rel === "te_pide" ? "Contestar solicitud" : "Opciones"}</BotonMando>
          : <BotonMando b="start" onClick={() => setVentana("grupo")}>{canal?.tipo === "grupo" ? "Grupo" : "Nuevo grupo"}</BotonMando>)}
        {hablo && !voz.entrando && <BotonMando b="sel" className={voz.mudo ? "ch-rojo" : ""} aria-pressed={voz.mudo} onClick={silenciar}>{voz.mudo ? "Activar" : "Silenciar"}</BotonMando>}
        {conVoz && <BotonMando b="t" className={hablo ? "ch-rojo" : enVoz.length ? "ch-verde" : ""} onClick={() => void hablar()}>{hablo ? "Salir de la voz" : enVoz.length ? "Entrar a la voz" : persona ? "Llamar" : "Hablar"}</BotonMando>}
        {!cortado && <><BotonMando b="c" aria-pressed={escribe} onClick={() => setEscribe(x => !x)}>{escribe ? "Rápidos" : "Escribir"}</BotonMando>
        <BotonMando b="x" className="ya ch-ya" disabled={manda || escribe && !texto.trim()} onPointerDown={e => e.preventDefault()} onClick={() => void (escribe ? enviar(texto) : mandarRapido(rapido))}>Enviar</BotonMando></>}
      </footer>
      {ventana === "persona" && p && <DialogoPersona p={p} rel={rel} hablo={hablo} alGrupo={() => setVentana("grupo")} alCerrar={cerrar} />}
      {ventana === "grupo" && <DialogoGrupo canal={canal?.tipo === "grupo" ? canal : null} gente={v.perfiles.filter(x => v.relaciones[x.id] !== "bloqueado")} enLinea={enLinea} alCerrar={cerrar} alHecho={() => setPestana("chats")} />}
    </div>
  );
}
const NOTA: Partial<Record<Relacion, string>> = { te_pide: "Quiere ser tu amigo", pedida: "Solicitud enviada", bloqueado: "Bloqueado" };
interface Fila { id: string; nombre: string; nota: string; punto: boolean | null; quien: string | null; n: number; si: boolean; abre: () => void }

const Micro = ({ mudo }: { mudo: boolean }) => <svg viewBox="0 0 24 24" aria-label={mudo ? "Silenciado" : "Con micrófono"}><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />{mudo && <path d="M4 4l16 16" />}</svg>;
function Cara({ nombre, id, figura, punto }: { nombre: string; id: string | null; figura?: PerfilChat["figura"]; punto: boolean | null }) {
  return <span className="ch-cara">{id && figura ? <Retrato id={id} figura={figura} nombre={nombre} size={46} /> : <span className="ch-letra">{nombre.slice(0, 1).toUpperCase()}</span>}{punto !== null && <i className={punto ? "si" : ""} aria-hidden="true" />}</span>;
}

/** Amistad y bloqueo de la persona que se ve; cada opción con su botón. */
function DialogoPersona({ p, rel, hablo, alGrupo, alCerrar }: { p: PerfilChat; rel: Relacion | undefined; hablo: boolean; alGrupo: () => void; alCerrar: () => void }) {
  const [trabaja, setTrabaja] = useState(false), caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.focus(); }, []);
  const hacer = async (f: () => Promise<string | boolean | null>, bien: string) => {
    if (trabaja) return; setTrabaja(true); const r = await f(); setTrabaja(false);
    if (r === null || r === true) { aviso(bien); alCerrar(); } else aviso(r || "No se pudo. Inténtalo otra vez.");
  };
  const quitar = async () => { if (await confirmar({ titulo: `¿Quitar a ${p.nombre} de tus amigos?`, texto: "Podrán seguir escribiéndose.", si: "Quitar", peligro: true })) await hacer(() => dejarAmigo(p.id), `${p.nombre} ya no está en tus amigos.`); };
  const cortar = async () => {
    if (!await confirmar({ titulo: `¿Bloquear a ${p.nombre}?`, texto: "No podrán escribirse ni llamarse y dejarás de ver sus mensajes. Si coinciden en una sala o un grupo, todavía pueden oírse en la voz.", si: "Bloquear", peligro: true })) return;
    if (hablo) salirDeVoz();
    await hacer(() => bloquear(p.id, true), `Bloqueaste a ${p.nombre}.`);
  };
  return (
    <div ref={caja} className="ch-dialogo ch-persona" role="dialog" aria-modal="true" aria-label={`Opciones de ${p.nombre}`} tabIndex={-1}>
      <h2>{p.nombre}</h2>
      {rel && <p>{rel === "te_pide" ? `${p.nombre} quiere ser tu amigo.` : rel === "pedida" ? "Tu solicitud sigue sin respuesta." : rel === "amigo" ? "Son amigos." : "Está en tu lista de bloqueados."}</p>}
      {!rel && <BotonMando b="x" className="ya" disabled={trabaja} onClick={() => void hacer(() => hacerAmigo(p.id), "Solicitud enviada.")}>Agregar a mis amigos</BotonMando>}
      {rel === "te_pide" && <><BotonMando b="x" className="ya" disabled={trabaja} onClick={() => void hacer(() => hacerAmigo(p.id), `${p.nombre} y tú ya son amigos.`)}>Aceptar</BotonMando><BotonMando b="t" disabled={trabaja} onClick={() => void hacer(() => dejarAmigo(p.id), "Solicitud rechazada.")}>Rechazar</BotonMando></>}
      {rel === "pedida" && <BotonMando b="t" disabled={trabaja} onClick={() => void hacer(() => dejarAmigo(p.id), "Solicitud cancelada.")}>Cancelar solicitud</BotonMando>}
      {rel === "amigo" && <BotonMando b="t" disabled={trabaja} onClick={() => void quitar()}>Quitar de mis amigos</BotonMando>}
      {rel !== "bloqueado" && <BotonMando b="start" onClick={alGrupo}>Nuevo grupo</BotonMando>}
      {rel === "bloqueado" ? <BotonMando b="x" className="ya" disabled={trabaja} onClick={() => void hacer(() => bloquear(p.id, false), `Desbloqueaste a ${p.nombre}.`)}>Desbloquear</BotonMando>
        : <BotonMando b="c" className="ch-rojo" disabled={trabaja} onClick={() => void cortar()}>Bloquear</BotonMando>}
      <BotonMando b="o" onClick={alCerrar}>Cerrar</BotonMando>
    </div>
  );
}

/** Grupo nuevo, o agregar gente y salirse del que se ve. */
function DialogoGrupo({ canal, gente, enLinea, alCerrar, alHecho }: { canal: Canal | null; gente: PerfilChat[]; enLinea: Set<string>; alCerrar: () => void; alHecho: () => void }) {
  const [van, setVan] = useState<string[]>([]), [nombre, setNombre] = useState(""), [trabaja, setTrabaja] = useState(false), caja = useRef<HTMLDivElement>(null);
  const libres = gente.filter(p => !canal?.miembros.includes(p.id)), cupo = MAX_GRUPO - (canal?.miembros.length ?? 1), yo = useSesion().nombre, sugerido = van.length ? nombreGrupo([yo, ...van.map(id => gente.find(p => p.id === id)?.nombre ?? "")]) : "";
  useEffect(() => { (caja.current?.querySelector<HTMLElement>(".ch-fila") ?? caja.current)?.focus(); }, []);
  const listo = async () => {
    if (trabaja) return; if (!van.length) { aviso("Elige a alguien."); return; }
    setTrabaja(true); const si = await hacerGrupo(nombre.trim().length > 1 ? nombre.trim() : sugerido, van, canal?.id); setTrabaja(false);
    if (si) { alHecho(); alCerrar(); } else aviso("No se pudo. Inténtalo otra vez.");
  };
  const salir = async () => { if (!canal || !await confirmar({ titulo: `¿Salir de ${canal.nombre}?`, texto: "Ya no verás sus mensajes.", si: "Salir", peligro: true })) return; if (await dejarGrupo(canal.id)) alCerrar(); else aviso("No se pudo."); };
  return (
    <div ref={caja} className="ch-dialogo" role="dialog" aria-modal="true" aria-label={canal ? `Grupo ${canal.nombre}` : "Nuevo grupo"} tabIndex={-1}>
      <h2>{canal ? "Agregar al grupo" : "Nuevo grupo"}</h2>
      {!canal && <input value={nombre} onChange={e => setNombre(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} maxLength={30} tabIndex={-1} placeholder={sugerido || "Nombre del grupo"} aria-label="Nombre del grupo" autoComplete="off" />}
      <div className="ch-elegir">
        {libres.map(p => { const si = van.includes(p.id); return <button key={p.id} type="button" className="ch-fila" aria-pressed={si} disabled={!si && van.length >= cupo} onClick={() => setVan(x => si ? x.filter(y => y !== p.id) : [...x, p.id])}><Cara nombre={p.nombre} id={p.id} figura={p.figura} punto={enLinea.has(p.id)} /><span className="ch-dos"><b>{p.nombre}</b></span></button>; })}
        {!libres.length && <p className="ch-nada">No hay a quién agregar.</p>}
      </div>
      <div className="ch-pie">
        <BotonMando b="o" onClick={alCerrar}>Cancelar</BotonMando>
        {canal && <BotonMando b="t" className="ch-rojo" onClick={() => void salir()}>Salir del grupo</BotonMando>}
        <BotonMando b="start" className="ya ch-ya" disabled={trabaja || !van.length} onClick={() => void listo()}>{canal ? "Agregar" : "Crear"}{van.length > 0 && ` (${van.length})`}</BotonMando>
      </div>
    </div>
  );
}
