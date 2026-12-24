// Pantalla de carga, acceso y registro. ALV es solo para mayores de 18 (D1): la fecha la valida el servidor.
// Estilo de videojuego (23 dic 2026): la pared de piezas detrás cambia de dibujo en cada paso; estilos en entrada.css.
import { useEffect, useState, type CSSProperties, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { cargarCapsulasNube, entrar, esNickInvitado, guardarRegistro, nickValido, passValida, registrar, salir, type Genero } from "../servicios/cuenta";
import { hayNube } from "../servicios/cliente";
import { codigoLegible, crearMiCuentaRapida, recuperarCuenta, type MiCuentaRapida } from "../servicios/aparato";
import { entrarDemo, refrescarSesion, useSesion, type Fase } from "../app/sesion";
import { ir } from "../app/rutas";
import { banderaV3 } from "../personajes/integracion";
import { recordarDestinoTrasCrear } from "./Personalizar";
import { pantallaDeCarga } from "../app/musica";
import { sonar } from "../app/sonido";
import { Marco, urlArte } from "./comun";
import { LogoALV } from "./Logo";
import { edadDe, fechaDeTexto, formatoFecha } from "../app/fecha";
import { RuedaFecha } from "./RuedaFecha";
import { CREDITOS, SECCIONES_TERMINOS, TERMINOS_ACTUALIZADOS } from "../content/terminos";
import { crearPerfil, entrarPerfil, leerGuardados, miNombrePerfil, nombreLimpio, olvidarPerfil, recordarPerfil, slugPerfil, type PerfilGuardado } from "../servicios/perfiles";
import { figuraActiva } from "../app/figura3d";
import { precargarForo } from "../foro/Foro";
import { foroMenu, ForoEntrada } from "../foro/ForoMenu";
import type { SeccionMenu } from "../foro/dibujos";
import { BotonAtras, BotonMando, type Simbolo } from "./azotea/Mando";
import { SubPestanas } from "./SeccionMenu";
import { TemporadaNavidad } from "./navidad/Navidad";
import { avance } from "./inicio/ladrillos";
import { PantallaCarga } from "./inicio/PantallaCarga";
import { PortadaViva, type EstadoViva } from "./inicio/PortadaViva";
import { telon } from "./inicio/telon";
import "./entrada.css";
import type { FiguraV2 } from "../content/personaje";
import { MedallonNivel } from "./medallon/MedallonNivel";

export { edadDe, fechaDeTexto, formatoFecha };

/**
 * Tres opciones: Mujer, Hombre y «Prefiero no decirlo», que se guarda como «otro» (el servidor acepta hombre, mujer u otro).
 * En ALVersus quien prefirió no decirlo va al bando con menos gente y el anfitrión lo puede cambiar (app/bandos.ts).
 */
type GeneroUI = Genero | "nodice";
const GENEROS: { id: GeneroUI; texto: string }[] = [{ id: "mujer", texto: "Mujer" }, { id: "hombre", texto: "Hombre" }, { id: "nodice", texto: "Prefiero no decirlo" }];
const generoServidor = (g: GeneroUI): Genero => (g === "nodice" ? "otro" : g);

// ---------- Piezas de las pantallas de acceso (panel de tinta sobre la pared de piezas) ----------

/** Iconos chicos de los campos (usuario y calendario no están en el Design System). */
const ICONO_CAMPO = {
  usuario: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z",
  candado: "M5.5 10.5h13v10h-13zM7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5h-2.4V8a2.1 2.1 0 0 0-4.2 0v2.5z",
  calendario: "M4 5.5h16v15H4zM4 9.5h16M7.5 3.5h2v4h-2zM14.5 3.5h2v4h-2z",
} as const;
function IconoCampo({ id }: { id: keyof typeof ICONO_CAMPO }) {
  return <svg className="a-campo-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONO_CAMPO[id]} /></svg>;
}

/** Campo con icono a la izquierda. `ver`: muestra la etiqueta arriba. `derecha`: botón dentro del campo (ojo, calendario). */
function CampoIcono({ etiqueta, icono, ver = false, derecha, placeholder, ...props }: { etiqueta: string; icono: keyof typeof ICONO_CAMPO; ver?: boolean; derecha?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={"a-campo a-campo-ic-caja" + (ver ? "" : " a-campo-oculto") + (derecha ? " a-campo-der" : "")}>
      <span>{etiqueta}</span>
      <span className="a-campo-fila"><IconoCampo id={icono} /><input placeholder={placeholder ?? (ver ? undefined : etiqueta)} {...props} />{derecha}</span>
    </label>
  );
}

/** Ojo para mostrar u ocultar la contraseña escrita. */
function BotonOjo({ visible, alCambiar }: { visible: boolean; alCambiar: () => void }) {
  return (
    <button type="button" className="a-campo-btn" onClick={alCambiar} aria-pressed={visible} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
        {!visible && <path d="M4 3.5l16.5 17" />}
      </svg>
    </button>
  );
}

function CampoClave({ nueva, ...props }: { nueva: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const [ver, setVer] = useState(false);
  return <CampoIcono etiqueta="Contraseña" icono="candado" type={ver ? "text" : "password"} autoComplete={nueva ? "new-password" : "current-password"}
    autoCapitalize="none" spellCheck={false} derecha={<BotonOjo visible={ver} alCambiar={() => setVer(v => !v)} />} {...props} />;
}

/** Botón principal de un paso (✕). Mientras espera al servidor queda apagado y lo dice. */
function Accion({ texto, ocupado = false, b = "x", ...resto }: { texto: string; ocupado?: boolean; b?: Simbolo; disabled?: boolean; onClick: () => void }) {
  return <BotonMando b={b} grande className="ent-ya" aria-busy={ocupado || undefined} {...resto} disabled={ocupado || resto.disabled}>{ocupado ? "Un momento…" : texto}</BotonMando>;
}
const Casilla = ({ valor, alCambiar, children }: { valor: boolean; alCambiar: (v: boolean) => void; children: ReactNode }) =>
  <label className="ent-check"><input type="checkbox" checked={valor} onChange={e => alCambiar(e.target.checked)} /><span>{children}</span></label>;
const Fallo = ({ children }: { children: ReactNode }) => <p className="ent-error" role="alert">{children}</p>;

/** Un paso de la entrada: «Atrás» (si hay a dónde), el logo y su panel. `foro`: el dibujo de la pared. `sinPanel`: el
 *  contenido va directo sobre la pared. `alta`: tiene muchos campos (en celular se quita el logo para que quepa). */
function MarcoAcceso({ titulo, foro = "jugar", alVolver, sinPanel, alta, children }: { titulo: ReactNode; foro?: SeccionMenu; alVolver?: () => void; sinPanel?: boolean; alta?: boolean; children: ReactNode }) {
  useEffect(() => { foroMenu.current?.vista("seccion"); foroMenu.current?.ir(foro); }, [foro]);
  return (
    <Marco clase="az sm ent" fondo={<></>}>
      <div className={"ent-caja" + (sinPanel ? " abierta" : "") + (alta ? " alta" : "")}>
        {alVolver && <BotonAtras className="ent-atras" onClick={alVolver} />}
        <LogoALV tamano="medio" ruleta={false} className="ent-logo" />
        <section className={sinPanel ? "ent-libre" : "ent-panel"} key={typeof titulo === "string" ? titulo : foro}>
          {typeof titulo === "string" ? <h1 className="ent-titulo">{titulo}</h1> : titulo}
          {children}
        </section>
      </div>
    </Marco>
  );
}

// Fondo de la pantalla de carga: la reunión en el patio (Elías, 28 nov). El cartel de antes sigue en la pantalla de acceso.
const ARTE_INICIO = { "--arte-g": urlArte("fondo-carga-1920.webp"), "--arte-c": urlArte("fondo-carga-1100.webp"), "--arte-d": urlArte("fondo-carga-difuso.webp"),
  // Versión vertical para celular (Elías, 28 nov).
  "--arte-m": urlArte("fondo-carga-movil.webp"), "--arte-md": urlArte("fondo-carga-movil-difuso.webp") } as CSSProperties;
/** La carga se ve al menos esto (el logo de ladrillos alcanza a armarse) y espera a la azotea en 3D cuando mucho esto otro. */
const CARGA_MS = 2200, ESPERA_3D_MS = 4500;
/** Lo que se ve la foto antes de pasar a la azotea en 3D. */
const FOTO_MS = 1600;

/** Carga: mientras se lee la sesión (con sesión ya abierta pasa directo al HUB). */
export function Carga({ texto = "Entrando…" }: { texto?: string }) {
  return <Marco clase="a-inicio az" fondo={<></>}><PantallaCarga texto={texto} /></Marco>;
}

/**
 * Inicio: se ve en CADA carga o recarga de ALV (App la quita al terminar). Primero la carga con ladrillos y derechos; luego la
 * portada, que empieza con la foto del patio y pasa a la azotea en 3D si este aparato puede (inicio/PortadaViva.tsx).
 * «Presiona para iniciar»: con sesión la cámara entra y se pasa al HUB; sin sesión, a crear cuenta o entrar.
 */
export function Inicio({ fase, alTerminar }: { fase: Fase; alTerminar: () => void }) {
  const [tiempo, setTiempo] = useState(false), [tope, setTope] = useState(false), [letras, setLetras] = useState(false), [saltar, setSaltar] = useState(false);
  const [viva, setViva] = useState<EstadoViva>("espera"), [foto, setFoto] = useState(true), [fuera, setFuera] = useState(false);
  const [acceso, setAcceso] = useState(false), [entra, setEntra] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setTiempo(true), CARGA_MS), b = setTimeout(() => setTope(true), ESPERA_3D_MS);
    void document.fonts?.ready.then(() => setLetras(true));
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  // Sin sesión, la pared de la entrada se baja mientras corre la barra.
  useEffect(() => { if (fase === "fuera") precargarForo(); }, [fase]);
  // Mientras se ve la pantalla de carga suena su pista (al primer toque: antes el navegador no deja).
  useEffect(() => { pantallaDeCarga(true); return () => pantallaDeCarga(false); }, []);
  // Entró o creó cuenta desde Acceso: se quita el inicio y manda la ruta (Acceso ya lleva a Personalizar si es nueva).
  useEffect(() => { if (acceso && fase !== "fuera" && fase !== "cargando") alTerminar(); }, [acceso, fase, alTerminar]);

  const sesion = fase !== "cargando", escena = viva === "lista" || viva === "foto";
  const lista = sesion && (saltar || (tiempo && (escena || tope)));
  // La carga se desvanece y luego se quita; la foto se queda un momento antes de la azotea.
  useEffect(() => {
    if (!lista) return;
    const a = setTimeout(() => setFuera(true), 480), b = setTimeout(() => setFoto(false), FOTO_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [lista]);
  if (acceso && fase === "fuera") return <Acceso alVolver={() => setAcceso(false)} />;

  const enVivo = lista && !foto && viva === "lista";
  const iniciar = () => {
    if (entra) return;
    sonar("clic");
    if (fase === "fuera") { telon(() => setAcceso(true)); return; }
    setEntra(true);
    setTimeout(() => telon(() => { ir("inicio"); alTerminar(); }), enVivo ? 420 : 0);
  };
  return (
    <Marco clase={"a-inicio az" + (entra ? " entra" : "")} fondo={<div className="d-bg a-fondo-inicio" aria-hidden="true" style={ARTE_INICIO} />}
      fijo={!fuera && <PantallaCarga sale={lista} avance={lista ? 1 : avance({ sesion, letras, personajes: viva !== "espera", escena })} texto={!sesion ? "Entrando…" : viva === "preparando" ? "Armando la azotea…" : "Cargando…"}
        onSaltar={sesion ? () => { sonar("clic"); setSaltar(true); } : undefined} />}>
      <PortadaViva visible={enVivo} entra={entra} alCambiar={setViva} />
      {lista && <TemporadaNavidad />}
      <div className="a-inicio-caja">
        <div className="a-inicio-logo">{lista && <LogoALV />}</div>
        <div className="a-inicio-hueco" aria-hidden="true" />
        <div className="a-inicio-pie">
          {lista && <BotonMando b="x" grande className="a-inicio-boton" onClick={iniciar}>Presiona para iniciar</BotonMando>}
          <small className="a-inicio-legal">© 2026 ALV · Solo para mayores de 18</small>
        </div>
      </div>
    </Marco>
  );
}

/** Cuenta nueva: a personalizar, salvo que ya tenga figura guardada en la nube. Si no se pudo leer, va al HUB. */
async function irAPersonalizarSiNueva(): Promise<void> {
  const nube = await cargarCapsulasNube();
  // Con los personajes nuevos, primero el selector rápido (23 dic, «como en LEGO Party»); de ahí puede personalizar a fondo.
  if (nube && !nube.slots.some(Boolean)) { recordarDestinoTrasCrear(); ir(banderaV3() ? "elegir" : "personalizar"); }
}
/** Perfil rápido (elegido o recién creado): siempre pasa por el selector rápido antes de jugar, con su personaje de ahora
 *  ya puesto (un toque en «¡A jugar!» sigue a la sala). */
function irAElegir(): void {
  if (!banderaV3()) return;
  recordarDestinoTrasCrear();
  ir("elegir");
}


/**
 * Fecha de nacimiento: se escribe DD/MM/AAAA (teclado de números en celular) o se elige con la rueda Día / Mes / Año
 * que abre el calendario de la derecha. Solo con una fecha que existe se entrega AAAA-MM-DD (si no, ""); la edad la
 * validan `edadDe` y el servidor.
 */
export function FechaNacimiento({ valor, alCambiar }: { valor: string; alCambiar: (v: string) => void }) {
  const [texto, setTexto] = useState(() => (valor ? valor.split("-").reverse().join("/") : ""));
  const [rueda, setRueda] = useState(false);
  const escribir = (t: string) => { const f = formatoFecha(t); setTexto(f); alCambiar(fechaDeTexto(f)); };
  const completa = texto.replace(/\D/g, "").length === 8, mala = completa && !fechaDeTexto(texto);
  return (
    <div className="a-fecha">
      <CampoIcono etiqueta="Fecha de nacimiento" icono="calendario" ver placeholder="DD/MM/AAAA" inputMode="numeric" autoComplete="bday" maxLength={10}
        value={texto} onChange={e => escribir(e.target.value)} aria-invalid={mala || undefined} required
        derecha={
          <button type="button" className={"a-campo-btn" + (rueda ? " on" : "")} onClick={() => setRueda(r => !r)} aria-expanded={rueda} aria-label={rueda ? "Cerrar la rueda de fecha" : "Elegir girando día, mes y año"}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v15H4zM4 9.5h16M8 3.5v4M16 3.5v4" /><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" /></svg>
          </button>} />
      {mala && <small className="a-fecha-aviso" role="alert">Esa fecha no existe. Usa DD/MM/AAAA.</small>}
      {rueda && <RuedaFecha valor={fechaDeTexto(texto)} alCambiar={iso => escribir(iso.split("-").reverse().join(""))} alCerrar={() => setRueda(false)} />}
    </div>
  );
}

function DatosEdad({ nac, setNac, genero, setGenero }: { nac: string; setNac: (v: string) => void; genero: GeneroUI | ""; setGenero: (g: GeneroUI) => void }) {
  return (
    <>
      <FechaNacimiento valor={nac} alCambiar={setNac} />
      <div className="a-campo"><span>Género (solo para armar equipos)</span>
        <SubPestanas etiqueta="Género" chico opciones={GENEROS} valor={genero || null} alElegir={setGenero} />
      </div>
    </>
  );
}

/** Términos y Condiciones y Política de Privacidad, con los créditos de Elías arriba. El texto se desliza dentro del panel. */
function Terminos({ alVolver }: { alVolver: () => void }) {
  return (
    <MarcoAcceso titulo="Términos y privacidad" foro="ajustes" alVolver={alVolver} alta>
        <article className="ent-cuerpo a-terminos" tabIndex={0}>
          <header className="a-creditos">
            <span className="a-creditos-titulo">{CREDITOS.titulo}</span>
            <p>{CREDITOS.texto}</p>
            <small>{CREDITOS.derechos}</small>
          </header>
          {SECCIONES_TERMINOS.map(sec => (
            <section key={sec.titulo}>
              <h2>{sec.titulo}</h2>
              {sec.parrafos.map(t => <p key={t}>{t}</p>)}
            </section>
          ))}
          <p className="a-terminos-fecha">Actualizados el {TERMINOS_ACTUALIZADOS}.</p>
        </article>
        <Accion texto="Entendido" onClick={alVolver} />
    </MarcoAcceso>
  );
}

/**
 * Entrar sin cuenta (Elías, 27 nov): solo apodo y confirmar mayoría de edad, pero se crea una cuenta real UsuarioN con
 * contraseña aleatoria y código de recuperación (057). Los datos se ven una sola vez. Ya no hay entradas sin historial.
 */
function Invitado({ volver }: { volver: () => void }) {
  const [apodo, setApodo] = useState(""), [mayor, setMayor] = useState(false), [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  const [datos, setDatos] = useState<MiCuentaRapida | null>(null), [guardado, setGuardado] = useState(false);
  const enviar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (ocupado) return;
    if (apodo.trim().length < 2) { setError("Escribe un apodo de 2 a 20 letras."); return; }
    if (!mayor) { setError("ALV es solo para mayores de 18 años."); return; }
    setOcupado(true); setError(null);
    const r = await crearMiCuentaRapida(apodo);
    setOcupado(false);
    if (typeof r === "string") { setError(r); return; }
    setDatos(r);
  };
  const seguir = async () => {
    setOcupado(true);
    await irAPersonalizarSiNueva();
    await refrescarSesion();
  };
  if (datos) return (
    <MarcoAcceso titulo="Tu acceso" foro="logros" alta>
        <div className="ent-cuerpo">
          <p className="ent-texto"><b>Toma foto o anótalo. Solo se ve esta vez.</b> Con esto entras desde cualquier celular y no pierdes lo que ganes.</p>
          <dl className="ent-datos">
            <div><dt>Usuario</dt><dd>{datos.usuario}</dd></div>
            <div><dt>Contraseña</dt><dd>{datos.clave}</dd></div>
            <div><dt>Código de recuperación</dt><dd>{codigoLegible(datos.codigo)}</dd></div>
          </dl>
          <p className="ent-texto">Puedes cambiar tu usuario y tu contraseña en Configuración, Cuenta. Si olvidas la contraseña, el código te deja poner una nueva.</p>
          <Casilla valor={guardado} alCambiar={setGuardado}>Ya lo guardé</Casilla>
          <Accion texto="Entrar" ocupado={ocupado} disabled={!guardado} onClick={() => void seguir()} />
        </div>
    </MarcoAcceso>
  );
  return (
    <MarcoAcceso titulo="Entrar sin cuenta" foro="jugar" alVolver={volver}>
        <form onSubmit={e => void enviar(e)} className="ent-cuerpo">
          <p className="ent-texto">Solo escribe tu apodo. Te damos un usuario y una contraseña para que no pierdas lo que ganes.</p>
          <CampoIcono etiqueta="Tu apodo" icono="usuario" value={apodo} maxLength={20} onChange={e => setApodo(e.target.value)} autoComplete="off" autoFocus required />
          <Casilla valor={mayor} alCambiar={setMayor}>Soy mayor de 18 y acepto jugar con respeto: nadie está obligado a tomar ni a cumplir un reto.</Casilla>
          {error && <Fallo>{error}</Fallo>}
          <Accion texto="Entrar" ocupado={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          <button type="button" className="ent-enlace" onClick={volver}>Tengo cuenta o quiero crear una</button>
        </form>
    </MarcoAcceso>
  );
}

/** 053: personaje rápido que olvidó su contraseña: usuario + código de recuperación + contraseña nueva. */
function Recuperar({ volver }: { volver: () => void }) {
  const [usuario, setUsuario] = useState(""), [codigo, setCodigo] = useState(""), [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false), [hecho, setHecho] = useState(false);
  const enviar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (ocupado) return;
    setOcupado(true); setError(null);
    const fallo = await recuperarCuenta(usuario, codigo, clave);
    if (fallo) { setOcupado(false); setError(fallo); return; }
    const f2 = await entrar(usuario, clave);
    setOcupado(false);
    if (f2) { setHecho(true); return; }
    await refrescarSesion();
  };
  return (
    <MarcoAcceso titulo="Recuperar acceso" foro="ajustes" alVolver={volver} alta>
        {hecho ? <div className="ent-cuerpo">
          <p className="ent-texto">Listo: tu contraseña cambió. Entra con tu usuario y la contraseña nueva.</p>
          <Accion texto="Ir a iniciar sesión" onClick={volver} />
        </div> : <form onSubmit={e => void enviar(e)} className="ent-cuerpo">
          <p className="ent-texto">Para cuentas UsuarioN (entrar sin cuenta o personaje del lobby): usa el código de recuperación que se mostró al crearla.</p>
          <CampoIcono etiqueta="Usuario" icono="usuario" value={usuario} onChange={e => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required autoFocus />
          <CampoIcono etiqueta="Código de recuperación" icono="candado" ver value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} placeholder="XXXX-XXXX-XXXX" required />
          <CampoClave nueva value={clave} onChange={e => setClave(e.target.value)} maxLength={72} required />
          {error && <Fallo>{error}</Fallo>}
          <Accion texto="Cambiar contraseña" ocupado={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          <button type="button" className="ent-enlace" onClick={volver}>Volver a iniciar sesión</button>
        </form>}
    </MarcoAcceso>
  );
}

/** Entrar o crear cuenta. `alVolver`: regresa a la pantalla de inicio (si se llegó desde ahí). */
/**
 * Entrar solo con el nombre (Elías, 22 dic): como los perfiles de Netflix. El aparato recuerda los perfiles que entraron
 * en él; se toca el tuyo y listo. Uno nuevo solo escribe su nombre (es su usuario y su llave) y elige su personaje. Si el
 * nombre ya existe, se pregunta «¿Eres tú?» con su personaje antes de entrar. Perfiles en el servidor (074).
 */
function QuienJuega({ alClasico, alVolver }: { alClasico: () => void; alVolver?: () => void }) {
  const [lista, setLista] = useState(() => leerGuardados());
  const [paso, setPaso] = useState<"lista" | "nombre" | "eresTu" | "nuevo">(() => (leerGuardados().length ? "lista" : "nombre"));
  const [nombre, setNombre] = useState(""), [mayor, setMayor] = useState(false), [editar, setEditar] = useState(false);
  const [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState<string | null>(null);
  const [tu, setTu] = useState<{ slug: string; nombre: string; figura: FiguraV2 | null } | null>(null);
  const figuraNube = async () => { const n = await cargarCapsulasNube(); return n ? figuraActiva(n) : null; };
  const listo = async (p: { slug: string; nombre: string; figura: FiguraV2 | null }) => {
    recordarPerfil(p);
    sonar("exito");
    irAElegir();
    await refrescarSesion();
  };
  const elegir = async (p: PerfilGuardado) => {
    if (ocupado) return;
    setOcupado(p.slug); setError(null);
    const r = await entrarPerfil(p.slug);
    if (r === "ok") { await listo({ slug: p.slug, nombre: (await miNombrePerfil()) ?? p.nombre, figura: await figuraNube() }); return; }
    setOcupado(null);
    if (r === "no-existe") { olvidarPerfil(p.slug); setLista(leerGuardados()); setError(`El perfil «${p.nombre}» ya no existe. Créalo otra vez con «Nuevo».`); return; }
    setError(r.error);
  };
  const buscar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (ocupado) return;
    const slug = slugPerfil(nombre);
    if (!slug) { setError("Escribe tu nombre: de 2 a 16 letras o números."); return; }
    setOcupado("buscar"); setError(null);
    const r = await entrarPerfil(nombre);
    if (r === "ok") { setTu({ slug, nombre: (await miNombrePerfil()) ?? nombreLimpio(nombre), figura: await figuraNube() }); setOcupado(null); setPaso("eresTu"); return; }
    setOcupado(null);
    if (r === "no-existe") { setPaso("nuevo"); return; }
    setError(r.error);
  };
  const noSoyYo = async () => {
    setOcupado("otro");
    await salir();
    setOcupado(null); setTu(null); setPaso("nombre");
    setError("Ese nombre ya lo usa alguien más. Agrega tu apellido o un número (por ejemplo «Ana P» o «Ana 2»).");
  };
  const crear = async () => {
    if (ocupado) return;
    if (!mayor) { setError("Falta confirmar que eres mayor de 18."); return; }
    setOcupado("crear"); setError(null);
    const fallo = await crearPerfil(nombre);
    if (fallo) { setOcupado(null); setError(fallo); return; }
    await listo({ slug: slugPerfil(nombre) ?? "", nombre: nombreLimpio(nombre), figura: null });
  };
  const nuevo = () => { setNombre(""); setError(null); setPaso("nombre"); };

  if (paso === "lista") return (
    <MarcoAcceso titulo="¿Quién va a jugar?" foro="personaje" alVolver={alVolver} sinPanel>
      <ul className="ent-perfiles" data-mando>
        {lista.map((p, i) => (
          <li key={p.slug} style={{ "--i": i } as CSSProperties}>
            <button type="button" className="ent-perfil" onClick={() => void elegir(p)} disabled={!!ocupado && ocupado !== p.slug} aria-label={`Entrar como ${p.nombre}`}>
              <MedallonNivel id={p.slug} figura={p.figura ?? null} tamano="var(--med)" />
              <b>{ocupado === p.slug ? "Entrando…" : p.nombre}</b>
            </button>
            {editar && <button type="button" className="ent-quitar" onClick={() => { olvidarPerfil(p.slug); const l = leerGuardados(); setLista(l); if (!l.length) { setEditar(false); setPaso("nombre"); } }} aria-label={`Quitar a ${p.nombre} de este aparato`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>}
          </li>
        ))}
        <li style={{ "--i": lista.length } as CSSProperties}><button type="button" className="ent-perfil mas" aria-label="Jugador nuevo" onClick={nuevo} disabled={!!ocupado}><span className="ent-cruz" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg></span><b>Nuevo</b></button></li>
      </ul>
      {error && <Fallo>{error}</Fallo>}
      <div className="ent-pie">
        <button type="button" className="ent-enlace" onClick={() => setEditar(v => !v)}>{editar ? "Listo" : "Quitar perfiles de este aparato"}</button>
        <button type="button" className="ent-enlace" onClick={alClasico}>Entrar con usuario y contraseña</button>
      </div>
    </MarcoAcceso>
  );
  if (paso === "eresTu" && tu) return (
    <MarcoAcceso titulo="¿Eres tú?" foro="personaje">
        <div className="ent-cuerpo ent-tu">
          <MedallonNivel id={tu.slug} figura={tu.figura} tamano="clamp(84px, min(32vw, 14vh), 150px)" />
          <p className="ent-nombre">{tu.nombre}</p>
          <p className="ent-texto">Ya hay un jugador con este nombre. Si eres tú, entra; si no, usa otro nombre.</p>
          <Accion texto="¡Sí, soy yo!" ocupado={ocupado === "si"} onClick={() => { setOcupado("si"); void listo(tu); }} />
          <button type="button" className="ent-enlace" onClick={() => void noSoyYo()} disabled={!!ocupado}>No, soy otra persona</button>
        </div>
    </MarcoAcceso>
  );
  if (paso === "nuevo") return (
    <MarcoAcceso titulo="Jugador nuevo" foro="personaje" alVolver={() => { setError(null); setPaso("nombre"); }}>
        <div className="ent-cuerpo">
          <p className="ent-nombre">{nombreLimpio(nombre)}</p>
          <p className="ent-texto">Tu nombre es tu llave: para volver a entrar desde otro celular solo escribe <b>{nombreLimpio(nombre)}</b>. Tus puntos, monedas y personaje se guardan.</p>
          <Casilla valor={mayor} alCambiar={setMayor}>Soy mayor de 18 y acepto jugar con respeto: nadie está obligado a tomar ni a cumplir un reto.</Casilla>
          {error && <Fallo>{error}</Fallo>}
          <Accion texto="Crear y elegir personaje" ocupado={ocupado === "crear"} onClick={() => void crear()} />
        </div>
    </MarcoAcceso>
  );
  return (
    <MarcoAcceso titulo="Entra a jugar" foro="jugar" alVolver={lista.length ? () => { setError(null); setPaso("lista"); } : alVolver}>
        <form onSubmit={e => void buscar(e)} className="ent-cuerpo">
          <p className="ent-texto">Escribe tu nombre. Si ya jugaste antes, usa el mismo y entras con todo lo tuyo.</p>
          <CampoIcono etiqueta="Tu nombre" icono="usuario" value={nombre} maxLength={20} onChange={e => setNombre(e.target.value)} autoComplete="nickname" autoFocus required />
          {error && <Fallo>{error}</Fallo>}
          <Accion texto="¡Entrar!" ocupado={ocupado === "buscar"} onClick={() => void buscar()} />
          <button type="submit" hidden />
          <button type="button" className="ent-enlace" onClick={alClasico}>Entrar con usuario y contraseña</button>
        </form>
    </MarcoAcceso>
  );
}

/** La pared se monta una vez y sigue ahí mientras se pasa de un paso a otro. */
const conPared = (hijo: ReactNode) => <><ForoEntrada />{hijo}</>;
export function Acceso(props: { alVolver?: () => void } = {}) { return conPared(<PasosAcceso {...props} />); }
export function CompletarRegistro() { return conPared(<PasoRegistro />); }
export function SoloMayores() { return conPared(<PasoMenor />); }

function PasosAcceso({ alVolver }: { alVolver?: () => void }) {
  const [tab, setTab] = useState<"entrar" | "crear">("entrar");
  const [invitado, setInvitado] = useState(false), [terminos, setTerminos] = useState(false), [recuperar, setRecuperar] = useState(false);
  const [nick, setNick] = useState(""), [pass, setPass] = useState(""), [nac, setNac] = useState(""), [genero, setGenero] = useState<GeneroUI | "">("");
  const [acepto, setAcepto] = useState(false), [mayor, setMayor] = useState(false), [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  // Con servidor se entra primero solo con el nombre (perfiles); la entrada con contraseña queda a un toque.
  const [clasico, setClasico] = useState(false);

  if (!hayNube) {
    return (
      <MarcoAcceso titulo="Modo de prueba" foro="jugar" alVolver={alVolver}>
          <form onSubmit={e => { e.preventDefault(); entrarDemo(nick); }} className="ent-cuerpo">
            <p className="ent-texto">Sin servidor: todo se queda en este navegador.</p>
            <CampoIcono etiqueta="Tu apodo" icono="usuario" value={nick} maxLength={20} onChange={e => setNick(e.target.value)} autoFocus required />
            <Accion texto="Entrar" onClick={() => entrarDemo(nick)} />
          </form>
      </MarcoAcceso>
    );
  }

  if (!clasico && hayNube) return <QuienJuega alClasico={() => setClasico(true)} alVolver={alVolver} />;
  if (invitado) return <Invitado volver={() => setInvitado(false)} />;
  if (recuperar) return <Recuperar volver={() => setRecuperar(false)} />;
  // Los términos se ven encima del formulario: al volver sigue lo que ya se había llenado.
  if (terminos) return <Terminos alVolver={() => setTerminos(false)} />;
  const verTerminos = (e: { preventDefault: () => void }) => { e.preventDefault(); setTerminos(true); };

  const enviar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (ocupado) return;
    setError(null);
    if (tab === "crear" && esNickInvitado(nick)) { setError("Ese apodo no se puede usar. Prueba con otro."); return; }
    if (!nickValido(nick) || !passValida(pass)) { setError("Apodo de 3 a 20 letras, números o guion bajo. Contraseña de 8 o más."); return; }
    if (tab === "crear") {
      if (!nac || !genero) { setError("Falta tu fecha de nacimiento o tu género."); return; }
      if (edadDe(nac) < 18) { setError("ALV es solo para mayores de 18 años."); return; }
      if (!acepto) { setError("Falta aceptar los Términos y Condiciones."); return; }
      if (!mayor) { setError("Falta confirmar que eres mayor de 18 años."); return; }
    }
    setOcupado(true);
    const fallo = tab === "crear" ? await registrar(nick, pass) : await entrar(nick, pass);
    if (!fallo && tab === "crear" && genero) await guardarRegistro(nac, generoServidor(genero));
    setOcupado(false);
    if (fallo) { setError(tab === "crear" ? "No se pudo crear. Puede que ese apodo ya exista." : "Apodo o contraseña incorrectos."); return; }
    if (tab === "crear") await irAPersonalizarSiNueva();
    await refrescarSesion();
  };

  const cambiar = (t: "entrar" | "crear") => { setTab(t); setError(null); };
  return (
    <MarcoAcceso foro="ajustes" alVolver={alVolver} alta={tab === "crear"}
      titulo={<SubPestanas etiqueta="Acceso" opciones={[{ id: "entrar", texto: "Iniciar sesión" }, { id: "crear", texto: "Registrarse" }]} valor={tab} alElegir={cambiar} />}>
        <form onSubmit={e => void enviar(e)} className="ent-cuerpo">
          <CampoIcono etiqueta="Usuario" icono="usuario" value={nick} onChange={e => setNick(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required />
          <CampoClave nueva={tab === "crear"} value={pass} onChange={e => setPass(e.target.value)} maxLength={72} required />
          {tab === "crear" && <>
            <DatosEdad nac={nac} setNac={setNac} genero={genero} setGenero={setGenero} />
            <Casilla valor={acepto} alCambiar={setAcepto}>Acepto los <button type="button" className="a-enlace" onClick={verTerminos}>Términos y Condiciones</button> y <button type="button" className="a-enlace" onClick={verTerminos}>Política de Privacidad</button></Casilla>
            <Casilla valor={mayor} alCambiar={setMayor}>Confirmo que soy mayor de 18 años y jugaré con respeto.</Casilla>
          </>}
          {error && <Fallo>{error}</Fallo>}
          <Accion texto={tab === "crear" ? "Registrarme" : "Entrar"} ocupado={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          {tab === "entrar" && <p className="ent-texto">¿Olvidaste tu contraseña? <button type="button" className="a-enlace" onClick={() => setRecuperar(true)}>Tengo código de recuperación</button> o pídele a Elías que te ponga una nueva.</p>}
          {hayNube ? <button type="button" className="ent-enlace" onClick={() => setClasico(false)}>Entrar solo con tu nombre</button>
            : <button type="button" className="ent-enlace" onClick={() => setInvitado(true)}>Entrar sin cuenta (te damos usuario y contraseña)</button>}
        </form>
    </MarcoAcceso>
  );
}

/** La cuenta existe pero no tiene fecha de nacimiento: se pide antes de entrar. */
function PasoRegistro() {
  const [nac, setNac] = useState(""), [genero, setGenero] = useState<GeneroUI | "">(""), [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  const guardar = async () => {
    if (!nac || !genero) { setError("Falta tu fecha de nacimiento o tu género."); return; }
    setOcupado(true);
    const r = await guardarRegistro(nac, generoServidor(genero));
    setOcupado(false);
    if (r === null) { setError("No se pudo guardar. Revisa la fecha."); return; }
    await refrescarSesion();
  };
  return (
    <MarcoAcceso titulo="Un dato antes de jugar" foro="ajustes" alta><div className="ent-cuerpo">
        <p className="ent-texto">La fecha se guarda una sola vez y nadie más la ve.</p>
        <DatosEdad nac={nac} setNac={setNac} genero={genero} setGenero={setGenero} />
        {error && <Fallo>{error}</Fallo>}
        <Accion texto="Guardar y entrar" ocupado={ocupado} onClick={() => void guardar()} />
        <button type="button" className="ent-enlace" onClick={() => void salir().then(refrescarSesion)}>Salir de la cuenta</button>
      </div>
    </MarcoAcceso>
  );
}

/** Cuenta con fecha de menor de edad: no entra. Solo un administrador puede corregir la fecha. */
function PasoMenor() {
  const s = useSesion();
  return (
    <MarcoAcceso titulo="Solo mayores de 18" foro="ajustes"><div className="ent-cuerpo">
        <p className="ent-texto">{s.nombre}, tu fecha de nacimiento dice que eres menor de edad y ALV es solo para adultos. Si la fecha está mal, pídele a Elías que la corrija.</p>
        <Accion b="o" texto="Salir de la cuenta" onClick={() => void salir().then(refrescarSesion)} />
      </div>
    </MarcoAcceso>
  );
}
