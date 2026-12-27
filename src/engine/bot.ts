// Jugadores de prueba (Local): contestan solos lo que pide cada etapa, para ver un juego completo sin juntar gente.
// Es lógica pura: recibe la partida completa (la tiene el motor del anfitrión) y devuelve las acciones que mandaría cada
// falso. Lo usan el motor de la sala (Local) y la prueba de partidas completas.
import { CONTENIDO } from "../content";
import type { Azar } from "./azar";
import { etapaAldeanos } from "./aldeanos";
import { respuestaTablero } from "./tablero/enPartida";
import {
  aplicar, conEliminacion, conVerdadReto, etapaImpostor, etapaPareja, etapaVR, quienesContestan, seleccionVR, vivos,
  SALTAR_VOTO, type AccionSinId, type EstadoPartida,
} from "./partida";

/** Primera respuesta de la lista (en orden al azar) que el motor acepta: así los falsos no mandan cosas inválidas. */
function primeraValida(e: EstadoPartida, j: string, candidatos: unknown[], az: Azar): AccionSinId | null {
  const lista = [...candidatos];
  while (lista.length) {
    const valor = lista.splice(az.entero(lista.length), 1)[0];
    const a: AccionSinId = { tipo: "contestar", jugador: j, valor };
    if (aplicar(e, { ...a, id: "bot-prueba" } as never, CONTENIDO).respuestas[j] !== undefined) return a;
  }
  return null;
}

/** Lo que escriben los falsos en «La verdadera» (cualquier cosa sirve para ver correr el juego). */
const FALSAS_DE_PRUEBA = ["Un misterio", "Nadie lo sabe", "Cuarenta y dos", "Pura suerte", "El color azul", "Un dragón", "Mil", "Depende"];

/** Lo que dicen en El impostor: palabras vagas, que ni ayudan ni delatan. */
const PISTAS_CPU = ["Común", "Curioso", "Clásico", "Conocido", "Bonito", "Raro", "Popular", "Útil", "Divertido", "Grande", "Cotidiano", "Especial"];

export interface OpcionesBot {
  /** «Empate de prueba»: en la primera votación del día los falsos se reparten entre los dos últimos para que empaten (y se vea la segunda vuelta). */
  empate?: boolean;
  /** Quiénes son los falsos (lo llena `accionesBot`). */
  bots?: string[];
}

/**
 * Con «empate de prueba», a quién vota el falso `j` en la primera votación: los dos últimos vivos (A y B) se votan entre sí,
 * los demás falsos se reparten mitad y mitad, y si sobra uno vota a un tercero. Así A y B empatan si la persona vota por otro.
 */
function votoDeEmpate(e: EstadoPartida, j: string, bots: string[] = []): string | null {
  const v = vivos(e);
  if (e.desempate || v.length < 4 || !v.includes(j)) return null;
  const [a, b] = v.slice(-2) as [string, string];
  if (j === a) return b;
  if (j === b) return a;
  const otros = v.filter(x => bots.includes(x) && x !== a && x !== b);
  const i = otros.indexOf(j);
  if (i < 0) return null;
  if (otros.length % 2 === 1 && i === otros.length - 1) return v.find(x => x !== j && x !== a && x !== b) ?? null;
  return i % 2 === 0 ? a : b;
}

/** Lo que contesta el falso `j`, según el juego y la etapa (o nada, si no le toca). */
export function respuestaBot(e: EstadoPartida, j: string, az: Azar, opc: OpcionesBot = {}): AccionSinId | null {
  if (e.partida) return respuestaBot(e.partida, j, az, opc);
  if (e.motor === "tablero") return respuestaTablero(e, j, az);
  const js = e.cfg.jugadores.map(x => x.id), otros = js.filter(x => x !== j);
  if (conVerdadReto(e)) {
    const s = seleccionVR(e), et = etapaVR(e);
    if (et === "elegir" && j === s.responde) return { tipo: "contestar", jugador: j, valor: { elige: (e.verdadUsada ?? []).includes(j) || az.siguiente() < 0.5 ? "reto" : "verdad" } };
    if (et === "fuente" && j === s.pregunta) return { tipo: "contestar", jugador: j, valor: { fuente: az.siguiente() < 0.8 ? "app" : "voz" } };
    if (et === "calificar" && j === s.pregunta) return { tipo: "contestar", jugador: j, valor: az.siguiente() < 0.7 ? "cumplio" : "tomo" };
    return null;
  }
  if (conEliminacion(e)) {
    if (etapaImpostor(e) === "pistas") return j === e.turnoDe ? { tipo: "pista", jugador: j, texto: az.elegir(PISTAS_CPU) } : null;
    const candidatos = (e.desempate?.candidatos ?? vivos(e)).filter(x => x !== j);
    const empate = opc.empate ? votoDeEmpate(e, j, opc.bots) : null;
    if (empate) return { tipo: "contestar", jugador: j, valor: empate };
    return { tipo: "contestar", jugador: j, valor: az.siguiente() < 0.1 && e.cfg.impostor?.nave ? SALTAR_VOTO : az.elegir(candidatos) };
  }
  switch (e.motor) {
    case "aldeanos": {
      // De día se vota (o se salta); de noche cada papel manda lo suyo. Se prueba hasta dar con una que el motor acepte.
      const quedan = vivos(e);
      const empate = opc.empate && etapaAldeanos(e) === "votar" ? votoDeEmpate(e, j, opc.bots) : null;
      if (empate) return { tipo: "contestar", jugador: j, valor: empate };
      return primeraValida(e, j, [
        ...(e.desempate?.candidatos ?? quedan).filter(x => x !== j), SALTAR_VOTO,
        ...quedan.map(x => ({ objetivo: x })),
      ], az);
    }
    case "pareja":
      return { tipo: "contestar", jugador: j, valor: etapaPareja(e) === "calificar" ? (az.siguiente() < 0.6 ? "si" : "no") : az.elegir(["Tacos", "Pizza", "Playa"]) };
    case "conteo": {
      if (e.mazo === "palabra") {
        const tope = ((e.privado[j] as { palabras?: unknown[] })?.palabras?.length ?? 0);
        const n = az.entero(tope + 1);
        return { tipo: "contestar", jugador: j, valor: { adivinos: Array.from({ length: n }, () => az.elegir(otros)), tachadas: e.juegoId === "prohibida" && n < tope ? 1 : 0 } };
      }
      return { tipo: "contestar", jugador: j, valor: az.entero(12) };
    }
    case "votacion":
      return { tipo: "contestar", jugador: j, valor: js.length === 2 ? { eleccion: az.elegir(["a", "b"]), prediccion: az.elegir(["a", "b"]) } : az.elegir(["a", "b"]) };
    case "senalar": return { tipo: "contestar", jugador: j, valor: az.elegir(js) };
    case "trivia": return { tipo: "contestar", jugador: j, valor: az.entero(4) };
    // La verdadera: escriben una falsa de la lista y, en la votación, eligen una opción que no sea la suya.
    case "verdadera": case "mejor": {
      if (!e.falsas) return { tipo: "contestar", jugador: j, valor: FALSAS_DE_PRUEBA[az.entero(FALSAS_DE_PRUEBA.length)] };
      return primeraValida(e, j, e.falsas.autores.map((_, i) => i), az);
    }
    case "confesion": return { tipo: "contestar", jugador: j, valor: az.elegir(["si", "no"]) };
    case "dados": return { tipo: "contestar", jugador: j, valor: az.elegir(e.cfg.drunk ? ["cumplio", "paso", "tomo"] : ["cumplio", "paso"]) };
    case "competencia": {
      const r = az.siguiente();
      return { tipo: "contestar", jugador: j, valor: r < 0.15 ? "nadie" : r < 0.3 ? js.slice(0, 2) : az.elegir(js) };
    }
    default: return { tipo: "contestar", jugador: j, valor: az.elegir(["cumplio", "paso"]) };
  }
}

/**
 * Lo que los falsos `bots` pueden mandar ahora: ver su papel (El impostor y Aldeanos) o contestar lo que se pide.
 * Solo habla por ellos: las personas de verdad siguen contestando desde su pantalla.
 */
export function accionesBot(e: EstadoPartida, bots: string[], az: Azar, opc: OpcionesBot = {}): AccionSinId[] {
  if (!bots.length || e.pausada || e.fase === "terminada") return [];
  if (e.partida) return accionesBot(e.partida, bots, az, opc);
  if (e.naveEtapa === "papeles") return bots.filter(j => !(e.vistos ?? []).includes(j)).map(j => ({ tipo: "visto", jugador: j }) as AccionSinId);
  if (e.fase !== "contestando") return [];
  const pendientes = quienesContestan(e).filter(j => bots.includes(j) && !(j in e.respuestas));
  const salida: AccionSinId[] = [];
  // Físico: la persona castigada contesta el permiso de contacto; los falsos siempre aceptan.
  if (e.motor === "fisico") {
    const c = (e.seleccion as { castigo?: { jugador: string; estado: string } } | undefined)?.castigo;
    if (c?.estado === "pregunta" && bots.includes(c.jugador)) salida.push({ tipo: "contestar", jugador: c.jugador, valor: { consiento: true } });
  }
  for (const j of pendientes) { const r = respuestaBot(e, j, az, { ...opc, bots }); if (r) salida.push(r); }
  return salida;
}

/** Una acción de un falso, como la fila que se guarda en la partida (la misma forma que manda una persona). */
export interface FilaBot { jugador: string; tipo: "contestar" | "carta" | "pista"; datos: Record<string, unknown> }

/** `accionesBot` en filas: lo que se escribe en la partida, para que el motor las lea igual que las de una persona. */
export function filasBot(e: EstadoPartida, bots: string[], az: Azar, opc: OpcionesBot = {}): FilaBot[] {
  return accionesBot(e, bots, az, opc).flatMap((a): FilaBot[] => {
    if (a.tipo === "contestar") return [{ jugador: a.jugador, tipo: "contestar", datos: { valor: a.valor } }];
    if (a.tipo === "pista") return [{ jugador: a.jugador, tipo: "pista", datos: { texto: a.texto } }];
    // Papeles: «Ya lo vi» viaja como fila `carta`.
    if (a.tipo === "visto") return [{ jugador: a.jugador, tipo: "carta", datos: { que: "visto" } }];
    return [];
  });
}
