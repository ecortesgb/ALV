// Lugares del lobby: cada quien parado en su podio de piezas (foro/lobby.ts) con su placa debajo.
// Lo usan el celular (lobby/Lobby.tsx) y la Pantalla (roles/pantalla/Pantalla.tsx). Solo lee lo público de la sala:
// nombre, figura, anfitrión, «listo» y el último gesto de cada miembro. El color de cada quien sale del orden de entrada.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GESTOS, type Gesto, type Miembro } from "../servicios/enlace";
import { colorDe, colorJugador, coloresLibres, varsColor, type ColorJugador } from "../app/colorJugador";
import { Escena3D, enEscena, type EnEscena, type Momento } from "../app/figura3d";
import { NombreJugador } from "./comun";
import type { Contexto } from "../app/perfiles";
import type { ForoLobby } from "../foro/lobby";
import { CUPO_LOBBY } from "../app/cupo";
import { llegadasRecientes } from "../app/presentacion";
import "./lobby/lobby.css";

/** Cupo del lobby: 14 (el servidor acepta 16 en `unirse_evento`). Vive en `app/cupo.ts`. */
export { CUPO_LOBBY };
/** Lugares a dibujar: mínimo 4. Con `conLibre` (se puede agregar desde un lugar vacío) siempre queda uno libre hasta llenar el cupo.
 *  Si la base dejó entrar a más de 14, todos se dibujan: sin lugar, el lobby se quedaba en blanco y no se podía sacar a nadie. */
export const lugaresSala = (n: number, conLibre = false) => Math.max(n, Math.min(CUPO_LOBBY, Math.max(4, conLibre ? n + 1 : n)));

export interface Preparados { listos: number; total: number; todos: boolean }
/** Cuántos marcaron «¡Listo!». `todos` pide al menos dos personas en la sala. */
export function preparados(miembros: readonly Miembro[]): Preparados {
  const listos = miembros.filter(m => m.listo).length, total = miembros.length;
  return { listos, total, todos: total > 0 && listos === total };
}

export interface Lugar { m: Miembro | undefined; c: ColorJugador }
/** Quién va en cada lugar y su color. Un lugar libre ya trae el color que tomaría el siguiente en entrar. */
export function lugaresLobby(miembros: readonly Miembro[], conLibre = false): Lugar[] {
  const ids = miembros.map(m => m.id), usados = miembros.map((m, i) => colorDe(m.id, ids) ?? colorJugador(i)), libres = coloresLibres(usados, miembros.length);
  return Array.from({ length: lugaresSala(miembros.length, conLibre) }, (_, i) => ({ m: miembros[i], c: usados[i] ?? libres[i - miembros.length] ?? colorJugador(i) }));
}
/** Lo que dibuja el foro de piezas. `solo`: celular, la pared entera es del lugar que se está viendo. */
export function foroDeLugares(lugares: readonly Lugar[], pie: number, solo?: number): ForoLobby {
  const foro = lugares.map(({ m, c }) => ({ id: m?.id ?? "", color: c.base, estado: m ? (m.listo ? "listo" as const : "espera" as const) : "libre" as const }));
  return solo === undefined ? { pie, lugares: foro } : { pie, solo: true, lugares: [foro[Math.max(0, Math.min(foro.length - 1, solo))]!] };
}

/**
 * Lo que hace cada figura: festeja al pasar a «listo» y repite el gesto que su dueño mandó (saludar, bailar).
 * Solo cuenta los cambios que se ven desde que se abrió la pantalla: al entrar no se repiten gestos viejos.
 */
function useMomentos(miembros: readonly Miembro[]) {
  const visto = useRef(new Map<string, { listo: boolean; gestoN: number }>());
  const cuenta = useRef(new Map<string, number>());
  const sube = (k: string) => cuenta.current.set(k, (cuenta.current.get(k) ?? 0) + 1);
  for (const m of miembros) {
    const antes = visto.current.get(m.id), n = m.gestoN ?? 0;
    if (antes) {
      if (m.listo && !antes.listo) sube(`${m.id}:victoria`);
      if (n > antes.gestoN && GESTOS.includes(m.gesto as Gesto)) sube(`${m.id}:${m.gesto}`);
    }
    visto.current.set(m.id, { listo: m.listo, gestoN: n });
  }
  return miembros.flatMap(m => (["victoria", ...GESTOS] as Momento[]).map(cual => ({ id: m.id, cual, n: cuenta.current.get(`${m.id}:${cual}`) ?? 0 })));
}

const NADIE: ReadonlySet<string> = new Set();
const Corona = () => <svg className="lb-corona" viewBox="0 0 24 18" role="img" aria-label="Administrador"><path d="M1 3l6 5 5-8 5 8 6-5-2.4 14H3.4z" /></svg>;

/** Figuras en sus podios y, debajo, la placa de cada quien. El podio y la pared los dibuja el foro (FondoLobby). */
export function Pedestales({ miembros, lugares, yo, sobre, libre, tocar, vida, sala }: { miembros: readonly Miembro[]; lugares: readonly Lugar[]; yo?: string;
  /** Botón del administrador bajo la placa de cada jugador. */ sobre?: (m: Miembro) => ReactNode;
  /** Algo para tocar en un lugar libre («Agregar jugador»). */ libre?: (i: number) => ReactNode;
  /** Toque sobre TU figura (coordenadas de la ventana): abre la rueda de gestos. */ tocar?: (m: Miembro, x: number, y: number) => void;
  /** Id de la sala: quien llega mientras el lobby está abierto se arma pieza por pieza (al recargar o cambiar de página, no). */ sala?: string;
  /** Vida automática (perfiles.ts): «lobby» en los celulares, «tv» en la pantalla (solo reproduce). */ vida?: Contexto }) {
  const momentos = useMomentos(miembros);
  const ids = miembros.map(m => m.id), clave = ids.join("|");
  const reciente = useMemo<ReadonlySet<string>>(() => (sala ? llegadasRecientes(sala, ids) : NADIE), [sala, clave]); // eslint-disable-line react-hooks/exhaustive-deps
  // La marca se quita a los pocos segundos: si esa persona vuelve a dibujarse (página de la TV, carrusel), ya no se arma.
  const [vencida, setVencida] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => { if (!reciente.size) return; const t = setTimeout(() => setVencida(reciente), 3000); return () => clearTimeout(t); }, [reciente]);
  const llegan = vencida === reciente ? NADIE : reciente;
  const figuras: EnEscena[] = miembros.map((m, i) => ({ ...enEscena(m.id, m.figura), color: lugares[i]!.c.base, columna: i, ...(llegan.has(m.id) ? { arma: true } : {}) }));
  return (
    <div className={"a-sala-escenario" + (lugares.length > 4 ? " muchos" : "")} style={{ "--lugares": lugares.length } as CSSProperties}>
      <Escena3D modo="sala" figuras={figuras} columnas={lugares.length} momentos={momentos} className="a-sala-3d" sinPedestal vida={vida} />
      <ul className="lb-lugares" aria-label="Jugadores en el lobby">
        {lugares.map(({ m, c }, i) => (
          <li key={i} className={"lb-l " + (m ? (m.listo ? "listo" : "espera") : "libre") + (m && m.id === yo ? " yo" : "")} style={varsColor(c)}>
            {m && tocar && m.id === yo && <button type="button" className="lb-toca" data-gestos aria-label="Gestos de tu figura" onClick={e => tocar(m, e.clientX, e.clientY)} />}
            {m ? <>
              <span className="lb-placa"><b className="lb-jn">{c.etiqueta.replace("P", "J")}</b><span className="lb-nom">{m.anfitrion && <Corona />}<NombreJugador nombre={m.nombre} figura={m.figura} /></span></span>
              <span className="lb-bajo"><span className="lb-que" key={String(m.listo)}>{m.listo ? "¡Listo!" : "Aún no"}</span>{sobre?.(m)}</span>
            </> : libre?.(i) ?? <span className="lb-que">Libre</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
