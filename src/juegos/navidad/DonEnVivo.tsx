// Don ALVur durante los juegos de NALVideños: al cambiar la ronda o los puntos suelta un dato, una copla o plática.
// Solo en la pantalla que todos ven (la TV, o el teléfono que se pasan), nunca encima del cronómetro.
import { useEffect, useRef, useState } from "react";
import { leerNarrador } from "../../app/narrador";
import { callarVoz, decirVoz } from "../../app/vozNarrador";
import { JUEGOS_NAVIDAD } from "../../content/configurar";
import { EXPLICACIONES, type ClaveExplica } from "../../content/narradorVoz";
import { momentoVivo, sacarFrase, type Usadas } from "../../content/narrador";
import type { Publico } from "../general/texto";
import "./don.css";

/** Explica el juego una vez por sesión; se calla al cerrar la carga. */
export function useExplicaNavidad(juego: string, suena: boolean) {
  useEffect(() => {
    if (!suena || !JUEGOS_NAVIDAD.includes(juego) || !(juego in EXPLICACIONES) || leerNarrador() === "apagado") return;
    const clave = `alv-explico-${juego}`;
    try { if (sessionStorage.getItem(clave)) return; } catch { /* sin almacenamiento */ }
    // En desarrollo React monta dos veces: con la espera solo suena la que se queda.
    const t = setTimeout(() => { decirVoz(`explica-${juego}`, EXPLICACIONES[juego as ClaveExplica].d); try { sessionStorage.setItem(clave, "1"); } catch { /* sin almacenamiento */ } }, 500);
    return () => { clearTimeout(t); callarVoz(); };
  }, [juego, suena]);
}

let usadas: Usadas = {};
export function DonEnVivo({ v }: { v: Publico }) {
  const [dice, setDice] = useState<string | null>(null), ultimo = useRef(Date.now());
  const toca = JUEGOS_NAVIDAD.includes(v.juegoId) && v.juegoId !== "jeopardy" /* ahí es el anfitrión */, clave = `${v.ronda}|${v.fase}|${JSON.stringify(v.puntos)}|${JSON.stringify(v.navidad ?? "")}`;
  useEffect(() => {
    const tono = leerNarrador();
    if (!toca || tono === "apagado" || (v.reloj && v.reloj.fin > Date.now())) return;
    const m = momentoVivo(null, Date.now() - ultimo.current); if (!m) return;
    const r = sacarFrase(m, tono, {}, usadas, Math.random, true, 9000); if (!r) return;
    usadas = r.usadas; ultimo.current = Date.now() + 8000; decirVoz(r.v); setDice(r.texto);
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dice) return; const t = setTimeout(() => setDice(null), 7000); return () => clearTimeout(t); }, [dice]);
  return dice ? <p className="don-vivo" role="status"><b>Don ALVur</b>{dice}</p> : null;
}
