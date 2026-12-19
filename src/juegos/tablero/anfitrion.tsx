// ALV Tablero: lo que decide el anfitrión (o quien lleva la partida) desde su celular. «Lo cumplió» en la casilla social,
// «Tirar por él» si alguien lleva 60 s sin jugar, y el minijuego de cada ronda: abrirlo en ALV PARTY o saltarlo. Al volver
// del minijuego, su podio (guardado en este aparato por la página del minijuego) se manda una sola vez al motor.
import { useEffect, useRef, useState } from "react";
import { MAX_JUGADORES_PARTY, salaParty, type AvisoParty, type IdMini } from "../../content/party";
import { ESPERA_TIRAR_POR, enTurno } from "../../engine/tablero/tablero";
import { borrarRegreso, leerRegreso, podioAJugadores } from "../../personajes/minijuegos/regresoTablero";
import { CargaParty, avisarParty } from "../../pantallas/party/CargaParty";
import type { Publico } from "../general/texto";

type Control = (partida: string, que: string, extra?: Record<string, unknown>) => Promise<unknown>;

/** Al volver del minijuego: manda el podio guardado (si es de esta partida y de la ronda en juego) y lo borra. */
export function useRegresoMinijuego(v: Publico | null, pid: string, mando: boolean, control: Control) {
  const t = v?.tablero;
  const enviado = useRef("");
  const ronda = t?.ronda ?? 0, enMini = t?.etapa.e === "minijuego" && t.etapa.mini !== "reloj";
  useEffect(() => {
    if (!mando || !pid || !enMini) return;
    const r = leerRegreso(localStorage, pid);
    if (!r) return;
    borrarRegreso(localStorage, pid);
    const clave = `${pid}:${r.ronda}`;
    if (r.ronda !== ronda || enviado.current === clave) return; // de otra ronda: el motor también lo rechazaría
    enviado.current = clave;
    const podio = podioAJugadores(r, v!.jugadores.map(j => ({ id: j.id, cuenta: j.id, nombre: j.nombre })));
    void control(pid, "tablero-mj-podio", { ronda, podio });
  }, [mando, pid, enMini, ronda]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function ControlesTablero({ v, pid, salaId, codigo, conPantalla, nombre, figura, control }: {
  v: Publico; pid: string; salaId: string; codigo: string; conPantalla: boolean; nombre: string; figura?: unknown; control: Control;
}) {
  const t = v.tablero!, et = t.etapa;
  const [carga, setCarga] = useState<AvisoParty | null>(null);
  // «Tirar por él»: a los 60 s de que alguien tenga que jugar sin hacerlo.
  const clave = JSON.stringify(et) + t.turno + t.ronda;
  const [tarde, setTarde] = useState(false);
  useEffect(() => { setTarde(false); const k = setTimeout(() => setTarde(true), ESPERA_TIRAR_POR); return () => clearTimeout(k); }, [clave]);
  if (et.e === "final") return null;
  const abrirMini = (mini: IdMini) => {
    const a: AvisoParty = { juego: mini, ambiente: "noche", sala: salaParty(), jugadores: Math.min(MAX_JUGADORES_PARTY, v.jugadores.length), tablero: { partida: pid, ronda: t.ronda, codigo } };
    avisarParty(salaId, a);
    setCarga(a);
  };
  return <>
    {et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente" && <button type="button" className="pt-momento" onClick={() => void control(pid, "tablero-cumplio")}>Lo cumplió (+5)</button>}
    {et.e === "minijuego" && et.mini !== "reloj" && <>
      <button type="button" className="pt-momento" onClick={() => abrirMini(et.mini as IdMini)}>Abrir minijuego</button>
      <button type="button" className="pt-momento sec" onClick={() => void control(pid, "tablero-mj-saltar", { ronda: t.ronda })}>Saltar (+2 a todos)</button>
    </>}
    {tarde && et.e !== "minijuego" && <button type="button" className="pt-momento sec" onClick={() => void control(pid, "tablero-tirar-por")}>Jugar por {v.jugadores.find(j => j.id === enTurno(t))?.nombre ?? "él"}</button>}
    {carga && <CargaParty aviso={carga} rol={conPantalla ? "mando" : "tv"} nombre={nombre} figura={figura} alCancelar={() => setCarga(null)} />}
  </>;
}
