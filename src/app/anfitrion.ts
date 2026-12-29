// Quién puede empezar a jugar (Elías, 26 dic 2026): solo el administrador abre salas y juega cuando quiere; los demás entran a
// la suya. La base lo exige (080); aquí solo se decide qué se enseña. Sin nube todos pueden, salvo con ?anfitrion=no (probar).
import { hayNube } from "../servicios/cliente";
import type { Ruta } from "./rutas";
import { type Sesion, useSesion } from "./sesion";

const demoSinPermiso = () => typeof location !== "undefined" && new URLSearchParams(location.search).get("anfitrion") === "no";
export const puedeEmpezar = (s: Pick<Sesion, "admin">, nube = hayNube) => (nube ? s.admin : !demoSinPermiso());
export const usePuedeEmpezar = () => puedeEmpezar(useSesion());

/** Rutas que empiezan un juego sin el administrador. `local`: la sala es de un solo aparato. */
export const soloAnfitrion = (ruta: Ruta, local: boolean) =>
  ruta === "solo" || ruta === "arena" || ruta === "rapido" || ruta === "formas" || ruta === "modo" || local && (ruta === "sala" || ruta === "configurar" || ruta === "party" || ruta === "modos");
