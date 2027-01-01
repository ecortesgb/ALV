// La bio dentro de la carta: su figura en vivo a un lado y, al otro, quién es y lo que sabe hacer. Tocar un movimiento lo hace.
import { useMemo } from "react";
import { aplicarPoderRemoto } from "../app/poderes";
import { Escena3D } from "../app/figura3d";
import { BIOS } from "../content/bios";
import { movimientosDe, poderesDe, trajeDe, type CatalogoV3 } from "../personajes/integracion";
import type { FiguraV2 } from "../content/personaje";

const YO = "bio";
export function FiguraBio({ id, catalogo, alLista }: { id: string; catalogo: CatalogoV3; /** La figura ya se ve. */ alLista?: () => void }) {
  const figuras = useMemo(() => { const f = trajeDe(catalogo, id); return f ? [{ id: YO, figura: f as unknown as FiguraV2, color: "#ffd23f", columna: 0 }] : []; }, [catalogo, id]);
  return <Escena3D modo="sala" figuras={figuras} columnas={1} className="bio-3d" alAviso={d => { if (d.tipo === "v3") alLista?.(); }} />;
}

export function BioPersonaje({ id, catalogo }: { id: string; catalogo: CatalogoV3 }) {
  const b = BIOS[id];
  const { poderes, movs } = useMemo(() => { const f = trajeDe(catalogo, id); return { poderes: poderesDe(f, catalogo), movs: movimientosDe(f, catalogo)[0]?.movs ?? [] }; }, [catalogo, id]);
  if (!b) return null;
  // Solo en esta pantalla: se pide como si llegara de otro, para que no salga a la sala.
  const hacer = (que: string) => aplicarPoderRemoto(YO, que, Math.floor(Date.now() / 100));
  const lista = (titulo: string, l: readonly { id: string; nombre: string }[]) => l.length > 0 && <section className="bio-movs" aria-label={titulo}>
    <h3>{titulo}</h3><div>{l.map(m => <button key={m.id} type="button" className="sm-b" onClick={() => hacer(m.id)}>{m.nombre}</button>)}</div>
  </section>;
  return <div className="bio">
    <p className="bio-quien"><b>{b.personalidad}</b> {b.cuerpo}</p>
    <p className="bio-ventaja">{b.ventaja}</p>
    <ul className="bio-frases" aria-label="Frases">{b.frases.map(f => <li key={f}>«{f}»</li>)}</ul>
    {lista("Poderes", poderes)}
    {lista("Movimientos", movs)}
  </div>;
}
