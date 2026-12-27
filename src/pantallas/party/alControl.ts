// El celular que es mando pasa al control del minijuego en cuanto empieza: es el mismo mando, dentro de ALV, y espera ahí
// a que la pantalla termine de cargar (Elías, 26 dic 2026).
import { useEffect, useRef, useState } from "react";
import { abrirJuego } from "../../app/marco";
import { leerAvisoParty, urlsParty, type AvisoParty } from "../../content/party";
import { personajeDeFigura } from "../../personajes/integracion";
import { abrirDifusion } from "../../servicios/difusion";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;
const VIGENCIA_MS = 180_000, /** Lo que se espera a saber cuál es su personaje. */ PACIENCIA_MS = 3000;
/** El aviso sobrevive al cambio de pantalla dentro de la app (de los menús del celular al mando). */
let guardado: { salaId: string; aviso: AvisoParty; t: number } | null = null;
export const guardarAviso = (salaId: string, aviso: AvisoParty) => { guardado = { salaId, aviso, t: Date.now() }; };
const leerGuardado = (salaId?: string) => (guardado && guardado.salaId === salaId && Date.now() - guardado.t < VIGENCIA_MS ? guardado.aviso : null);

export function useAlControl(o: { salaId?: string; /** Este celular está como mando de una pantalla. */ mando: boolean; /** Ya se sabe quién es en la sala, con su figura. */ listo: boolean; soyAnfitrion: boolean; nombre: string; figura?: unknown }): { aviso: AvisoParty | null; poner: (a: AvisoParty) => void } {
  const [aviso, setAviso] = useState<AvisoParty | null>(null), ya = useRef(o);
  ya.current = o;
  useEffect(() => { setAviso(leerGuardado(o.salaId)); }, [o.salaId]);
  useEffect(() => {
    if (!o.mando || !o.salaId) return;
    return abrirDifusion(`party-${o.salaId}`, (e, x) => { const a = e === "abrir" ? leerAvisoParty(x) : null; if (a) setAviso(a); }).cerrar;
  }, [o.mando, o.salaId]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => {
      guardado = null;
      abrirJuego(urlsParty(aviso, aviso.sala, BASE(), ya.current.nombre, personajeDeFigura(ya.current.figura), false, ya.current.soyAnfitrion).mando);
    }, o.listo ? 0 : PACIENCIA_MS);
    return () => clearTimeout(t);
  }, [aviso, o.listo]);
  return { aviso, poner: setAviso };
}
