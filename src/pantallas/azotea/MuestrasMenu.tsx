// Lo tuyo que se ve en el escenario del menú (foro/galerias.ts): tus mejores cartas, el podio de tus amigos y tus logros.
// Llega aparte y solo cuando ya te asomaste a una sección, para que el inicio no cargue con esto.
import { useEffect, useMemo, useState } from "react";
import { suscribirPortadas } from "../../app/portadas";
import { colgar, yaCuelga } from "../../foro/muestras";
import { cartasUnicas, tarjetas, useEstadoCatalogoV3 } from "../../personajes/integracion";
import { miProgresoLogros, type FilaLogro } from "../../servicios/logros";
import { ordenarPor, rankingJugadores } from "../../servicios/ranking";
import { useTienda } from "../../servicios/tienda";
import { armarAlbum } from "../coleccionDatos";
import { usePuedeUsar } from "../lobby/ElegirTraje";
import { COLOR, pintarCuadro } from "../logros/cuadros";
import { ordenar } from "../logros/salas";
import { frente } from "../mesa/frente";

const CARTAS = 5, CUADROS = 6;

function MisCartas() {
  const t = useTienda(), puedeUsar = usePuedeUsar(true), { catalogo } = useEstadoCatalogoV3(), [arte, setArte] = useState(0);
  useEffect(() => suscribirPortadas(() => setArte(n => n + 1)), []);
  const mias = useMemo(() => catalogo && t.cartas ? armarAlbum(cartasUnicas(tarjetas(catalogo.catalogo)), t.cartas, t.comodines, puedeUsar).filter(c => c.mia).slice(0, 12) : null,
    [catalogo, t.cartas, t.comodines, t.personajes, t.catalogoPersonajes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!mias) return; const firma = arte + "/" + mias.map(c => c.clave).join(); if (yaCuelga("cartas", firma)) return;
    let vivo = true;
    // Un respiro: el arte privado llega en varios avisos seguidos.
    const espera = setTimeout(() => void (async () => {
      const con: HTMLCanvasElement[] = [], sin: HTMLCanvasElement[] = [];
      for (const c of mias) { if (!vivo) return; if (con.length === CARTAS) break; const f = await frente(c, false); (f.falta ? sin : con).push(f.lz); }
      // La mejor al centro del abanico.
      const l = [...con, ...sin].slice(0, CARTAS), orden = [3, 1, 0, 2, 4].filter(i => i < l.length).map(i => l[i]!);
      if (vivo) colgar("cartas", firma, orden);
    })().catch(() => {}), 250);
    return () => { vivo = false; clearTimeout(espera); };
  }, [mias, arte]);
  return null;
}

/** Los ganados (primero tus destacados) y los que siguen, por lo avanzado. */
function paraGaleria(l: readonly FilaLogro[]): FilaLogro[] {
  const v = ordenar(l.filter(x => !x.oculto || x.ganado)), ya = v.filter(x => x.ganado).sort((a, b) => Number(b.destacado) - Number(a.destacado)), faltan = v.filter(x => !x.ganado);
  return [...ya.slice(0, Math.max(CUADROS - 2, CUADROS - faltan.length)), ...faltan].slice(0, CUADROS);
}
async function logros() {
  const l = await miProgresoLogros(); if (!l?.length) return;
  const van = paraGaleria(l), firma = van.map(x => x.clave + (x.ganado ? "+" : "-") + x.va).join(); if (yaCuelga("cuadros", firma)) return;
  const cuadros = await Promise.all(van.map(async x => { const lienzo = document.createElement("canvas"); lienzo.width = lienzo.height = 256; await pintarCuadro(lienzo.getContext("2d")!, 256, { tipo: "logro", id: x.clave, l: x }); return { lienzo, color: COLOR[x.rareza], ganado: !!x.ganado }; }));
  colgar("cuadros", firma, cuadros);
}
async function podio(uid: string) {
  const f = await rankingJugadores("amigos", true); if (!f) return;
  const p = ordenarPor(f, "puntos").filter(x => x.valor > 0).slice(0, 3).map(x => ({ nombre: x.nombre, puntos: x.valor, yo: x.id === uid || x.id === "demo-yo" }));
  colgar("podio", JSON.stringify(p), p);
}

export default function MuestrasMenu({ uid }: { uid: string }) {
  useEffect(() => { void logros().catch(() => {}); void podio(uid).catch(() => {}); }, [uid]);
  return <MisCartas />;
}
