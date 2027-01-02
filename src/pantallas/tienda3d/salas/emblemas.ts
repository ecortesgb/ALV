// Íconos de cada cosa que se puede elegir o revelar: logo de la saga, gema de la rareza, insignia del rol y letra del nivel.
import { NOMBRE_RAREZA } from "../../../content/rarezas";
import { CLASES } from "../../../personajes/insignias";
import { insigniaDe, LOGO_SUBSAGA, nombreSaga, subsagaDe } from "../../../personajes/integracion";
import type { CartaAlbum } from "../../coleccionDatos";
import { srcArte } from "../../TarjetasConfig";
import { limpio } from "./sala";
const CON_LOGO = new Set("marvel dc star-wars harry-potter disney looney-tunes simpsons muppets plaza-sesamo futbol hora-de-aventura chicas-superpoderosas".split(" "));
const INSIGNIAS = new Set("anfitrion aracnido-alfa aracnido-beta civil clasico cosmico-alfa cosmico-beta cosmico-gamma cosmico-omega crack dios-alfa dios-beta dios-omega experimento-alfa experimento-beta experimento-omega forajido-beta forajido-gamma hechicero-alfa hechicero-beta hechicero-omega jedi-alfa mutante-alfa mutante-beta mutante-omega sith-alfa tecnologia-alfa tecnologia-beta tecnologia-gamma vigilante-beta".split(" "));
export const COLOR_RAREZA: Record<string, string> = { comun: "#a9b4c8", rara: "#39a0ff", epica: "#b45cff", legendaria: "#ffb31f" };
const NIVEL: Record<string, [string, string, string]> = { omega: ["Ω", "Omega", "#ffd23f"], alfa: ["α", "Alfa", "#ff7d8c"], beta: ["β", "Beta", "#7cc6ff"], gamma: ["γ", "Gamma", "#93e89c"] };
const img = (r: string, c = "") => `<img src="${srcArte(`${r}.webp`)}" alt="" class="${c}" draggable="false">`, letra = (t: string) => `<em class="nombre">${limpio(t)}</em>`;
export interface Emblema { nombre: string; icono: string; color: string; de: string }
export const saga = (c: CartaAlbum): Emblema => ({ de: "Saga", nombre: nombreSaga(c.saga), icono: CON_LOGO.has(c.saga) ? img(`tienda/sagas/${c.saga}`) : letra(nombreSaga(c.saga)), color: "#ffffff" });
export const subsaga = (c: CartaAlbum): Emblema | null => { const s = subsagaDe(c.id, c.saga); if (!s) return null; const l = (LOGO_SUBSAGA as Record<string, string>)[s.id]; return { de: "Subsaga", nombre: s.nombre, icono: l ? img(`tienda/sagas/${l}`) : letra(s.nombre), color: "#ffffff" }; };
export const rareza = (c: CartaAlbum): Emblema => ({ de: "Rareza", nombre: NOMBRE_RAREZA[c.rareza], icono: `<i class="gema" style="--c:${COLOR_RAREZA[c.rareza]}"></i>`, color: COLOR_RAREZA[c.rareza]! });
export const rol = (c: CartaAlbum): Emblema | null => { const q = insigniaDe(c.id); if (!q) return null; const k = CLASES[q.clase], a = INSIGNIAS.has(q.arte) ? q.arte : [...INSIGNIAS].find(x => x.startsWith(q.clase)); return { de: "Rol", nombre: k.nombre, icono: a ? img(`insignias/${a}`, "ins") : letra(k.nombre), color: k.color }; };
/** La insignia que representa a todo el rol en los filtros, sin importar el nivel de la primera carta. */
export const rolGeneral = (c: CartaAlbum) => { const e = rol(c), q = insigniaDe(c.id); if (!e || !q) return e; const a = ["omega", "alfa", "beta"].map(n => `${q.clase}-${n}`).find(x => INSIGNIAS.has(x)); return a ? { ...e, icono: img(`insignias/${a}`, "ins") } : e; };
export const nivel = (c: CartaAlbum): Emblema | null => { const n = NIVEL[insigniaDe(c.id)?.nivel ?? ""]; return n ? { de: "Nivel", nombre: n[1], icono: `<b class="griega" style="--c:${n[2]}">${n[0]}</b>`, color: n[2] } : null; };
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const TRAZO = {
  Cómic: svg("M4 4h7v16H4zM13 4h7v9h-7zM13 15h7v5h-7z"), Película: svg("M3 9h18v11H3zM3 7l17-5 1 3L4 9zM10 12v5l5-2.500z"), Serie: svg("M3 7h18v13H3zM8 2l4 4 4-4 1 1-4 4h-2L7 3zM6 10v7h9v-7z"),
  Defensa: svg("M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z"), Ataque: svg("M14 2L5 13h6l-2 9 10-13h-6z"), Impulso: svg("M12 3l8 9h-5v9H9v-9H4z"), Cambio: svg("M7 4l-5 5 5 5v-3h10V7H7zM17 10v3H7v4h10v3l5-5z"), "Toda la mesa": svg("M12 2a3 3 0 110 6 3 3 0 010-6zM5 11a3 3 0 110 6 3 3 0 010-6zM19 11a3 3 0 110 6 3 3 0 010-6zM9 15h6v6H9z"),
  todo: svg("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"), busca: svg("M10 3a7 7 0 015.600 11.200L21 19.600 19.600 21l-5.400-5.400A7 7 0 1110 3zm0 2.500a4.500 4.500 0 100 9 4.500 4.500 0 000-9z"),
} as const;
