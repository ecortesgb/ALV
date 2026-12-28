// ALV Tablero en el celular: la ciudad arriba y, abajo, lo que me toca hacer (tirar, elegir camino, comprar, elegir
// rival, aceptar un contacto, el duelo o «Para el reloj»). Fuera de mi turno, a quién se espera y cuánto me falta para una
// corona. Solo lee la vista pública y manda jugadas como «contestar»; el motor valida todo.
import { Ico } from "../../ds/Ico";
import { Ficha } from "../../pantallas/azotea/Mando";
import { useEffect, useRef, useState } from "react";
import { colorDe } from "../../app/colorJugador";
import { PRECIOS, PRECIO_CORONA, enTurno, type Objeto } from "../../engine/tablero/tablero";
import { HerramientaCelular, type MiVista } from "../general/celular";
import type { Controlar } from "../navidad/navidad";
import { FranjaTablero } from "./franja";
import { Burbuja } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import { nombreDe, type Publico } from "../general/texto";
import { EscenaCiudad } from "./escena";
import { claveCelular, claveReaccion, msDuelo, msReloj, nombreMini, textoEtapa, vistaDeJuego } from "./logica";
import { FinTablero } from "./tv";
import { IcoTb } from "./Icono";
import "./tablero.css";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;
const NOMBRE_OBJ: Record<Objeto, string> = { "dado-doble": "Dado doble", intercambio: "Intercambio", comodin: "Comodín ALV" };

export function CelularTablero({ v, mi, miembros, mandar, controlar, escenario }: { v: Publico; mi: MiVista; miembros: Miembro[]; mandar: Mandar;
  /** Se pasan tal cual al juego que se esté jugando dentro del tablero. */ controlar?: Controlar; escenario?: boolean }) {
  const t = v.tablero!;
  const yo = mi.yo, x = t.jugadores[yo];
  const ids = v.jugadores.map(j => j.id);
  const nombre = (id?: string) => (id ? nombreDe(v, id) : "alguien");
  const [enviando, setEnviando] = useState(false);
  const [elegir, setElegir] = useState<null | "intercambio">(null);
  const et = t.etapa, mio = enTurno(t) === yo;
  // Al cambiar de etapa (o al pausar y seguir: el motor ignora lo que llega en pausa) se limpia lo que estaba a medias.
  const clave = claveCelular(t, v.pausada);
  useEffect(() => { setEnviando(false); setElegir(null); }, [clave]);
  // El juego de la ronda se ve con sus pantallas de siempre, con la franja del tablero arriba.
  if (v.anidada && (v.anidada.jugadores.some(j => j.id === yo) || controlar)) return <div className="tb-anidada">
    <FranjaTablero v={v} />
    <HerramientaCelular v={vistaDeJuego(v)} mi={mi} miembros={miembros} mandar={mandar} controlar={controlar} escenario={escenario} sinCarga />
  </div>;
  const jugar = (valor: Record<string, unknown>) => { setEnviando(true); return mandar("contestar", { valor }).then(ok => { if (!ok) setEnviando(false); return ok; }); };
  const otros = t.orden.filter(j => j !== yo && !t.jugadores[j]?.fuera);
  const persona = (id: string, onClick: () => void) => (
    <button key={id} type="button" className="tb-persona" onClick={onClick} disabled={enviando}>
      <Burbuja p={{ id, nombre: nombre(id), figura: miembros.find(m => m.id === id)?.figura, color: colorDe(id, ids) }} tamano="3em" conNombre />
    </button>
  );

  if (et.e === "final") return <div className="tb-cel fin"><FinTablero v={v} miembros={miembros} /></div>;

  let cuerpo: React.ReactNode;
  const { titulo, sub } = textoEtapa(t, nombre);
  if (!x) cuerpo = <p className="tb-nota">Estás viendo la partida.</p>;
  else if (v.pausada) cuerpo = <p className="tb-nota">La partida está en pausa. Sigue cuando el anfitrión la reanude.</p>;
  else if (et.e === "tirar" && mio) {
    cuerpo = elegir === "intercambio" ? <>
      <p className="tb-nota">¿Con quién cambias de lugar antes de tirar?</p>
      <div className="tb-personas">{otros.map(o => persona(o, () => jugar({ que: "tirar", objeto: "intercambio", a: o })))}</div>
      <button type="button" className="tb-btn sec" data-b="o" onClick={() => setElegir(null)}><Ficha b="o" />Mejor no</button>
    </> : <>
      <button type="button" className="tb-btn grande" data-b="x" disabled={enviando} onClick={() => jugar({ que: "tirar" })}><Ficha b="x" /><IcoTb n="dado-doble" /> ¡Tira el dado!</button>
      {x.objetos.includes("dado-doble") && <button type="button" className="tb-btn" disabled={enviando} onClick={() => jugar({ que: "tirar", objeto: "dado-doble" })}><IcoTb n="dado-doble" /> Tirar con Dado doble</button>}
      {x.objetos.includes("intercambio") && otros.length > 0 && <button type="button" className="tb-btn" disabled={enviando} onClick={() => setElegir("intercambio")}><IcoTb n="intercambio" /> Usar Intercambio</button>}
    </>;
  } else if (et.e === "moviendo" && mio) {
    if (et.pregunta === "desvio") cuerpo = <div className="tb-dos">
      <button type="button" className="tb-btn" data-b="x" disabled={enviando} onClick={() => jugar({ que: "desvio", i: 0 })}><Ficha b="x" /><Ico id="rayo" /> Camino corto<small>más rápido, más rojas</small></button>
      <button type="button" className="tb-btn oro" data-b="c" disabled={enviando} onClick={() => jugar({ que: "desvio", i: 1 })}><Ficha b="c" /><Ico id="bolsa" /> Camino largo<small>con tienda</small></button>
    </div>;
    else if (et.pregunta === "corona") cuerpo = <div className="tb-dos">
      <button type="button" className="tb-btn oro" data-b="x" disabled={enviando} onClick={() => jugar({ que: "corona", si: true })}><Ficha b="x" /><IcoTb n="corona" /> Comprar ({PRECIO_CORONA})</button>
      <button type="button" className="tb-btn sec" data-b="o" data-firme="" disabled={enviando} onClick={() => jugar({ que: "corona", si: false })}><Ficha b="o" />Ahora no</button>
    </div>;
    else cuerpo = <>
      <div className="tb-tienda">{(Object.keys(PRECIOS) as Objeto[]).map(o => (
        <button key={o} type="button" className="tb-btn" disabled={enviando || x.monedas < PRECIOS[o] || x.objetos.length >= 3} onClick={() => jugar({ que: "tienda", objeto: o })}><IcoTb n={o} grande />{NOMBRE_OBJ[o]}<small><IcoTb n="moneda" /> {PRECIOS[o]}</small></button>
      ))}</div>
      <button type="button" className="tb-btn sec" data-b="o" data-firme="" disabled={enviando} onClick={() => jugar({ que: "tienda" })}><Ficha b="o" />Nada, gracias</button>
    </>;
  } else if (et.e === "casilla" && et.tipo === "social" && et.consentimiento === "pendiente" && et.receptor === yo) {
    cuerpo = <>
      <p className="tb-nota">{enTurno(t) === yo ? "Tu carta tiene contacto con el grupo. ¿Va?" : `La carta de ${nombre(enTurno(t))} tiene contacto contigo. ¿Va?`}</p>
      {v.carta && <p className="tb-carta-cel">{v.carta.texto}</p>}
      <div className="tb-dos">
        <button type="button" className="tb-btn" data-b="x" disabled={enviando} onClick={() => jugar({ que: "consiente", si: true })}><Ficha b="x" />Sí, va</button>
        <button type="button" className="tb-btn sec" data-b="o" data-firme="" disabled={enviando} onClick={() => jugar({ que: "consiente", si: false })}><Ficha b="o" />No, otra sin contacto</button>
      </div>
    </>;
  } else if (et.e === "casilla" && et.tipo === "social" && mio && et.consentimiento !== "pendiente") {
    cuerpo = <>
      {v.carta && <p className="tb-carta-cel">{v.carta.texto}</p>}
      <p className="tb-nota">Cúmplela y el anfitrión toca «Lo cumplió» (+5). Si bebes, lo que tú elijas.</p>
      {x.objetos.includes("comodin") && <button type="button" className="tb-btn sec" disabled={enviando} onClick={() => jugar({ que: "comodin" })}><IcoTb n="comodin" /> Pasar con Comodín ALV</button>}
    </>;
  } else if (et.e === "casilla" && et.tipo === "duelo" && mio && !et.rival) {
    cuerpo = <><p className="tb-nota">¿A quién retas? Cada uno apuesta 5 monedas.</p><div className="tb-personas">{otros.map(o => persona(o, () => jugar({ que: "rival", a: o })))}</div></>;
  } else if (et.e === "casilla" && et.tipo === "duelo" && et.rival && (mio || et.rival === yo) && !(et.tiempos && yo in et.tiempos)) {
    cuerpo = <Reaccion clave={claveReaccion(t) + (v.pausada ? "p" : "")} alTocar={ms => jugar({ que: "duelo", ms })} />;
  } else if (et.e === "minijuego" && et.mini === "reloj" && !(et.tiempos && yo in et.tiempos)) {
    cuerpo = <ParaElReloj clave={clave} alParar={ms => jugar({ que: "reloj", ms })} />;
  } else if (et.e === "minijuego" && et.mini === "partida") {
    cuerpo = <p className="tb-nota">Se está jugando. Mira la pantalla.</p>;
  } else if (et.e === "minijuego" && et.mini !== "reloj") {
    cuerpo = <p className="tb-nota">¡Minijuego! {nombreMini(et.mini)}. Mira la pantalla: el anfitrión lo abre.</p>;
  } else {
    const falta = Math.max(0, PRECIO_CORONA - x.monedas);
    cuerpo = <p className="tb-nota">{falta > 0 ? `Te faltan ${falta} monedas para una corona.` : "¡Ya te alcanza para una corona! Pasa por el puesto."}</p>;
  }

  return (
    <div className="tb-cel">
      {!mi.tele && <EscenaCiudad v={v} miembros={miembros} className="tb-3d tb-3d-cel" />}
      <div className="tb-panel d-pnl">
        <span className="nv-kick">Ronda {Math.min(t.ronda, t.totalRondas)} de {t.totalRondas}{t.dado && <> · <IcoTb n="dado-doble" /> {t.dado.join(" + ")}</>}</span>
        <b className="tb-tit dsp">{titulo}</b>
        {/* En mi turno los botones ya dicen precios y caminos: el subtítulo de la TV sobra. */}
        {sub && !(mio && et.e === "moviendo") && <span className="tb-sub">{sub}</span>}
        {x && <div className="tb-yo"><span><IcoTb n="corona" /> <b>{x.coronas}</b></span><span><IcoTb n="moneda" /> <b>{x.monedas}</b></span>{x.objetos.map((o, i) => <span key={i} className="tb-obj">{NOMBRE_OBJ[o]}</span>)}</div>}
        {cuerpo}
      </div>
    </div>
  );
}

/** Duelo: espera el ¡YA! (de 1.5 a 4 s) y mide cuánto tardas en tocar. Tocar antes cuenta como el más lento. */
function Reaccion({ clave, alTocar }: { clave: string; alTocar: (ms: number) => Promise<boolean> }) {
  const [ya, setYa] = useState(false);
  const desde = useRef(0), listo = useRef(false);
  useEffect(() => {
    setYa(false); listo.current = false;
    const k = setTimeout(() => { desde.current = performance.now(); setYa(true); }, 1500 + Math.random() * 2500);
    return () => clearTimeout(k);
  }, [clave]);
  // Si no se pudo mandar, el botón vuelve a servir (si no, el duelo esperaría para siempre).
  const tocar = () => { if (listo.current) return; listo.current = true; void alTocar(msDuelo(ya, performance.now() - desde.current)).then(ok => { if (!ok) listo.current = false; }); };
  return <button type="button" className={"tb-btn grande tb-reaccion" + (ya ? " ya" : "")} onPointerDown={tocar}>{ya ? "¡YA!" : "Espera…"}</button>;
}

/** «Para el reloj»: el cronómetro se esconde al segundo; detenlo lo más cerca de 5 s. */
function ParaElReloj({ clave, alParar }: { clave: string; alParar: (ms: number) => unknown }) {
  const [desde, setDesde] = useState<number | null>(null);
  const [ahora, setAhora] = useState(0);
  useEffect(() => { setDesde(null); }, [clave]);
  useEffect(() => { if (desde === null) return; const k = setInterval(() => setAhora(performance.now()), 50); return () => clearInterval(k); }, [desde]);
  const visto = desde !== null ? (ahora - desde) / 1000 : 0;
  if (desde === null) return <><p className="tb-nota">Detén el cronómetro lo más cerca de 5 segundos. Al segundo se esconde.</p><button type="button" className="tb-btn grande" onClick={() => { const n = performance.now(); setDesde(n); setAhora(n); }}><Ico id="crono" /> Empezar</button></>;
  return <><p className="tb-reloj dsp">{visto < 1 ? visto.toFixed(1) : "?.?"} s</p><button type="button" className="tb-btn grande oro" onClick={() => alParar(msReloj(performance.now() - desde))}>¡Alto!</button></>;
}
