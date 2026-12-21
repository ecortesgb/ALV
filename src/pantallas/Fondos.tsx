// Fondos de ALV: la azotea del HUB según la hora (día, atardecer, noche) y, en partida, el escenario.
// Las imágenes viven en public/arte con dos tamaños: -1920 (computadora y TV) y -1100 (celular).
import type { CSSProperties, ReactNode } from "react";
import { figuraActiva, useCapsulas } from "../app/figura3d";
import { useSesion } from "../app/sesion";
import { useFondoTema } from "../app/temas";
import { FONDO_ESCENARIO } from "../content/arteJuegos";
import { useMomentoDia } from "../app/horaDelDia";
import { EscenarioFondo } from "./azotea/Escenario";
import { escenarioActual } from "./azotea/paquetes";
import "./azotea/azotea.css";

// Url absoluta (igual que urlArte en comun.tsx; aquí aparte para no importar comun y evitar un ciclo).
const url = (nombre: string) => `url("${new URL(`${import.meta.env.BASE_URL}arte/${nombre}`, document.baseURI).href}")`;
const arte = (base: string) => ({ "--arte-g": url(`${base}-1920.webp`), "--arte-c": url(`${base}-1100.webp`) }) as CSSProperties;

/** La azotea del HUB según la hora local. (La ciudad dibujada del 18 nov ya no existe: Elías, 21 dic.) */
export function FondoALV() {
  const m = useMomentoDia(), az = escenarioActual();
  return <div className="d-bg a-fondo-alv" aria-hidden="true" data-momento={m}><EscenarioFondo ambiente={az.ambientes[m]} momento={m} velo={az.velo} /></div>;
}

/** Fondo de la partida: la imagen del escenario elegido, o la azotea según la hora si ese escenario no tiene imagen. */
export function FondoEscenario({ escenario }: { escenario?: string | null }) {
  const base = escenario ? FONDO_ESCENARIO[escenario] : undefined;
  if (!base) return <FondoALV />;
  return <div className={`d-bg a-fondo-alv a-fondo-esc esc-${escenario}`} aria-hidden="true" data-escenario={escenario}><div className="a-fa-capa" style={arte(base)} /></div>;
}

/** Fondo del tema de TU personaje activo (temas.ts) en el taller y la colección; sin tema, el fondo de siempre. */
export function FondoMiTema({ children }: { children: ReactNode }) {
  const s = useSesion();
  const t = useFondoTema(figuraActiva(useCapsulas(s.uid)));
  if (!t.css) return <>{children}</>;
  return <div className="d-bg a-fondo-alv a-fondo-tema" aria-hidden="true"><div className="a-fa-capa" style={{ "--arte-g": t.css, "--arte-c": t.css } as CSSProperties} /></div>;
}
