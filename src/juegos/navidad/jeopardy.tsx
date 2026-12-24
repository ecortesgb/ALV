// Jeopardy navideño en la TV y en el celular (Navidad en familia, 22 dic 2026). El anfitrión toca la casilla que pide
// quien tiene el turno, lee la pregunta (ve la respuesta solo él) y marca quién acertó o «Nadie». Los demás celulares miran.
import { Ico } from "../../ds/Ico";
import { BotonMando } from "../../pantallas/azotea/Mando";
import { colorDe } from "../../app/colorJugador";
import type { EstadoJeopardy } from "../../engine/navidad/jeopardy";
import { Burbuja } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import type { MiVista } from "../general/celular";
import type { Publico } from "../general/texto";
import type { Controlar } from "./navidad";
import "./navidad.css";

const nombreP = (t: EstadoJeopardy, id: string | null | undefined) => t.participantes.find(p => p.id === id)?.nombre ?? "Nadie";

/** Marcador: participantes con sus puntos; quien elige, marcado. Si juegan uno por uno, cada quien con su medallón. */
function Marcador({ t, v, miembros }: { t: EstadoJeopardy; v?: Publico; miembros?: Miembro[] }) {
  const eligiendo = t.etapa.e === "elegir" ? t.participantes[t.turno]?.id : undefined;
  const ids = v?.jugadores.map(j => j.id) ?? [];
  return (
    <ul className="nv-marcador" aria-label="Puntos">
      {t.participantes.map(p => <li key={p.id} className={p.id === eligiendo ? "elige" : ""}>
        {miembros && ids.includes(p.id) && <Burbuja p={{ id: p.id, nombre: p.nombre, figura: miembros.find(m => m.id === p.id)?.figura, color: colorDe(p.id, ids) }} tamano="1.7em" />}
        <span className="dsp">{p.nombre}</span><b>{t.puntos[p.id] ?? 0}</b></li>)}
    </ul>
  );
}

/** El tablero de 5×5. Con `alElegir`, las casillas libres son botones. */
function Tablero({ t, alElegir }: { t: EstadoJeopardy; alElegir?: (i: number) => void }) {
  return (
    <div className="nv-tablero" role="grid" aria-label="Tablero" style={{ gridTemplateColumns: `repeat(${t.categorias.length}, minmax(0, 1fr))` }}>
      {t.categorias.map(c => <span key={c} className="nv-cat dsp" role="columnheader">{c}</span>)}
      {[0, 1, 2, 3, 4].flatMap(fila => t.categorias.map(c => {
        const i = t.casillas.findIndex(x => x.categoria === c && x.valor === (fila + 1) * 100);
        const cas = t.casillas[i];
        if (!cas) return <span key={`${c}-${fila}`} className="nv-cas usada" />;
        return alElegir && !cas.usada
          ? <button key={cas.id} type="button" className="nv-cas dsp" onClick={() => alElegir(i)}>{cas.valor}</button>
          : <span key={cas.id} className={"nv-cas dsp" + (cas.usada ? " usada" : "")}>{cas.usada ? "" : cas.valor}</span>;
      }))}
    </div>
  );
}

/** La pregunta abierta o ya contestada (con la respuesta). */
function Pregunta({ t, grande, respuesta }: { t: EstadoJeopardy; grande?: boolean; respuesta?: string }) {
  const et = t.etapa;
  if (et.e !== "pregunta" && et.e !== "visto") return null;
  const cas = t.casillas[et.casilla]!;
  return (
    <div className={"nv-pregunta" + (grande ? " grande" : "")}>
      <span className="nv-cab dsp">{cas.categoria} · {cas.valor}</span>
      <p className="nv-texto dsp">{cas.pregunta}</p>
      {et.e === "visto" && <p className="nv-resultado dsp" role="status">{et.acerto ? `¡Acertó ${nombreP(t, et.acerto)}! +${cas.valor}` : "Nadie acertó"}</p>}
      {(et.e === "visto" ? et.respuesta : respuesta) && <p className="nv-respuesta">Respuesta: <b>{et.e === "visto" ? et.respuesta : respuesta}</b></p>}
    </div>
  );
}

const linea = (t: EstadoJeopardy) =>
  t.etapa.e === "elegir" ? `Elige ${nombreP(t, t.participantes[t.turno]?.id)}` : t.etapa.e === "final" ? "¡Se acabó el tablero!" : "";

export function TvJeopardy({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const t = v.navidad as EstadoJeopardy;
  const abierta = t.etapa.e === "pregunta" || t.etapa.e === "visto";
  return (
    <section className="nv-juego nv-tv" aria-label="Jeopardy navideño">
      <h2 className="nv-titulo dsp"><Ico id="arbol" color /> Jeopardy navideño</h2>
      {abierta ? <Pregunta t={t} grande /> : <p className="nv-linea dsp" role="status">{linea(t)}</p>}
      {t.etapa.e === "elegir" && <Tablero t={t} />}
      <div className={t.etapa.e === "final" ? "nv-final" : undefined}><Marcador t={t} v={v} miembros={miembros} /></div>
    </section>
  );
}

export function CelularJeopardy({ v, mi, controlar }: { v: Publico; mi: MiVista; controlar?: Controlar }) {
  const t = v.navidad as EstadoJeopardy;
  const et = t.etapa;
  const respuesta = (mi.mio as { respuesta?: string } | null)?.respuesta;
  if (!controlar) return (
    <section className="nv-juego nv-cel" aria-label="Jeopardy navideño">
      {et.e === "pregunta" || et.e === "visto" ? <Pregunta t={t} /> : <><p className="nv-linea dsp" role="status">{linea(t)}</p><Tablero t={t} /></>}
      <Marcador t={t} />
      <p className="a-suave nv-nota">El anfitrión lleva el juego.</p>
    </section>
  );
  return (
    <section className="nv-juego nv-cel" aria-label="Jeopardy navideño">
      {et.e === "elegir" && <><p className="nv-linea dsp" role="status">{linea(t)}: toca su casilla</p><Tablero t={t} alElegir={i => controlar("navidad-elegir", { casilla: i })} /></>}
      {et.e === "final" && <p className="nv-linea dsp" role="status">{linea(t)}</p>}
      {(et.e === "pregunta" || et.e === "visto") && <Pregunta t={t} respuesta={respuesta} />}
      {et.e === "pregunta" && (
        <div className="nv-robar">
          <span className="nv-et">Léela en voz alta. ¿Quién acertó?</span>
          <div className="nv-botones">
            {t.participantes.map(p => <button key={p.id} type="button" className="nv-btn" onClick={() => controlar("navidad-acerto", { quien: p.id })}><b>{p.nombre}</b></button>)}
            <button type="button" className="nv-btn nadie" onClick={() => controlar("navidad-nadie")}><b>Nadie</b></button>
          </div>
        </div>
      )}
      {et.e === "visto" && <div className="nv-pie"><BotonMando b="x" grande className="pt-momento" onClick={() => controlar("navidad-seguir")}>Seguir</BotonMando></div>}
      <Marcador t={t} />
    </section>
  );
}
