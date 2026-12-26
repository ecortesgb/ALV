// ALV Tablero: lo que decide el anfitrión (o quien lleva la partida) desde su celular. «Lo cumplió» en la casilla social,
// «Tirar por él» si alguien lleva 60 s sin jugar, y el minijuego de cada ronda: abrirlo en ALV PARTY o saltarlo. Al volver
// del minijuego, su podio (guardado en este aparato por la página del minijuego) se manda una sola vez al motor.
import { BotonMando } from "../../pantallas/azotea/Mando";
import { useEffect, useRef, useState } from "react";
import { MAX_JUGADORES_PARTY, salaParty, type AvisoParty, type IdMini } from "../../content/party";
import { ESPERA_TIRAR_POR, enTurno } from "../../engine/tablero/tablero";
import { borrarRegreso, leerRegreso, podioAJugadores } from "../../personajes/minijuegos/regresoTablero";
import { CargaParty, avisarParty } from "../../pantallas/party/CargaParty";
import type { Publico } from "../general/texto";
import { esperadoTablero, podioManual } from "./logica";

type Control = (partida: string, que: string, extra?: Record<string, unknown>) => Promise<unknown>;

/** Al volver del minijuego: manda el podio guardado (si es de esta partida y de la ronda en juego) y lo borra. */
export function useRegresoMinijuego(v: Publico | null, pid: string, mando: boolean, control: Control) {
  const t = v?.tablero;
  const enviado = useRef("");
  const ronda = t?.ronda ?? 0, enMini = t?.etapa.e === "minijuego" && t.etapa.mini !== "reloj" && t.etapa.mini !== "partida";
  useEffect(() => {
    if (!mando || !pid || !enMini) return;
    const r = leerRegreso(localStorage, pid);
    if (!r) return;
    borrarRegreso(localStorage, pid);
    const clave = `${pid}:${r.ronda}`;
    if (r.ronda !== ronda || enviado.current === clave) return; // de otra ronda: el motor también lo rechazaría
    enviado.current = clave;
    const podio = podioAJugadores(r, v!.jugadores.map(j => ({ id: j.id, cuenta: j.id, nombre: j.nombre })));
    if (podio.length === 0) return; // no se reconoció a nadie: la ronda sigue abierta para poner lugares a mano o saltar
    void control(pid, "tablero-mj-podio", { ronda, podio });
  }, [mando, pid, enMini, ronda]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function ControlesTablero({ v, pid, salaId, codigo, conPantalla, nombre, figura, control, alMando }: { /** Hay una pantalla con mandos: la carga sale allá y este celular vuelve a ser mando. */ alMando?: (a: AvisoParty) => void;
  v: Publico; pid: string; salaId: string; codigo: string; conPantalla: boolean; nombre: string; figura?: unknown; control: Control;
}) {
  const t = v.tablero!, et = t.etapa;
  const [carga, setCarga] = useState<AvisoParty | null>(null);
  // «Tirar por él»: a los 60 s de que alguien tenga que jugar sin hacerlo.
  const clave = JSON.stringify(et) + t.turno + t.ronda + (v.anidada?.ronda ?? "") + (v.anidada ? v.turnoDe ?? "" : "");
  const [tarde, setTarde] = useState(false);
  const [sacar, setSacar] = useState(false);
  const [manual, setManual] = useState<string[] | null>(null);
  useEffect(() => { setTarde(false); setSacar(false); const k = setTimeout(() => setTarde(true), ESPERA_TIRAR_POR); return () => clearTimeout(k); }, [clave]);
  useEffect(() => { setManual(null); }, [t.ronda]);
  const nombreJ = (id: string | null) => v.jugadores.find(j => j.id === id)?.nombre ?? "alguien";
  // Con un juego en curso se espera a quien le falte contestar (o a quien tiene el turno).
  const esperado = v.anidada ? v.esperados.find(j => !v.contestaron.includes(j)) ?? null : esperadoTablero(t);
  const activos = t.orden.filter(j => !t.jugadores[j]?.fuera);
  if (et.e === "final") return null;
  const abrirMini = (mini: IdMini) => {
    const a: AvisoParty = { juego: mini, ambiente: "noche", sala: salaParty(), jugadores: Math.min(MAX_JUGADORES_PARTY, v.jugadores.length), tablero: { partida: pid, ronda: t.ronda, codigo } };
    avisarParty(salaId, a);
    if (alMando) alMando(a); else setCarga(a);
  };
  return <>
    {!sacar && et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente" && <BotonMando b="x" grande className="pt-momento" onClick={() => void control(pid, "tablero-cumplio")}>Lo cumplió (+5)</BotonMando>}
    {et.e === "minijuego" && et.mini !== "reloj" && et.mini !== "partida" && !manual && <>
      <BotonMando b="x" grande className="pt-momento" onClick={() => abrirMini(et.mini as IdMini)}>Abrir minijuego</BotonMando>
      <BotonMando b="c" className="pt-momento sec" onClick={() => setManual([])}>Poner lugares a mano</BotonMando>
      <BotonMando b="c" className="pt-momento sec" onClick={() => void control(pid, "tablero-mj-saltar", { ronda: t.ronda })}>Saltar (+2 a todos)</BotonMando>
    </>}
    {et.e === "minijuego" && manual && <div className="tb-manual" role="group" aria-label="Lugares del minijuego">
      <b>Toca en orden de llegada: 1.º, 2.º, 3.º…</b>
      <div className="tb-manual-fila">{activos.map(j => { const i = manual.indexOf(j); return (
        <button key={j} type="button" className={"tb-manual-j" + (i >= 0 ? " puesto" : "")} disabled={i >= 0} onClick={() => setManual([...manual, j])}>{i >= 0 && <span>{i + 1}.º</span>}{nombreJ(j)}</button>
      ); })}</div>
      <div className="tb-manual-fila">
        <BotonMando b="o" className="pt-momento sec" onClick={() => setManual(manual.length ? manual.slice(0, -1) : null)}>{manual.length ? "Deshacer" : "Volver"}</BotonMando>
        <BotonMando b="x" grande className="pt-momento" disabled={manual.length === 0} onClick={() => void control(pid, "tablero-mj-manual", { ronda: t.ronda, podio: podioManual(manual) })}>Guardar lugares</BotonMando>
      </div>
    </div>}
    {/* «Para el reloj»: si alguien no para, el anfitrión puede saltarlo (como los otros minijuegos) o sacar a quien se fue. */}
    {!sacar && tarde && et.e === "minijuego" && et.mini === "reloj" && <BotonMando b="c" className="pt-momento sec" onClick={() => void control(pid, "tablero-mj-saltar", { ronda: t.ronda })}>Saltar (+2 a todos)</BotonMando>}
    {!sacar && tarde && et.e !== "minijuego" &&<BotonMando b="c" className="pt-momento sec" onClick={() => void control(pid, "tablero-tirar-por")}>Jugar por {nombreJ(enTurno(t))}</BotonMando>}
    {tarde && esperado && !sacar && <BotonMando b="c" className="pt-momento sec" onClick={() => setSacar(true)}>Sacar a {nombreJ(esperado)} de la partida</BotonMando>}
    {sacar && esperado && <div className="tb-manual" role="alertdialog" aria-label="Sacar de la partida">
      <b>¿Sacar a {nombreJ(esperado)}? Ya no juega sus turnos, pero conserva su lugar.</b>
      <div className="tb-manual-fila">
        <BotonMando b="o" className="pt-momento sec" onClick={() => setSacar(false)}>No</BotonMando>
        <BotonMando b="x" grande className="pt-momento" onClick={() => { setSacar(false); void control(pid, "tablero-salio", { jugador: esperado }); }}>Sí, sacarlo</BotonMando>
      </div>
    </div>}
    {carga && <CargaParty aviso={carga} rol={conPantalla ? "mando" : "tv"} soyAnfitrion nombre={nombre} figura={figura} alCancelar={() => setCarga(null)} />}
  </>;
}
