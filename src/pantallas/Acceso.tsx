// Pantalla de carga, acceso y registro. ALV es solo para mayores de 18 (D1): la fecha la valida el servidor.
import { useEffect, useState, type CSSProperties, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Boton, Icono } from "../ds";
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
import type { FiguraV2 } from "../content/personaje";
import { MedallonNivel } from "./medallon/MedallonNivel";

export { edadDe, fechaDeTexto, formatoFecha };

/**
 * Tres opciones: Mujer, Hombre y «Prefiero no decirlo», que se guarda como «otro» (el servidor acepta hombre, mujer u otro).
 * En ALVersus quien prefirió no decirlo va al bando con menos gente y el anfitrión lo puede cambiar (app/bandos.ts).
 */
type GeneroUI = Genero | "nodice";
const GENEROS: [GeneroUI, string][] = [["mujer", "Mujer"], ["hombre", "Hombre"], ["nodice", "Prefiero no decirlo"]];
const generoServidor = (g: GeneroUI): Genero => (g === "nodice" ? "otro" : g);

// ---------- Piezas de las pantallas de acceso (estilo tarjeta clara sobre la ciudad del cartel) ----------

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

const ARTE_ACCESO = { "--arte-g": urlArte("azotea-pedestal-noche-1920.webp"), "--arte-c": urlArte("azotea-pedestal-noche-1100.webp") } as CSSProperties;
function FondoAcceso() { return <div className="d-bg a-fondo-acceso" aria-hidden="true" style={ARTE_ACCESO} />; }

/** Pantalla de acceso: botón de regresar (si hay a dónde), logo, lo que va bajo el logo y la tarjeta. */
function MarcoAcceso({ alVolver, bajoLogo, children }: { alVolver?: () => void; bajoLogo?: ReactNode; children: ReactNode }) {
  return (
    <Marco clase="a-centro a-acceso" fondo={<FondoAcceso />}>
      {alVolver && <button type="button" className="a-volver" onClick={alVolver} aria-label="Regresar"><Icono id="back" /></button>}
      <LogoALV tamano="medio" ruleta={false} className="a-acceso-logo" />
      {bajoLogo}
      {children}
    </Marco>
  );
}

/** Tarjeta clara con pestañas de carpeta arriba (o un solo título). */
function Tarjeta({ pestanas, activa, onCambio, children }: { pestanas: { id: string; texto: string }[]; activa: string; onCambio?: (id: string) => void; children: ReactNode }) {
  return (
    <section className="a-tarjeta">
      <div className={"a-tarjeta-tabs" + (pestanas.length === 1 ? " a-una" : "")} role="tablist" aria-label="Acceso">
        {pestanas.map(p => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === activa} className={p.id === activa ? "on" : ""} onClick={() => onCambio?.(p.id)}>{p.texto}</button>
        ))}
      </div>
      <div className="a-tarjeta-cuerpo">{children}</div>
    </section>
  );
}

// Fondo de la pantalla de carga: la reunión en el patio (Elías, 28 nov). El cartel de antes sigue en la pantalla de acceso.
const ARTE_INICIO = { "--arte-g": urlArte("fondo-carga-1920.webp"), "--arte-c": urlArte("fondo-carga-1100.webp"), "--arte-d": urlArte("fondo-carga-difuso.webp"),
  // Versión vertical para celular (Elías, 28 nov).
  "--arte-m": urlArte("fondo-carga-movil.webp"), "--arte-md": urlArte("fondo-carga-movil-difuso.webp") } as CSSProperties;
/** Tiempo mínimo de la barra antes de «Presiona para iniciar» (la ruleta sigue girando mientras). */
const CARGA_MS = 3000;

/**
 * Pantalla de inicio (carga y portada en una): cartel ilustrado con figuras fijas personalizadas (imagen, no 3D en vivo)
 * y el logo con su ruleta de títulos. Mientras `listo` es falso corre la barra; después aparece «Presiona para iniciar».
 * Es un solo componente para que la ruleta no se reinicie al pasar de cargar a la portada.
 */
function PantallaInicio({ listo, texto, onIniciar }: { listo: boolean; texto: string; onIniciar?: () => void }) {
  return (
    <Marco clase="a-inicio" fondo={<div className="d-bg a-fondo-inicio" aria-hidden="true" style={ARTE_INICIO} />}>
      <div className="a-inicio-caja">
        <div className="a-inicio-logo"><LogoALV /></div>
        <div className="a-inicio-hueco" aria-hidden="true" />
        <div className="a-inicio-lluvia" aria-hidden="true" />
        <div className="a-inicio-pie">
          {listo && onIniciar
            ? <Boton color="amarillo" principal mando="x" className="a-inicio-boton" texto="Presiona para iniciar" sub="Un juego para jugar con tus amigos" icono="play" onClick={() => { sonar("clic"); onIniciar(); }} />
            : <><div className="a-barra a-inicio-barra" aria-hidden="true"><i /></div><p className="a-inicio-estado" role="status">{texto}</p></>}
          <small className="a-inicio-legal">© 2026 ALV · Solo para mayores de 18</small>
        </div>
      </div>
    </Marco>
  );
}

/** Carga: mientras se lee la sesión (con sesión ya abierta pasa directo al HUB). */
export function Carga({ texto = "Entrando…" }: { texto?: string }) {
  return <PantallaInicio listo={false} texto={texto} />;
}

/**
 * Inicio: se ve en CADA carga o recarga de ALV (App la quita al terminar). Primero la barra (mínimo CARGA_MS y hasta
 * saber si hay sesión); luego «Presiona para iniciar»: con sesión lleva al HUB, sin sesión a crear cuenta o entrar.
 */
export function Inicio({ fase, alTerminar }: { fase: Fase; alTerminar: () => void }) {
  const [tiempo, setTiempo] = useState(false), [acceso, setAcceso] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTiempo(true), CARGA_MS); return () => clearTimeout(t); }, []);
  // Mientras se ve la pantalla de carga suena su pista (al primer toque: antes el navegador no deja).
  useEffect(() => { pantallaDeCarga(true); return () => pantallaDeCarga(false); }, []);
  // Entró o creó cuenta desde Acceso: se quita el inicio y manda la ruta (Acceso ya lleva a Personalizar si es nueva).
  useEffect(() => { if (acceso && fase !== "fuera" && fase !== "cargando") alTerminar(); }, [acceso, fase, alTerminar]);
  if (acceso && fase === "fuera") return <Acceso alVolver={() => setAcceso(false)} />;
  const iniciar = () => { if (fase === "fuera") setAcceso(true); else { ir("inicio"); alTerminar(); } };
  return <PantallaInicio listo={tiempo && fase !== "cargando"} texto={fase === "cargando" ? "Entrando…" : "Cargando…"} onIniciar={iniciar} />;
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
        <div className="a-generos" role="radiogroup" aria-label="Género">
          {GENEROS.map(([g, t]) => <button key={g} type="button" role="radio" aria-checked={genero === g} className={"a-pildora" + (genero === g ? " on" : "")} onClick={() => setGenero(g)}>{t}</button>)}
        </div>
      </div>
    </>
  );
}

/** Términos y Condiciones y Política de Privacidad, con los créditos de Elías arriba. Fondo del cartel difuminado. */
function Terminos({ alVolver }: { alVolver: () => void }) {
  useEffect(() => { document.querySelector(".a-acceso .a-scroll")?.scrollTo({ top: 0 }); }, []);
  return (
    <MarcoAcceso alVolver={alVolver}>
      <Tarjeta pestanas={[{ id: "terminos", texto: "Términos y Privacidad" }]} activa="terminos">
        <article className="a-terminos">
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
          <Boton color="amarillo" className="a-tarjeta-boton" texto="Entendido" icono="back" onClick={alVolver} />
        </article>
      </Tarjeta>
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
    <MarcoAcceso>
      <Tarjeta pestanas={[{ id: "datos", texto: "Tu acceso" }]} activa="datos">
        <div className="a-pila">
          <p className="a-suave"><b>Toma foto o anótalo. Solo se ve esta vez.</b> Con esto entras desde cualquier celular y no pierdes lo que ganes.</p>
          <dl className="a-acceso">
            <div><dt>Usuario</dt><dd>{datos.usuario}</dd></div>
            <div><dt>Contraseña</dt><dd>{datos.clave}</dd></div>
            <div><dt>Código de recuperación</dt><dd>{codigoLegible(datos.codigo)}</dd></div>
          </dl>
          <p className="a-suave">Puedes cambiar tu usuario y tu contraseña en Configuración, Cuenta. Si olvidas la contraseña, el código te deja poner una nueva.</p>
          <label className="a-check"><input type="checkbox" checked={guardado} onChange={e => setGuardado(e.target.checked)} /><span>Ya lo guardé</span></label>
          <Boton color="amarillo" texto="Entrar" icono="play" cargando={ocupado} desactivado={!guardado} onClick={() => void seguir()} />
        </div>
      </Tarjeta>
    </MarcoAcceso>
  );
  return (
    <MarcoAcceso alVolver={volver}>
      <Tarjeta pestanas={[{ id: "prueba", texto: "Entrar sin cuenta" }]} activa="prueba">
        <form onSubmit={e => void enviar(e)} className="a-pila">
          <p className="a-suave">Solo escribe tu apodo. Te damos un usuario y una contraseña para que no pierdas lo que ganes.</p>
          <CampoIcono etiqueta="Tu apodo" icono="usuario" value={apodo} maxLength={20} onChange={e => setApodo(e.target.value)} autoComplete="off" autoFocus required />
          <label className="a-check"><input type="checkbox" checked={mayor} onChange={e => setMayor(e.target.checked)} /><span>Soy mayor de 18 y acepto jugar con respeto: nadie está obligado a tomar ni a cumplir un reto.</span></label>
          {error && <p className="a-error" role="alert">{error}</p>}
          <Boton color="amarillo" texto="Entrar" icono="play" cargando={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          <button type="button" className="a-tarjeta-pie" onClick={volver}>Tengo cuenta o quiero crear una</button>
        </form>
      </Tarjeta>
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
    <MarcoAcceso alVolver={volver}>
      <Tarjeta pestanas={[{ id: "recuperar", texto: "Recuperar acceso" }]} activa="recuperar">
        {hecho ? <div className="a-pila">
          <p className="a-suave">Listo: tu contraseña cambió. Entra con tu usuario y la contraseña nueva.</p>
          <Boton color="amarillo" texto="Ir a iniciar sesión" icono="play" onClick={volver} />
        </div> : <form onSubmit={e => void enviar(e)} className="a-pila">
          <p className="a-suave">Para cuentas UsuarioN (entrar sin cuenta o personaje del lobby): usa el código de recuperación que se mostró al crearla.</p>
          <CampoIcono etiqueta="Usuario" icono="usuario" value={usuario} onChange={e => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required autoFocus />
          <CampoIcono etiqueta="Código de recuperación" icono="candado" ver value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} placeholder="XXXX-XXXX-XXXX" required />
          <CampoClave nueva value={clave} onChange={e => setClave(e.target.value)} maxLength={72} required />
          {error && <p className="a-error" role="alert">{error}</p>}
          <Boton color="amarillo" texto="Poner contraseña nueva" icono="play" cargando={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          <button type="button" className="a-tarjeta-pie" onClick={volver}>Volver a iniciar sesión</button>
        </form>}
      </Tarjeta>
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
    if (r === "no-existe") { olvidarPerfil(p.slug); setLista(leerGuardados()); setError(`El perfil «${p.nombre}» ya no existe. Créalo de nuevo con «Jugador nuevo».`); return; }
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
    <MarcoAcceso alVolver={alVolver}>
      <section className="qj" aria-labelledby="qj-t">
        <h1 id="qj-t" className="qj-titulo dsp">¿Quién va a jugar?</h1>
        <ul className="qj-perfiles">
          {lista.map(p => (
            <li key={p.slug}>
              <button type="button" className="qj-perfil" onClick={() => void elegir(p)} disabled={!!ocupado && ocupado !== p.slug} aria-label={`Entrar como ${p.nombre}`}>
                <MedallonNivel id={p.slug} figura={p.figura ?? null} tamano="clamp(84px, 24vw, 120px)" />
                <span className="qj-nombre dsp">{ocupado === p.slug ? "Entrando…" : p.nombre}</span>
              </button>
              {editar && <button type="button" className="qj-quitar" onClick={() => { olvidarPerfil(p.slug); const l = leerGuardados(); setLista(l); if (!l.length) { setEditar(false); setPaso("nombre"); } }} aria-label={`Quitar a ${p.nombre} de este aparato`}>✕</button>}
            </li>
          ))}
          <li><button type="button" className="qj-perfil qj-mas" onClick={nuevo} disabled={!!ocupado}><span className="qj-cruz" aria-hidden="true">+</span><span className="qj-nombre dsp">Jugador nuevo</span></button></li>
        </ul>
        {error && <p className="a-error" role="alert">{error}</p>}
        <div className="qj-pie">
          <button type="button" className="a-plano" onClick={() => setEditar(v => !v)}>{editar ? "Listo" : "Quitar perfiles de este aparato"}</button>
          <button type="button" className="a-plano" onClick={alClasico}>Entrar con usuario y contraseña</button>
        </div>
      </section>
    </MarcoAcceso>
  );
  if (paso === "eresTu" && tu) return (
    <MarcoAcceso>
      <Tarjeta pestanas={[{ id: "tu", texto: "¿Eres tú?" }]} activa="tu">
        <div className="a-pila qj-tu">
          <MedallonNivel id={tu.slug} figura={tu.figura} tamano="clamp(110px, 32vw, 150px)" />
          <p className="qj-nombre-grande dsp">{tu.nombre}</p>
          <p className="a-suave">Ya hay un jugador con este nombre. Si eres tú, entra; si no, usa otro nombre.</p>
          <Boton color="amarillo" texto="¡Sí, soy yo!" icono="play" cargando={ocupado === "si"} onClick={() => { setOcupado("si"); void listo(tu); }} />
          <button type="button" className="a-tarjeta-pie" onClick={() => void noSoyYo()} disabled={!!ocupado}>No, soy otra persona</button>
        </div>
      </Tarjeta>
    </MarcoAcceso>
  );
  if (paso === "nuevo") return (
    <MarcoAcceso alVolver={() => { setError(null); setPaso("nombre"); }}>
      <Tarjeta pestanas={[{ id: "nuevo", texto: "Jugador nuevo" }]} activa="nuevo">
        <div className="a-pila">
          <p className="qj-nombre-grande dsp">{nombreLimpio(nombre)}</p>
          <p className="a-suave">Tu nombre es tu llave: para volver a entrar desde otro celular solo escribe <b>{nombreLimpio(nombre)}</b>. Tus puntos, monedas y personaje se guardan.</p>
          <label className="a-check"><input type="checkbox" checked={mayor} onChange={e => setMayor(e.target.checked)} /><span>Soy mayor de 18 y acepto jugar con respeto: nadie está obligado a tomar ni a cumplir un reto.</span></label>
          {error && <p className="a-error" role="alert">{error}</p>}
          <Boton color="amarillo" texto="Crear y elegir personaje" icono="play" cargando={ocupado === "crear"} onClick={() => void crear()} />
        </div>
      </Tarjeta>
    </MarcoAcceso>
  );
  return (
    <MarcoAcceso alVolver={lista.length ? () => { setError(null); setPaso("lista"); } : alVolver}>
      <Tarjeta pestanas={[{ id: "nombre", texto: "Entra a jugar" }]} activa="nombre">
        <form onSubmit={e => void buscar(e)} className="a-pila">
          <p className="a-suave">Escribe tu nombre. Si ya jugaste antes, usa el mismo y entras con todo lo tuyo.</p>
          <CampoIcono etiqueta="Tu nombre" icono="usuario" value={nombre} maxLength={20} onChange={e => setNombre(e.target.value)} autoComplete="nickname" autoFocus required />
          {error && <p className="a-error" role="alert">{error}</p>}
          <Boton color="amarillo" texto="¡Entrar!" icono="play" cargando={ocupado === "buscar"} onClick={() => void buscar()} />
          <button type="submit" hidden />
          <button type="button" className="a-tarjeta-pie" onClick={alClasico}>Entrar con usuario y contraseña</button>
        </form>
      </Tarjeta>
    </MarcoAcceso>
  );
}

export function Acceso({ alVolver }: { alVolver?: () => void } = {}) {
  const [tab, setTab] = useState<"entrar" | "crear">("entrar");
  const [invitado, setInvitado] = useState(false), [terminos, setTerminos] = useState(false), [recuperar, setRecuperar] = useState(false);
  const [nick, setNick] = useState(""), [pass, setPass] = useState(""), [nac, setNac] = useState(""), [genero, setGenero] = useState<GeneroUI | "">("");
  const [acepto, setAcepto] = useState(false), [mayor, setMayor] = useState(false), [error, setError] = useState<string | null>(null), [ocupado, setOcupado] = useState(false);
  // Con servidor se entra primero solo con el nombre (perfiles); la entrada con contraseña queda a un toque.
  const [clasico, setClasico] = useState(false);

  if (!hayNube) {
    return (
      <MarcoAcceso alVolver={alVolver}>
        <Tarjeta pestanas={[{ id: "demo", texto: "Modo de prueba" }]} activa="demo">
          <form onSubmit={e => { e.preventDefault(); entrarDemo(nick); }} className="a-pila">
            <p className="a-suave">Sin servidor: todo se queda en este navegador.</p>
            <CampoIcono etiqueta="Tu apodo" icono="usuario" value={nick} maxLength={20} onChange={e => setNick(e.target.value)} autoFocus required />
            <Boton color="amarillo" className="a-tarjeta-boton" texto="Entrar" icono="play" onClick={() => entrarDemo(nick)} />
          </form>
        </Tarjeta>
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
    <MarcoAcceso alVolver={alVolver} bajoLogo={tab === "crear" && <button type="button" className="a-bajo-logo" onClick={() => cambiar("entrar")}>¿Ya tienes cuenta? <b>Inicia sesión</b></button>}>
      <Tarjeta activa={tab} onCambio={t => cambiar(t as "entrar" | "crear")} pestanas={[{ id: "entrar", texto: "Iniciar sesión" }, { id: "crear", texto: "Registrarse" }]}>
        <form onSubmit={e => void enviar(e)} className="a-pila">
          <CampoIcono etiqueta="Usuario" icono="usuario" value={nick} onChange={e => setNick(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required />
          <CampoClave nueva={tab === "crear"} value={pass} onChange={e => setPass(e.target.value)} maxLength={72} required />
          {tab === "crear" && <>
            <DatosEdad nac={nac} setNac={setNac} genero={genero} setGenero={setGenero} />
            <label className="a-check"><input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} /><span>Acepto los <button type="button" className="a-enlace" onClick={verTerminos}>Términos y Condiciones</button> y <button type="button" className="a-enlace" onClick={verTerminos}>Política de Privacidad</button></span></label>
            <label className="a-check"><input type="checkbox" checked={mayor} onChange={e => setMayor(e.target.checked)} /><span>Confirmo que soy mayor de 18 años y jugaré con respeto.</span></label>
          </>}
          {error && <p className="a-error" role="alert">{error}</p>}
          <Boton color="amarillo" className={"a-tarjeta-boton" + (tab === "crear" ? " a-boton-registro" : "")} texto={tab === "crear" ? "Registrarme" : "Entrar"} icono="play" cargando={ocupado} onClick={() => void enviar()} />
          <button type="submit" hidden />
          {tab === "entrar" && <p className="a-nota">¿Olvidaste tu contraseña? <button type="button" className="a-enlace" onClick={() => setRecuperar(true)}>Tengo código de recuperación</button> o pídele a Elías que te ponga una nueva.</p>}
          <button type="button" className="a-tarjeta-pie" onClick={() => cambiar(tab === "crear" ? "entrar" : "crear")}>
            {tab === "crear" ? <>¿Ya tienes cuenta? <b>Inicia sesión</b></> : <>¿No tienes cuenta? <b>Regístrate</b></>}
          </button>
        </form>
      </Tarjeta>
      {hayNube ? <button type="button" className="a-plano" onClick={() => setClasico(false)}>Entrar solo con tu nombre</button>
        : <button type="button" className="a-plano" onClick={() => setInvitado(true)}>Entrar sin cuenta (te damos usuario y contraseña)</button>}
    </MarcoAcceso>
  );
}

/** La cuenta existe pero no tiene fecha de nacimiento: se pide antes de entrar. */
export function CompletarRegistro() {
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
    <MarcoAcceso>
      <Tarjeta pestanas={[{ id: "dato", texto: "Un dato antes de jugar" }]} activa="dato"><div className="a-pila">
        <p className="a-suave">La fecha se guarda una sola vez y nadie más la ve.</p>
        <DatosEdad nac={nac} setNac={setNac} genero={genero} setGenero={setGenero} />
        {error && <p className="a-error" role="alert">{error}</p>}
        <Boton color="amarillo" texto="Guardar y entrar" icono="play" cargando={ocupado} onClick={() => void guardar()} />
        <button type="button" className="a-tarjeta-pie" onClick={() => void salir().then(refrescarSesion)}>Salir de la cuenta</button>
      </div></Tarjeta>
    </MarcoAcceso>
  );
}

/** Cuenta con fecha de menor de edad: no entra. Solo un administrador puede corregir la fecha. */
export function SoloMayores() {
  const s = useSesion();
  return (
    <MarcoAcceso>
      <Tarjeta pestanas={[{ id: "mayores", texto: "Solo mayores de 18" }]} activa="mayores"><div className="a-pila">
        <p className="a-suave">{s.nombre}, tu fecha de nacimiento dice que eres menor de edad y ALV es solo para adultos. Si la fecha está mal, pídele a Elías que la corrija.</p>
        <Boton color="rojo" texto="Salir de la cuenta" icono="back" onClick={() => void salir().then(refrescarSesion)} />
      </div></Tarjeta>
    </MarcoAcceso>
  );
}
