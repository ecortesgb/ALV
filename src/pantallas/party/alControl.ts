// El celular que es mando se queda como mando mientras la pantalla enseña la carga de un minijuego (Elías, 26 dic 2026).
// Cuando la pantalla abre el juego avisa «abre» y entonces sí el celular se va a su control. Si ese aviso se pierde,
// se va en cuanto la pantalla deja de contestar.
import { useEffect, useRef, useState } from "react";
import { leerAvisoParty, urlsParty, type AvisoParty } from "../../content/party";
import { personajeDeFigura } from "../../personajes/integracion";
import { abrirDifusion } from "../../servicios/difusion";
import { esperaParaIrse } from "./arranque";

const BASE = () => new URL(import.meta.env.BASE_URL, location.href).href;
const VIGENCIA_MS = 180_000;
/** El aviso sobrevive al cambio de pantalla dentro de la app (de los menús del celular al mando). */
let guardado: { salaId: string; aviso: AvisoParty; t: number } | null = null;
export const guardarAviso = (salaId: string, aviso: AvisoParty) => { guardado = { salaId, aviso, t: Date.now() }; };
const leerGuardado = (salaId?: string) => (guardado && guardado.salaId === salaId && Date.now() - guardado.t < VIGENCIA_MS ? guardado.aviso : null);

export function useAlControl(o: { salaId?: string; /** Este celular está como mando de una pantalla. */ mando: boolean; hayPantalla: boolean; soyAnfitrion: boolean; nombre: string; figura?: unknown }): { aviso: AvisoParty | null; poner: (a: AvisoParty) => void } {
  const [aviso, setAviso] = useState<AvisoParty | null>(null), fue = useRef(false), vista = useRef(false), ya = useRef(o);
  ya.current = o;
  const irse = (a: AvisoParty) => {
    if (fue.current) return; fue.current = true; guardado = null;
    location.assign(urlsParty(a, a.sala, BASE(), ya.current.nombre, personajeDeFigura(ya.current.figura), false, ya.current.soyAnfitrion).mando);
  };
  useEffect(() => { vista.current = false; setAviso(leerGuardado(o.salaId)); }, [o.salaId]);
  const oye = !!o.salaId && (o.mando || !!aviso);
  useEffect(() => {
    if (!oye || !o.salaId) return;
    const id = o.salaId, d = abrirDifusion(`party-${id}`, (e, x) => {
      if (e === "quita") { guardado = null; setAviso(null); return; }
      const a = e === "abrir" || e === "abre" ? leerAvisoParty(x) : null; if (!a) return;
      if (e === "abre") irse(a); else { guardarAviso(id, a); setAviso(a); }
    });
    return d.cerrar;
  }, [oye, o.salaId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (o.hayPantalla) vista.current = true;
    if (!aviso) return;
    const ms = esperaParaIrse({ hayPantalla: o.hayPantalla, vista: vista.current }); if (ms === null) return;
    const t = setTimeout(() => irse(aviso), ms); return () => clearTimeout(t);
  }, [aviso, o.hayPantalla]); // eslint-disable-line react-hooks/exhaustive-deps
  return { aviso, poner: a => { if (o.salaId) guardarAviso(o.salaId, a); setAviso(a); } };
}
