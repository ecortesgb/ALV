// Enrutador propio con «#» (GitHub Pages no sabe de rutas). Sin librerías.
// El papel del aparato lo da la ruta, no la cuenta: #/tv/código es la Pantalla, #/sala/código un celular.
import { useEffect, useState } from "react";

export type Ruta =
  | "inicio" | "modos" | "jugar" | "sala" | "tv" | "configurar" | "personalizar" | "editor"
  | "tienda" | "coleccion" | "ranking" | "logros" | "perfil" | "ajustes" | "admin" | "ds" | "party" | "arena" | "elegir" | "solo" | "tele" | "control" | "formas" | "rapido" | "modo";
const RUTAS: Ruta[] = ["inicio", "modos", "jugar", "sala", "tv", "configurar", "personalizar", "editor", "tienda", "coleccion", "ranking", "logros", "perfil", "ajustes", "admin", "ds", "party", "arena", "elegir", "solo", "tele", "control", "formas", "rapido", "modo"];
/** Nombres viejos o alternos que siguen funcionando (enlaces guardados y QR ya impresos). */
const ALIAS: Record<string, Ruta> = {
  hub: "inicio", "hub-prototipo": "inicio", s: "sala", unirse: "sala", mesa: "sala", proyectar: "jugar", lobby: "jugar", juegos: "jugar", catalogo: "jugar", juego: "jugar",
  figura: "editor", historial: "ranking", grupo: "jugar", fisico: "jugar",
};
const CON_CODIGO = new Set<Ruta>(["sala", "tv", "configurar", "party"]);

/** Código de sala: 6 letras o números, en mayúsculas. Cualquier otra cosa se descarta. */
const codigo = (a?: string) => {
  const c = (a ?? "").toUpperCase();
  return /^[A-Z0-9]{6}$/.test(c) ? c : undefined;
};

export interface Destino { ruta: Ruta; arg?: string }

/** Lee una dirección («#/tv/K7PQ2M») y dice qué pantalla abrir. Lo desconocido va al inicio. */
export function leerRuta(hash: string): Destino {
  const [r = "", crudo] = hash.replace(/^#\/?/, "").split("?")[0]!.split("/");
  let arg: string | undefined;
  try { arg = crudo ? decodeURIComponent(crudo) : undefined; } catch { arg = undefined; }
  const ruta = (RUTAS as string[]).includes(r) ? (r as Ruta) : ALIAS[r];
  if (!ruta) return { ruta: "inicio" };
  if (CON_CODIGO.has(ruta)) { const c = codigo(arg); return c ? { ruta, arg: c } : { ruta: "jugar" }; }
  // El QR de la tele: su clave es larga. Sin una buena, al inicio.
  if (ruta === "control") { const c = (arg ?? "").toUpperCase(); return /^[A-Z0-9]{24}$/.test(c) ? { ruta, arg: c } : { ruta: "inicio" }; }
  // Modos: con código, el administrador elige el modo de esa sala; sin código, «¡Jugar!» entra al lobby.
  if (ruta === "modos" || ruta === "arena") { const c = codigo(arg); return c ? { ruta, arg: c } : { ruta }; }
  // Enlace directo a una forma de jugar (/ALV/mando, /ALV/solo, /ALV/rapido). Mal escrito: se pregunta.
  if (ruta === "modo") return arg && /^(mando|solo|rapido)$/.test(arg) ? { ruta, arg } : { ruta: "inicio" };
  // Sin más, la mesa con las cartas. «album» es el libro; «biblioteca», «artes», «comodines», «s.marvel.x-men» (página) o «p.spider-man» (personaje) o «e.iron-man» (página especial).
  if (ruta === "coleccion") return arg && /^(album|biblioteca|artes|comodines|[spe]\.[a-z0-9.-]{1,90})$/.test(arg) ? { ruta, arg } : { ruta };
  // Configuración: la categoría abierta (en celular, sin categoría se ve la lista).
  if (ruta === "ajustes") return arg && /^(cuenta|experiencia|mando|admin|acerca)$/.test(arg) ? { ruta, arg } : { ruta };
  return { ruta };
}

/** Dirección de una pantalla. */
export const href = (r: Ruta, arg?: string) => `#/${r}${arg ? `/${encodeURIComponent(arg)}` : ""}`;

/** Si la dirección es una sala, su configurador o ALV PARTY (también el QR corto «#/s/CÓDIGO»), su forma larga; si no, null.
 *  Es adonde se vuelve tras crear la cuenta o elegir personaje. */
export function destinoJornada(hash: string): string | null {
  const d = leerRuta(hash);
  return (d.ruta === "sala" || d.ruta === "configurar" || d.ruta === "party" || d.ruta === "arena" || d.ruta === "control" || d.ruta === "modo") && d.arg ? href(d.ruta, d.arg) : null;
}
/** Secciones del menú: se asoman en el inicio y, al salir de ellas, se regresa ahí. */
const DEL_MENU = new Set<Ruta>(["personalizar", "tienda", "coleccion", "ranking", "logros"]);
/** De qué pantalla se vino (queda en el historial, así que sobrevive a recargar). Nada: se abrió con la liga o con «atrás». */
const deDonde = (): Ruta | undefined => (history.state as { de?: Ruta } | null)?.de;

/** Va a una pantalla. */
export const ir = (r: Ruta, arg?: string) => {
  const a = href(r, arg);
  if (location.hash === a) return;
  const de = leerRuta(location.hash).ruta;
  location.hash = a.slice(1);
  history.replaceState({ de }, "");
};
/** Regresa al menú sin sumar otra entrada: por donde se vino o, si se llegó con la liga, en el lugar de esta pantalla. */
export const alMenu = () => { if (deDonde() === "inicio") history.back(); else location.replace(href("inicio")); };
/** Regresa a la pantalla anterior; si no hay, al inicio. Una sección abierta con su liga también regresa al menú. */
export const atras = () => {
  if (DEL_MENU.has(leerRuta(location.hash).ruta) && !deDonde()) alMenu();
  else if (history.length > 1) history.back();
  else ir("inicio");
};

/** La ruta actual; cambia al cambiar el «#». */
export function useRuta(): Destino {
  const [d, setD] = useState(() => leerRuta(location.hash));
  useEffect(() => {
    const f = () => setD(leerRuta(location.hash));
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return d;
}
