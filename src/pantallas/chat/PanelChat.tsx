// Chat a pantalla completa (Elías, 27 dic 2026): perfiles en línea y fuera de línea, mensajes guardados, grupos, chat de la
// sala, mensajes rápidos y voz. Cada botón tiene su botón físico: arriba y abajo cambian de chat, de lado el mensaje rápido.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { FotoFigura, figuraActiva, useCapsulas } from "../../app/figura3d";
import { abrirChat, canalAbierto, dejarGrupo, enviarChat, hacerGrupo, nombreDe, otroDe, pantallaDeTodos, seEnsena, tituloDe, useHubVivo, verCanal, verPersona } from "../../app/hubVivo";
import { botonDeTecla, pulsar } from "../../app/mando";
import { useSesion } from "../../app/sesion";
import { hablarEn, salirDeVoz, silenciar, useGenteEnVoz, useVoz } from "../../app/voz";
import { MAX_GRUPO, MAX_TEXTO, type Canal, type PerfilChat } from "../../servicios/chat";
import { hayNube } from "../../servicios/cliente";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { Retrato, aviso, confirmar } from "../comun";
import { SubPestanas } from "../SeccionMenu";
import { hace, nombreGrupo } from "./textos";
import "../azotea/mando.css";
import "../seccion.css";
import "./chat.css";

const RAPIDOS = ["¿Jugamos?", "¡Ya voy!", "Abran sala", "Revancha", "Al rato", "¡Buena partida!", "Entra a la voz"];
type Pestana = "chats" | "todos";
const PESTANAS = [{ id: "chats", texto: "Chats" }, { id: "todos", texto: "Todos", largo: "Todos los perfiles" }] as const;
const hora = (t: number) => new Date(t).toLocaleString("es-MX", { ...(Date.now() - t > 72e6 ? { day: "numeric", month: "short" } : {}), hour: "numeric", minute: "2-digit" });
const escribiendo = () => document.activeElement instanceof HTMLInputElement;

export function PanelChat() {
  const v = useHubVivo(), s = useSesion(), voz = useVoz(), mia = figuraActiva(useCapsulas(s.uid)), deTodos = pantallaDeTodos();
  const [pestana, setPestana] = useState<Pestana>("chats"), [rapido, setRapido] = useState(0), [escribe, setEscribe] = useState(false), [texto, setTexto] = useState(""), [grupo, setGrupo] = useState(false), [manda, setManda] = useState(false);
  const caja = useRef<HTMLDivElement>(null), lista = useRef<HTMLDivElement>(null), fin = useRef<HTMLOListElement>(null), campo = useRef<HTMLInputElement>(null);
  const canal = v.canales.find(c => c.id === v.viendo) ?? null, persona = v.persona ?? (canal && otroDe(canal, s.uid)), p = v.perfiles.find(x => x.id === persona) ?? null;
  const enLinea = useMemo(() => new Set(v.enLinea.map(x => x.id)), [v.enLinea]), figs = useMemo(() => new Map(v.perfiles.map(x => [x.id, x.figura])), [v.perfiles]);
  const mensajes = (v.viendo && v.mensajes[v.viendo]) || [], titulo = canal ? tituloDe(canal, v) : persona ? nombreDe(persona, v) : "Chat";
  const enVoz = useGenteEnVoz(canal && canal.tipo !== "general" ? canal.id : null), hablo = !!canal && voz.canal === canal.id;
  const conVoz = canal ? canal.tipo !== "general" : !!persona;

  useEffect(() => { caja.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { fin.current?.scrollTo({ top: fin.current.scrollHeight }); }, [mensajes.length, v.viendo, v.persona]);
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

  const enviar = async (t: string, e?: FormEvent) => {
    e?.preventDefault(); if (manda || !t.trim()) return;
    setManda(true); const r = await enviarChat(t); setManda(false);
    if (r) aviso(r); else if (escribe) setTexto("");
    if (escribe) campo.current?.focus({ preventScroll: true });
  };
  const hablar = async () => {
    if (hablo) { salirDeVoz(); return; }
    const id = await canalAbierto(); if (!id) { aviso("No se pudo entrar a la voz."); return; }
    // Si no hay nadie, se le avisa a quien no está viendo este chat.
    if (await hablarEn(id, titulo, { id: s.uid, nombre: s.nombre }) && !enVoz.length) void enviarChat("Estoy en la voz, ¿entras?");
  };

  const filas: Fila[] = pestana === "chats" || deTodos ? v.canales.filter(c => seEnsena(c, deTodos)).map(c => deCanal(c)) : v.perfiles.map(dePerfil);
  function deCanal(c: Canal): Fila {
    const o = otroDe(c, s.uid);
    return { id: c.id, nombre: tituloDe(c, v), nota: c.texto ?? (c.tipo === "general" ? "Lo leen todos" : c.tipo === "sala" ? "Los de tu sala" : "Sin mensajes"), punto: o ? enLinea.has(o) : null, quien: o, n: c.sinLeer, si: c.id === v.viendo, abre: () => verCanal(c.id) };
  }
  function dePerfil(x: PerfilChat): Fila {
    const on = enLinea.has(x.id);
    return { id: x.id, nombre: x.nombre, nota: on ? "En línea" : hace(x.visto), punto: on, quien: x.id, n: v.canales.find(c => otroDe(c, s.uid) === x.id)?.sinLeer ?? 0, si: x.id === persona, abre: () => verPersona(x.id) };
  }
  const orden = pestana === "todos" && !deTodos ? [...filas.filter(f => f.punto), ...filas.filter(f => !f.punto)] : filas, i = orden.findIndex(f => f.si), n = orden.length;
  const flecha = (k: number, total: number, de: number, menos: string, mas: string) => [k === (de - 1 + total) % total && menos, k === (de + 1) % total && mas].filter(Boolean).join(" ") || undefined;
  const fila = (f: Fila) => {
    const k = orden.indexOf(f);
    return <button key={f.id} type="button" className={"ch-fila" + (f.punto === false ? " fuera" : "")} aria-pressed={f.si} tabIndex={-1} data-ir={flecha(k, n, i < 0 ? n - 1 : i, "arr", "aba")} onClick={f.abre}>
      <Cara nombre={f.nombre} id={f.quien} figura={f.quien ? figs.get(f.quien) : undefined} punto={f.punto} />
      <span className="ch-dos"><b>{f.nombre}</b><small>{f.nota}</small></span>
      {f.n > 0 && <i className="ch-n" aria-label={`${f.n} sin leer`}>{f.n > 9 ? "9+" : f.n}</i>}
    </button>;
  };
  const estadoP = p ? enLinea.has(p.id) ? "En línea" : hace(p.visto) : canal?.tipo === "grupo" ? `${canal.miembros.length} personas` : canal?.tipo === "general" ? "Lo leen todos" : "Los de tu sala";

  return (
    <div ref={caja} className="ch" role="dialog" aria-modal="true" aria-label="Chat de ALV" tabIndex={-1}>
      <header className="ch-top">
        <BotonAtras onClick={() => void abrirChat(false)} />
        <h1>Chat</h1>
        {!deTodos && <SubPestanas hombros etiqueta="Qué ver" opciones={PESTANAS} valor={pestana} alElegir={setPestana} />}
      </header>
      <main className="ch-cuerpo">
        <nav ref={lista} className="ch-caja ch-lista" aria-label={pestana === "chats" ? "Chats" : "Perfiles"}>
          {pestana === "todos" && !deTodos
            ? <>{orden.some(f => f.punto) && <h2>En línea</h2>}{orden.filter(f => f.punto).map(fila)}{orden.some(f => !f.punto) && <h2>Fuera de línea</h2>}{orden.filter(f => !f.punto).map(fila)}{!n && <p className="ch-nada">Aún no hay otros perfiles.</p>}</>
            : orden.map(fila)}
          {deTodos && <p className="ch-nada">Esta pantalla la ven todos. Tus chats privados están en tu celular.</p>}
        </nav>
        <section className="ch-caja ch-charla" aria-label={titulo}>
          <div className="ch-quien"><b>{titulo}</b><small>{estadoP}</small></div>
          {conVoz && (enVoz.length > 0 || hablo) && <ul className="ch-voz" aria-label="En la voz">
            {voz.entrando && hablo && <li>Entrando a la voz…</li>}
            {enVoz.map(g => <li key={g.con} className={g.mudo ? "mudo" : ""}><Micro mudo={g.mudo} />{g.id === s.uid ? "Tú" : g.nombre}{hablo && voz.fallan.includes(g.con) && <em>sin conexión</em>}</li>)}
          </ul>}
          <ol ref={fin} className="ch-mensajes" aria-live="polite">
            {(s.rapida || p?.rapida) && persona && <li className="ch-aviso">{s.rapida ? "Quien sepa tu nombre puede entrar a tu perfil y leer esto." : `Quien sepa el nombre de ${titulo} puede entrar a su perfil y leer esto.`}</li>}
            {v.falla ? <li className="ch-aviso">El chat no responde. Inténtalo en un momento.</li> : !mensajes.length && <li className="ch-aviso">Todavía no hay mensajes. Manda uno rápido.</li>}
            {mensajes.map((m, k) => <li key={m.id} className={m.de === s.uid ? "yo" : ""}>{m.de !== s.uid && !persona && mensajes[k - 1]?.de !== m.de && <small>{nombreDe(m.de, v)}</small>}<span>{m.texto}</span><time>{hora(m.t)}</time></li>)}
            {p && !enLinea.has(p.id) && <li className="ch-aviso">{p.nombre} no está. Lo verá cuando entre.</li>}
          </ol>
          {escribe
            ? <form className="ch-escribir" onSubmit={e => void enviar(texto, e)}><input ref={campo} value={texto} onChange={e => setTexto(e.target.value)} maxLength={MAX_TEXTO} placeholder="Escribe un mensaje…" aria-label="Mensaje" autoComplete="off" enterKeyHint="send" /></form>
            : <div className="ch-rapidos" role="group" aria-label="Mensajes rápidos">
              {RAPIDOS.map((_, k) => (rapido + k) % RAPIDOS.length).map(k => <button key={k} type="button" tabIndex={-1} aria-pressed={k === rapido} data-ir={flecha(k, RAPIDOS.length, rapido, "izq", "der")} onClick={e => { setRapido(k); if (e.isTrusted) void enviar(RAPIDOS[k]!); }}>{RAPIDOS[k]}</button>)}
            </div>}
        </section>
        <aside className={"ch-caja ch-figura" + (p && !enLinea.has(p.id) ? " fuera" : "")}>
          {p ? <FotoFigura figura={p.figura ?? undefined} size={420} nombre={p.nombre} /> : canal?.tipo === "grupo" ? <ul className="ch-gente">{canal.miembros.map(m => <li key={m}><Cara nombre={nombreDe(m, v)} id={m} figura={m === s.uid ? mia : figs.get(m)} punto={enLinea.has(m)} /><span>{m === s.uid ? "Tú" : nombreDe(m, v)}</span></li>)}</ul>
            : <FotoFigura figura={mia ?? undefined} size={420} nombre={s.nombre} />}
          <b>{p ? titulo : canal?.tipo === "grupo" ? titulo : s.nombre}</b>{p && <small>{estadoP} · Nivel {p.nivel}</small>}
        </aside>
      </main>
      <footer className="ch-pie">
        {!deTodos && (!s.invitado || !hayNube) && <BotonMando b="start" onClick={() => setGrupo(true)}>{canal?.tipo === "grupo" ? "Grupo" : "Nuevo grupo"}</BotonMando>}
        {hablo && !voz.entrando && <BotonMando b="sel" className={voz.mudo ? "ch-rojo" : ""} aria-pressed={voz.mudo} onClick={silenciar}>{voz.mudo ? "Activar" : "Silenciar"}</BotonMando>}
        {conVoz && <BotonMando b="t" className={hablo ? "ch-rojo" : enVoz.length ? "ch-verde" : ""} onClick={() => void hablar()}>{hablo ? "Salir de la voz" : enVoz.length ? "Entrar a la voz" : persona ? "Llamar" : "Hablar"}</BotonMando>}
        <BotonMando b="c" aria-pressed={escribe} onClick={() => setEscribe(x => !x)}>{escribe ? "Rápidos" : "Escribir"}</BotonMando>
        <BotonMando b="x" className="ya ch-ya" disabled={manda || escribe && !texto.trim()} onPointerDown={e => e.preventDefault()} onClick={() => void enviar(escribe ? texto : RAPIDOS[rapido]!)}>Enviar</BotonMando>
      </footer>
      {grupo && <DialogoGrupo canal={canal?.tipo === "grupo" ? canal : null} gente={v.perfiles} enLinea={enLinea} alCerrar={() => { setGrupo(false); caja.current?.focus({ preventScroll: true }); }} alHecho={() => setPestana("chats")} />}
    </div>
  );
}
interface Fila { id: string; nombre: string; nota: string; punto: boolean | null; quien: string | null; n: number; si: boolean; abre: () => void }

const Micro = ({ mudo }: { mudo: boolean }) => <svg viewBox="0 0 24 24" aria-label={mudo ? "Silenciado" : "Con micrófono"}><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />{mudo && <path d="M4 4l16 16" />}</svg>;
function Cara({ nombre, id, figura, punto }: { nombre: string; id: string | null; figura?: PerfilChat["figura"]; punto: boolean | null }) {
  return <span className="ch-cara">{id && figura ? <Retrato id={id} figura={figura} nombre={nombre} size={46} /> : <span className="ch-letra">{nombre.slice(0, 1).toUpperCase()}</span>}{punto !== null && <i className={punto ? "si" : ""} aria-hidden="true" />}</span>;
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
