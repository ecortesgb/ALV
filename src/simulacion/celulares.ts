import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO } from "../content/configurar";
import { crearAzar } from "../engine/azar";
import { filasBot } from "../engine/bot";
import { aAccion, armarArranque, paraPublicar, reconstruir, relojLogico, type FilaAccion } from "../engine/nucleo";
import { aplicar, crearPartida, enCarga, parejasPorDecidir, adminFisico, type EstadoPartida } from "../engine/partida";
import type { Modalidad, OpcionesPartida } from "../engine/types";
import type { EstadoJeopardy } from "../engine/navidad/jeopardy";
import type { EstadoRegalos } from "../engine/navidad/regalos";
import { partir, unir } from "../servicios/trozos";
import { esInvitado } from "../servicios/invitados";

export const bytes = (valor: unknown) => new TextEncoder().encode(JSON.stringify(valor)).length;
export interface Escenario { juego: string; cantidad: number; modalidad: Modalidad }
export const escenarios: Escenario[] = JUEGOS.filter(j => j.motor).flatMap(j => {
  const modos = MODALIDADES_JUEGO[j.id] ?? ["individual"];
  return modos.filter(m => m === "individual" || m === "equipos" || (modos.length === 1 && m === "parejas"))
    .flatMap(modalidad => [...new Set([Math.max(modalidad === "equipos" ? 4 : 2, j.minJugadores), 8, 13, 14])]
      .filter(cantidad => cantidad >= j.minJugadores && cantidad <= j.maxJugadores && (modalidad !== "parejas" || cantidad % 2 === 0))
      .map(cantidad => ({ juego: j.id, cantidad, modalidad })));
});
/** El orden entregado es el orden de llegada; cada lote mezcla celulares con azar reproducible. */
export function simular(caso: Escenario, revisar: (e: EstadoPartida, filas: FilaAccion[]) => void, semilla = 251225, modo: "cuentas" | "cpu" | "inv" = "cuentas", tablero: OpcionesPartida["tablero"] = {}) {
  const az = crearAzar(semilla);
  const jugadores = Array.from({ length: caso.cantidad }, (_, i) => ({
    id: modo === "cuentas" || i === 0 ? `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` : `${modo === "cpu" ? "cpu" : "inv"}-sim${String(i).padStart(7, "0")}`,
    nombre: `Jugador ${i + 1}`,
  }));
  const anfitrion = jugadores[0]!.id, ausente = modo === "cuentas" ? jugadores.at(-1)!.id : "ausente-simulacion";
  const opciones: OpcionesPartida = { modalidad: caso.modalidad, explicar: true, comodines: false,
    grupos: Object.fromEntries(jugadores.map((j, i) => [j.id, i % 2 ? "a" : "b"])),
    tablero: { largo: "corta", social: true, minijuegos: ["bala", "martillazo"], ...tablero },
    impostor: { cantidad: 1, tema: null, nave: true, papeles: true, votos: "secretos" }, aldeanos: { votos: "secretos" } };
  const arranque = armarArranque(jugadores, caso.juego, 3, 1, semilla, opciones);
  if (!arranque) throw new Error(`No arranca ${JSON.stringify(caso)}`);
  let estado: EstadoPartida = { ...crearPartida(JUEGOS.find(j => j.id === caso.juego)!, arranque.cfg, semilla, CONTENIDO, arranque.rondas), control: anfitrion };
  const filas: FilaAccion[] = [];
  let secuencia = 0, pasos = 0;
  const estadisticas = { duplicados: 0, pausas: 0, invalidos: 0, suplantaciones: 0, lotesMezclados: 0 };
  let abusoProbado = false;
  const nueva = (jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>): FilaAccion => ({ id: `simulacion-${++secuencia}`, jugador, tipo, datos, creada: "2026-12-25T00:00:00.000Z" });
  const guardar = (fila: FilaAccion) => {
    const trozos = partir(fila.id, fila.datos).map(t => ({ ...fila, ...t }));
    for (const t of trozos) {
      if (bytes(t) > 2000 || t.id.length < 8 || t.id.length > 64) throw new Error(`Fila fuera de límite: ${bytes(t)} bytes`);
    }
    filas.push(...trozos);
    return unir(trozos)[0]!;
  };
  guardar(nueva(anfitrion, "control", { que: "arranque", ...arranque }));
  const entregar = (fila: FilaAccion) => {
    const f = guardar(fila), accion = aAccion(f, [anfitrion]);
    if (accion) estado = aplicar(estado, accion, CONTENIDO);
    revisar(estado, filas);
  };
  const mandar = (jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>) => {
    const invitado = modo !== "cuentas" && esInvitado(jugador);
    const f = invitado
      ? nueva(anfitrion, "control", { que: "por", jugador, tipo, datos })
      : nueva(jugador, tipo, datos);
    entregar(f);
    // Reintento de la misma fila, no una segunda intención del jugador.
    if (az.siguiente() < 0.3) { estadisticas.duplicados++; const anterior = estado; entregar(f); if (estado !== anterior) throw new Error("Repetición aplicada dos veces"); }
  };
  const control = (que: string, datos: Record<string, unknown> = {}) => mandar(anfitrion, "control", { que, ...datos });
  revisar(estado, filas);
  while (estado.fase !== "terminada") {
    if (++pasos > 1600) throw new Error(`Sin salida ${caso.juego}/${caso.cantidad}: ${estado.fase}, ${estado.naveEtapa}, ronda ${estado.ronda}, ${JSON.stringify(estado.tablero?.etapa)}`);
    if (enCarga(estado)) { control("comenzar"); continue; }
    if (pasos === 2) {
      for (const que of ["pausar", "reanudar", "saltar", "seguir-sin", "terminar", "siguiente", "discutir", "navidad-tirar", "tablero-cumplio"]) {
        const f = nueva(jugadores[1]!.id, "control", { que });
        if (aAccion(f, [anfitrion]) !== null) throw new Error(`Control ajeno aceptado: ${que}`);
        entregar(f);
      }
      estadisticas.pausas++; control("pausar");
      if (!estado.pausada) throw new Error("La pausa no se aplicó");
      for (const f of filasBot({ ...estado, pausada: false }, jugadores.map(j => j.id).filter(j => j !== ausente), az).filter(f => f.tipo !== "carta")) {
        const anterior = estado; mandar(f.jugador, f.tipo, f.datos);
        if (estado !== anterior) throw new Error("Respuesta aceptada durante pausa");
      }
      const durantePausa = estado;
      if (estado.motor === "regalos") control("navidad-tirar");
      if (estado.motor === "jeopardy") control("navidad-elegir", { casilla: 0 });
      if (estado.motor === "tablero") control("tablero-tirar-por");
      if (estado !== durantePausa) throw new Error("Control de juego aceptado durante pausa");
      control("reanudar");
      if (estado.pausada) throw new Error("No se reanudó");
      const invalida = nueva(anfitrion, "contestar", { jugador: ausente, valor: { invalido: true, objetivo: "no-existe" } });
      const traducida = aAccion(invalida, [anfitrion]);
      if (traducida?.tipo !== "contestar" || traducida.jugador !== anfitrion) throw new Error("Suplantación por datos.jugador");
      const previoInvalido = estado;
      entregar(invalida);
      estadisticas.invalidos++; estadisticas.suplantaciones++;
      if (estado !== previoInvalido) throw new Error("Datos inválidos aceptados tras reanudar");

    }
    if (estado.fase === "revelada") { control("siguiente"); continue; }
    if (estado.naveEtapa === "papeles") {
      for (const j of jugadores.filter(j => j.id !== ausente)) mandar(j.id, "carta", { que: "visto" });
      control("discutir"); continue;
    }
    if (estado.naveEtapa === "discusion") { control("discutir"); continue; }
    if (estado.motor === "regalos") {
      const t = estado.navidad as EstadoRegalos;
      if (t.etapa === "final") control("siguiente");
      else if (t.etapa === "tirar") control("navidad-tirar");
      else control("navidad-tomar", { regalo: t.regalos.find(r => r.de !== t.activo)!.id });
      continue;
    }
    if (estado.motor === "jeopardy") {
      const t = estado.navidad as EstadoJeopardy;
      if (t.etapa.e === "final") control("siguiente");
      else if (t.etapa.e === "elegir") control("navidad-elegir", { casilla: t.casillas.findIndex(c => !c.usada) });
      else if (t.etapa.e === "visto") control("navidad-seguir");
      else control("navidad-nadie");
      continue;
    }
    if (estado.motor === "tablero" && !estado.partida) {
      const t = estado.tablero!, et = t.etapa;
      if (et.e === "final") { control("siguiente"); continue; }
      if (et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente") { control("tablero-cumplio"); continue; }
      if (et.e === "minijuego" && et.mini !== "reloj") { control("tablero-mj-podio", { ronda: t.ronda, podio: az.mezclar(jugadores).map((j, i) => ({ jugador: j.id, lugar: i + 1 })) }); continue; }
    }
    for (const pareja of parejasPorDecidir(estado)) mandar(anfitrion, "contestar", { valor: { decide: pareja, coinciden: true } });
    if ((estado.partida ?? estado).motor === "fisico") {
      const anterior = estado;
      mandar(adminFisico(estado.partida ?? estado), "contestar", { valor: { puntos: { jugador: anfitrion, delta: 1 } } });
      if (estado === anterior) throw new Error("El administrador no pudo dar puntos");
    }
    if (!abusoProbado) {
      const candidatos = filasBot(estado, jugadores.map(j => j.id).filter(j => j !== ausente), az).filter(f => f.tipo === "contestar");
      const candidato = candidatos[0];
      if (candidato) {
        abusoProbado = true;
        const anterior = estado;
        mandar(candidato.jugador, "contestar", { valor: { invalido: true, objetivo: "no-existe" } });
        estadisticas.invalidos++;
        if (estado !== anterior) throw new Error("Datos inválidos aceptados en etapa activa");
        const respuestaVictima = JSON.stringify(estado.respuestas[ausente]);
        const f = nueva(candidato.jugador, "contestar", { ...candidato.datos, jugador: ausente });
        const a = aAccion(f, [anfitrion]);
        if (a?.tipo !== "contestar" || a.jugador !== candidato.jugador) throw new Error("Suplantación por datos.jugador");
        entregar(f); estadisticas.suplantaciones++;
        if (JSON.stringify(estado.respuestas[ausente]) !== respuestaVictima) throw new Error("Se respondió por la víctima");
      }
    }
    const antes = estado;
    estadisticas.lotesMezclados++;
    for (const f of az.mezclar(filasBot(estado, jugadores.map(j => j.id).filter(j => j !== ausente), az))) mandar(f.jugador, f.tipo, f.datos);
    if (relojLogico(estado).listos) control("revelar");
    else if (estado.fase === "contestando") {
      const previo = estado;
      control("seguir-sin");
      if (estado === previo && (estado === antes || estado.motor !== "tablero")) control("saltar");
      if (estado === antes && estado.motor === "tablero") control("tablero-tirar-por");
    }
  }
  return { estado, filas, reconstruida: reconstruir(unir(filas.filter((f, i, lista) => lista.findIndex(x => x.id === f.id) === i)), anfitrion), pasos, estadisticas, ausente, publicado: paraPublicar(estado, null) };
}

