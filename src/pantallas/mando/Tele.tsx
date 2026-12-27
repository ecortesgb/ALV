// La liga de la tele (#/tele): pide un QR antes de entrar. El celular que lo escanea abre aquí su sesión y queda de mando.
// Ver servicios/tele.ts para la parte segura.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RaizDS } from "../../ds";
import { Ico } from "../../ds/Ico";
import { ir } from "../../app/rutas";
import { entrarDemo, refrescarSesion, sesionAhora, useSesion } from "../../app/sesion";
import { dejarTele, serTele } from "../../app/tele";
import { activarPantalla, anotarSala, soltarPantalla, usePantallaMando } from "../../app/pantallaMando";
import { darPase } from "../../app/puerta";
import { usarControl } from "../../app/controlFisico";
import { gastarPantalla, leerForma, pidioPantalla, ponerForma } from "../../app/forma";
import { recordarPantalla, deRegreso } from "../../app/pantallaMia";
import { useCelularEnEspera } from "./useCelularEnEspera";
import { recordarMando } from "./vista";
import { alCambiarCompleta, completaActiva, completaPosible, ponerCompleta } from "../../app/pantallaCompleta";
import { soyAdmin } from "../../servicios/admin";
import { cuentaActiva, hayNube } from "../../servicios/cliente";
import { abrirDifusion, type Difusion } from "../../servicios/difusion";
import { enlace, type SalaV } from "../../servicios/enlace";
import { canalTele, cifrar, claveNueva, descifrar, enlaceTele, entrarConSesion, leerClaveTele, numeroTele, sesionParaTele, teleConClave } from "../../servicios/tele";
import { LogoALV } from "../Logo";
import { Qr } from "../lobby/Cast";
import { BotonAtras, BotonMando } from "../azotea/Mando";
import { GuiaControl } from "../formas/GuiaControl";
import "../azotea/azotea.css";
import "./tele.css";

/** La clave dura lo que la pestaña: recargar no invalida el QR que alguien ya escaneó. */
const claveDeEstaTele = () => {
  try { const c = leerClaveTele(sessionStorage.getItem("alv-tele-clave") ?? undefined); if (c) return c; } catch { /* sin almacenamiento */ }
  const c = claveNueva(); try { sessionStorage.setItem("alv-tele-clave", c); } catch { /* nada */ } return c;
};

export function Tele() {
  const clave = useMemo(claveDeEstaTele, []), [numero, setNumero] = useState(""), [estado, setEstado] = useState<"qr" | "entrando" | "espera">("qr");
  const dif = useRef<Difusion | null>(null);
  // Con la liga /tv esto solo proyecta; si se llegó por la pregunta, se puede cambiar de modo.
  const [elegida] = useState(() => leerForma() === "mando"), ses = useSesion(), p = usePantallaMando(), abierta = useRef<SalaV | null>(null);
  useCelularEnEspera(estado === "qr");
  const [completa, setCompleta] = useState(completaActiva);
  useEffect(() => alCambiarCompleta(setCompleta), []);
  const decir = useCallback(async (e: string, x: unknown = {}) => { dif.current?.enviar(e, { ...(await cifrar(clave, x)) }); }, [clave]);
  useEffect(() => { serTele(); void numeroTele(clave).then(setNumero); }, [clave]);
  useEffect(() => {
    let vivo = true, ocupado = false, reloj: ReturnType<typeof setTimeout> | undefined;
    /** Ya con sesión: abre (o encuentra) el lobby, se lo dice al celular y entra. */
    const pasar = async () => {
      setEstado("entrando");
      const manda = hayNube ? await soyAdmin() : true, mia = await enlace.miSala("mando");
      let codigo = mia?.codigo ?? (await enlace.lobbyAbierto())?.codigo;
      if (!codigo && manda) { const r = await enlace.abrir("mesa", "mando"); if (typeof r !== "string") codigo = r.codigo; }
      if (!vivo) return;
      if (!codigo) { setEstado("espera"); await decir("espera"); reloj = setTimeout(() => void pasar(), 4000); return; }
      await decir("sala", { codigo });
      // Quien no abrió la sala solo la mira: su tele es la Pantalla de siempre.
      setTimeout(() => { if (!vivo) return; ir(manda ? "sala" : "tv", codigo!); darPase(); }, 500);
    };
    const d = abrirDifusion(canalTele(clave), (e, x) => void (async () => {
      if (e !== "soy" && e !== "llave") return;
      const dato = await descifrar(clave, x); if (!dato || !vivo || ocupado) return;
      ocupado = true;
      try {
        if (e === "soy") {
          const s = sesionAhora();
          // Si aquí ya está el administrador, el celular de un invitado entra a su sala: nunca le cambia la cuenta a la pantalla.
          if (s.fase === "dentro" && (s.uid === dato.uid || hayNube && await soyAdmin())) { await pasar(); return; }
          if (!hayNube && typeof dato.nombre === "string") { entrarDemo(dato.nombre); await pasar(); return; }
          await decir("pide");
        } else {
          setEstado("entrando");
          if (!(await entrarConSesion(dato))) { setEstado("qr"); await decir("fallo"); return; }
          await refrescarSesion(); await pasar();
        }
      } catch (err) { console.error("tele", err); setEstado("qr"); await decir("fallo"); } finally { ocupado = false; }
    })());
    dif.current = d;
    return () => { vivo = false; clearTimeout(reloj); dif.current = null; setTimeout(d.cerrar, 300); };
  }, [clave, decir]);
  // Con la cuenta ya puesta aquí, el celular de esa misma cuenta se conecta sin escanear: basta con que la sala exista.
  const uid = ses.fase === "dentro" ? ses.uid : "", [lista, setLista] = useState(false);
  useEffect(() => {
    if (!uid || !pidioPantalla()) return;
    let vivo = true;
    void (async () => {
      let mia = await enlace.miSala("mando");
      if (!vivo) return;
      if (!mia && (!hayNube || await soyAdmin())) {
        if (!vivo || !pidioPantalla()) return;
        gastarPantalla(); const r = await enlace.abrir("mesa", "mando");
        if (typeof r === "string") return;
        mia = abierta.current = r;
      }
      gastarPantalla();
      if (!vivo || !mia || mia.anfitrionId !== uid) return;
      anotarSala({ id: mia.id, codigo: mia.codigo, anfitrion: uid }); activarPantalla(true); setLista(true);
    })();
    return () => { vivo = false; };
  }, [uid]);
  const llego = lista && !!p.sala && p.celulares.includes(uid), suCodigo = p.sala?.codigo;
  useEffect(() => { if (llego && suCodigo) { ir("sala", suCodigo); darPase(); } }, [llego, suCodigo]);
  const [xbox, setXbox] = useState(false);
  /** Deja de esperar un celular. Con control de Xbox este aparato pasa a «En esta computadora»; si no, vuelve a preguntar. */
  const cambiar = async (control = false) => {
    const s = abierta.current; abierta.current = null; gastarPantalla(); soltarPantalla(); dejarTele(); usarControl(control); ponerForma(control ? "solo" : null); ir("inicio");
    // La sala que se abrió solo para esperar no se queda abierta si nadie entró.
    if (s && ((await enlace.miembros(s))?.length ?? 2) <= 1) await enlace.cerrar(s);
  };
  if (xbox && estado === "qr") return <GuiaControl alVolver={() => setXbox(false)} alJugar={() => void cambiar(true)} />;
  return (
    <RaizDS className="alv az tl">
      <main className="tl-caja">
        <section className="tl-izq">
          <LogoALV tamano="medio" ruleta={false} className="tl-logo" />
          <h1>{estado === "qr" ? "Conecta tu celular" : estado === "entrando" ? "Abriendo el lobby…" : "Falta el anfitrión"}</h1>
          {estado === "espera" ? <p>En cuanto abra su sala, aparece aquí sola.</p> : <ol>
            <li>Escanea el código con la cámara de tu celular.</li>
            <li>Toca «Conectar esta pantalla». Tu celular se vuelve el control.</li>
            {lista ? <li>¿Ya estás en ALV en tu celular como <b>{ses.nombre}</b>? Elige «Mando» y se conecta solo.</li> : <li>En el lobby sale otro código para que entren los demás.</li>}
          </ol>}
          <div className="tl-pie">
          {!completa && completaPosible() && <BotonMando b="x" autoFocus onClick={() => void ponerCompleta()}>Pantalla completa</BotonMando>}
          {estado === "qr" && <BotonMando b="c" onClick={() => setXbox(true)}>Usar control de Xbox</BotonMando>}
          {elegida && estado === "qr" && <BotonMando b="t" onClick={() => void cambiar()}>Cambiar modo</BotonMando>}
          </div>
        </section>
        <section className="tl-qr"><Qr texto={enlaceTele(clave)} etiqueta="Código QR para conectar tu celular" />
          <p>Número de esta pantalla <b>{numero}</b></p></section>
      </main>
    </RaizDS>
  );
}

/** En el celular, al escanear el QR de la tele. */
export function ControlTele({ clave: cruda }: { clave: string }) {
  const clave = leerClaveTele(cruda), ses = useSesion(), dif = useRef<Difusion | null>(null), espera = useRef<ReturnType<typeof setTimeout>>(), insiste = useRef<ReturnType<typeof setInterval>>();
  const [regreso] = useState(() => deRegreso());
  const [numero, setNumero] = useState(""), [paso, setPaso] = useState<"listo" | "llamando" | "clave" | "espera">("listo"), [error, setError] = useState(""), [pass, setPass] = useState("");
  const decir = async (e: string, x: unknown) => { if (clave) dif.current?.enviar(e, { ...(await cifrar(clave, x)) }); };
  const mandarSesion = async (p?: string) => {
    setPaso("llamando"); setError("");
    const s = await sesionParaTele(p); setPass("");
    if ("error" in s) { setError(s.error); setPaso(p === undefined ? "listo" : "clave"); return; }
    vigilar(); await decir("llave", s);
  };
  const callar = () => { clearTimeout(espera.current); clearInterval(insiste.current); };
  const vigilar = () => { clearTimeout(espera.current); espera.current = setTimeout(() => { callar(); setPaso("listo"); setError("La tele no contesta. Revisa que esté en la pantalla del código y toca otra vez. Si el número cambió, escanéalo."); }, 15000); };
  /** Conectado: quien maneja la sala elige primero la modalidad (Elías, 26 dic); los demás entran directo. */
  const entrar = async (codigo: string) => {
    const sala = await enlace.unirse(codigo);
    if (typeof sala === "string") { setPaso("listo"); setError(sala); return; }
    recordarPantalla(clave!); recordarMando({ id: sala.id, codigo: sala.codigo });
    const p = regreso || sala.anfitrionId !== sesionAhora().uid ? await enlace.partida(sala) : null;
    if (sala.anfitrionId !== sesionAhora().uid || regreso && (!p || p.terminada)) { ir("sala", sala.codigo); return; }
    ponerForma(null); ir("formas");
  };
  const entra = useRef(entrar); entra.current = entrar;
  const manda = useRef(mandarSesion); manda.current = mandarSesion;
  // Se repite hasta que la pantalla conteste: puede tardar un momento en volver a su código.
  const conectar = () => {
    callar(); setPaso("llamando"); setError(""); vigilar();
    const soy = () => void decir("soy", { uid: ses.uid, nombre: ses.nombre });
    soy(); insiste.current = setInterval(soy, 2500);
  };
  const conecta = useRef(conectar); conecta.current = conectar;
  useEffect(() => {
    if (!clave) return;
    void numeroTele(clave).then(setNumero);
    const d = abrirDifusion(canalTele(clave), (e, x) => void (async () => {
      if (!["pide", "sala", "espera", "fallo"].includes(e)) return;
      const dato = await descifrar(clave, x); if (!dato) return;
      callar();
      if (e === "pide") { if (teleConClave()) setPaso("clave"); else void manda.current(); }
      else if (e === "espera") setPaso("espera");
      else if (e === "fallo") { setPaso("listo"); setError("La tele no pudo entrar. Intenta otra vez."); }
      else if (typeof dato.codigo === "string" && /^[A-Z0-9]{6}$/i.test(dato.codigo)) void entra.current(dato.codigo);
    })());
    dif.current = d;
    if (regreso) conecta.current();
    return () => { callar(); dif.current = null; d.cerrar(); };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <RaizDS className="alv az tl ct">
      <main className="ct-caja">
        <Ico id="tv" color />
        {!clave ? <><h1>Ese código no sirve</h1><p>Escanea otra vez el que sale en la tele.</p></> : <>
          <h1>Conectar la pantalla</h1>
          <p>Debe decir <b className="ct-num">{numero}</b> en la pantalla. Conecta solo una que tengas enfrente: ahí se abre tu cuenta.</p>
          {paso === "clave" ? <form onSubmit={e => { e.preventDefault(); void mandarSesion(pass); }}>
            <input type="text" name="username" autoComplete="username" value={cuentaActiva() ?? ""} readOnly hidden />
            <label>Contraseña de <b>{ses.nombre}</b><input type="password" autoComplete="current-password" autoFocus value={pass} maxLength={72} onChange={e => setPass(e.target.value)} /></label>
            <small>Solo la primera vez en esta tele. No sale de tu celular.</small>
            <button type="submit" className="ct-ya" disabled={!pass}>Entrar en la tele</button>
          </form> : paso === "espera" ? <p role="status">La tele ya está conectada. Falta que el anfitrión abra la sala.</p>
            : <button type="button" className="ct-ya" data-b="x" disabled={paso === "llamando"} onClick={conectar}>{paso === "llamando" ? "Conectando…" : "Conectar esta pantalla"}</button>}
          {error && <p className="ct-error" role="alert">{error}</p>}
        </>}
        <BotonAtras onClick={() => ir("inicio")}>Ahora no</BotonAtras>
      </main>
    </RaizDS>
  );
}
