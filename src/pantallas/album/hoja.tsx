// Pasar de una página del álbum a otra (Elías, 31 dic 2026: «no debe verse como si se saltaran varias páginas si solo recorro una»):
// siempre es una sola hoja. Por delante lleva la página que se deja y por detrás la que llega, calcadas; al caer se quitan y queda la
// página de verdad, que ya estaba puesta. Solo gira (transform); con movimiento reducido no hay hoja.
import { useEffect, useLayoutEffect, useRef } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { anotar, reciente } from "../albumMotion";

const DURA = 560, CURVA = "cubic-bezier(.45, .1, .25, 1)";
const unaSola = () => matchMedia("(max-width: 899px), (max-aspect-ratio: 1/1)").matches;

/** Copia quieta del libro, con los colores de sus cajas de afuera. */
function calca(mesa: HTMLElement): HTMLElement | null {
  const libro = mesa.querySelector<HTMLElement>(":scope > .ab-libro"); if (!libro) return null;
  const copia = libro.cloneNode(true) as HTMLElement;
  copia.querySelectorAll(".ab-tapa, .ab-fiesta, .ab-completo, .ab-argollas, canvas").forEach(e => e.remove());
  copia.querySelectorAll("[data-vivo], [data-entra], [data-llega]").forEach(e => { e.removeAttribute("data-vivo"); e.removeAttribute("data-entra"); e.removeAttribute("data-llega"); });
  // Lo que ya iba girando dentro del pliego se queda en su página final.
  copia.querySelectorAll("[data-papel]").forEach(e => { if (e.getAttribute("aria-hidden")) e.remove(); else e.setAttribute("data-papel", "quieta"); });
  copia.querySelectorAll("button").forEach(e => { for (const a of ["data-b", "data-ir", "data-orilla", "data-primero", "aria-label"]) e.removeAttribute(a); e.tabIndex = -1; });
  const capa = document.createElement("div"), cuerpo = mesa.closest<HTMLElement>(".ab-cuerpo"), color = mesa.cloneNode(false) as HTMLElement;
  capa.className = "ab-calca"; color.append(copia);
  if (cuerpo) { const c = cuerpo.cloneNode(false) as HTMLElement; c.append(color); capa.append(c); } else capa.append(color);
  return capa;
}

/** Antes de irse: guarda cómo se ve la página. `d`: 1 avanza, -1 regresa. */
export function anotarHoja(d: 1 | -1) {
  if (movimientoReducido() || document.hidden) return;
  const mesa = document.querySelector<HTMLElement>(".ab-mesa:not(.ab-vuelo *)"), vieja = mesa && calca(mesa);
  if (vieja) anotar("hoja", { d, vieja });
}

/** Va dentro de la mesa, junto al libro: si se viene de otra página, gira la hoja. */
export function PasaHoja() {
  const aqui = useRef<HTMLElement>(null);
  // Con teclado o control se sigue desde la primera opción de la página nueva; lo que se tocó antes ya no está.
  useEffect(() => { const mesa = aqui.current?.closest(".ab-mesa"), r = setTimeout(() => { const a = document.activeElement; if (!a || a === document.body) mesa?.querySelector<HTMLElement>(".ab-libro [data-primero]")?.focus({ preventScroll: true }); }, 90); return () => clearTimeout(r); }, []);
  useLayoutEffect(() => {
    const p = reciente("hoja"), mesa = aqui.current?.closest<HTMLElement>(".ab-mesa"); if (!p || !mesa) return;
    const sola = unaSola(), d = p.d, vuelo = document.createElement("div"); vuelo.className = "ab-vuelo"; vuelo.setAttribute("aria-hidden", "true"); vuelo.setAttribute("inert", "");
    const capa = (e: HTMLElement, lado: string) => { const c = e.cloneNode(true) as HTMLElement; c.dataset.lado = lado; vuelo.append(c); return c; };
    const quieta = sola ? (d < 0 ? capa(p.vieja, "toda") : null) : capa(p.vieja, d > 0 ? "izq" : "der"), sale = sola && d < 0 ? null : capa(p.vieja, sola ? "toda" : d > 0 ? "der" : "izq");
    mesa.append(vuelo); mesa.dataset.gira = "";
    const fin = () => vuelo.remove(), tope = setTimeout(fin, DURA + 500);
    const cuadro = requestAnimationFrame(() => {
      const nueva = sola && d > 0 ? null : calca(mesa), entra = nueva && capa(nueva, sola ? "toda" : d > 0 ? "izq" : "der"), o = { duration: DURA, easing: CURVA, fill: "both" as const };
      const gira = (e: HTMLElement | null, de: number, a: number) => { if (e) { e.classList.add("gira"); return e.animate([{ transform: `rotateY(${de}deg)` }, { transform: `rotateY(${a}deg)` }], o); } return null; };
      const x = gira(sale, 0, sola ? -104 : d > 0 ? -180 : 180), y = gira(entra, sola ? -104 : d > 0 ? 180 : -180, 0);
      (y ?? x)?.finished.then(fin, () => {}); if (quieta) quieta.classList.add("sombra");
    });
    return () => { cancelAnimationFrame(cuadro); clearTimeout(tope); fin(); };
  }, []);
  return <i ref={aqui} hidden />;
}
