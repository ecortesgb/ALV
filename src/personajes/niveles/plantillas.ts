// Los textos con forma del selector: la ficha junto a la carta, su reverso y los íconos. Todo pasa por esc(); aquí no entra nada
// escrito por jugadores.
import { emblemaCategoria } from "../../app/portadas";
import { cartaV2, edicionDe, HABILIDADES, NOMBRE_EDICION, overall, type Edicion } from "../../content/cartasV2";
import { CATEGORIAS, categoriaDe } from "../../content/categoriasPersonajes";
import { nivelDe } from "../../pantallas/CartaV2";
import type { Id } from "../tipos";
import { fichaDe, logoDe, logoDebut, papelDe, type Forma } from "./selectorEstado";

export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const urlArte = (r: string) => new URL(`${import.meta.env.BASE_URL}arte/${r}`, document.baseURI).href;
export const img = (src: string | null | undefined, clase = "", alt = "") => (src ? `<img${clase ? ` class="${clase}"` : ""} src="${esc(src)}" alt="${esc(alt)}" draggable="false" decoding="async">` : "");
export const COLOR: Readonly<Record<Edicion, string>> = { comun: "#b9c0ca", poco: "#3fd98a", rara: "#4f97ff", epica: "#b96fff", legendaria: "#ffc53a", unica: "#ff8fb8" };

const sv = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const DE_HABILIDAD = ["M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12", "M13 2L4 14h7l-1 8 9-12h-7z", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z", "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z", "M4 20L17 7V4h3v3L7 20zM4 15l5 5M14 14l6 6",
  "M12 3v3M12 18v3M3 12h3M18 12h3M5.500 5.500l2 2M16.500 16.500l2 2M18.500 5.500l-2 2M7.500 16.500l-2 2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"];
export const LAPIZ = "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", IDEA = "M12 3l2.600 5.600 6 .7-4.400 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.400 9.300l6-.7z";

export const categoria = (id: Id) => { const c = CATEGORIAS.find(x => x.id === categoriaDe(id)); return { nombre: c?.nombre ?? "", icono: c ? emblemaCategoria(c.id) : null }; };
export const nombreReal = (id: Id) => cartaV2(id)?.real ?? "";
const nombreCarta = (f: Forma) => cartaV2(f.id)?.nombre ?? f.t.nombre;
const total = (id: Id) => { const c = cartaV2(id); return c ? overall(c) : null; };
const tono = (id: Id) => `--k:${COLOR[edicionDe(id)]};--nv:${nivelDe(id)[1]}`;
export const tipoDe = (t: Forma["t"]) => [categoria(t.id).nombre, papelDe(t)].filter(Boolean).join(" · ");
const tipo = (f: Forma) => { const c = categoria(f.id); return `<p class="tr">${img(c.icono)}<span>${esc(tipoDe(f.t))}</span><i>${NOMBRE_EDICION[edicionDe(f.id)]}</i></p>`; };
const habilidades = (id: Id) => { const c = cartaV2(id); return c ? `<div class="hb">${HABILIDADES.map((n, i) => `<span style="--v:${c.habilidades[i] ?? 0}%">${sv(DE_HABILIDAD[i] ?? "")}${n}<b>${c.habilidades[i] ?? 0}</b><u></u></span>`).join("")}</div>` : ""; };
const fila = (icono: string, titulo: string, texto?: string) => (texto ? `<li><span>${icono}</span><span><b>${titulo}</b>${esc(texto)}</span></li>` : "");
const datos = (f: Forma) => { const x = fichaDe(f.id); return x ? `<ul>${fila(img(urlArte(logoDebut(f.t))), f.t.saga === "futbol" ? "Debut" : "Primera aparición", x.primera.replace(/^Debut con/, "Con"))}${fila(sv(LAPIZ), "Creado por", x.autores)}${fila(sv(IDEA), "Dato curioso", x.dato)}</ul>` : ""; };

/** La ficha a la derecha de la carta. */
export function panel(f: Forma): string {
  const h = habilidades(f.id);
  return `<div class="ficha-d" style="${tono(f.id)}"><div class="alto">${tipo(f)}<div><h3>${esc(nombreReal(f.id) || "Quién es")}</h3><p class="q">${esc(fichaDe(f.id)?.descripcion ?? "")}</p></div></div>${datos(f)}${h ? `<div><h3>Habilidades</h3>${h}</div>` : ""}</div>`;
}
/** El reverso de la carta: los mismos datos. */
export function reverso(f: Forma): string {
  const real = nombreReal(f.id), n = total(f.id);
  return `<span class="dorso" style="${tono(f.id)}"><span class="ficha-d"><span class="cab">${img(urlArte(logoDe(f.t)))}${n === null ? "" : `<strong>${n}</strong>`}</span><h2>${esc(nombreCarta(f))}${real ? `<small>${esc(real)}</small>` : ""}</h2>${tipo(f)}<p class="q">${esc(fichaDe(f.id)?.descripcion ?? "")}</p>${datos(f)}<div>${habilidades(f.id)}</div></span></span>`;
}
