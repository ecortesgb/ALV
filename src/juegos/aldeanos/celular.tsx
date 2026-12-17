// Aldeanos en el celular: arriba la aldea en 3D con la luz que toca; tu papel detrás de la huella; abajo, lo que te toca
// hacer en cada etapa. De noche todos tocan a alguien (para que nadie sepa quién tiene poder); de día se vota.
// Sin bajar: elegir abre un panel sobre la aldea y el final se desliza a los lados.
import { useEffect, useRef, useState } from "react";
import { colorDe } from "../../app/colorJugador";
import type { PrivadoAldeano } from "../../engine/aldeanos";
import { SALTAR_VOTO } from "../../engine/partida";
import { ElegirEnAnillo } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import type { MiVista } from "../general/celular";
import { Posiciones } from "../general/Copas";
import { RelojTurno } from "../general/RelojTurno";
import { nombreDe, type Publico } from "../general/texto";
import { LectorHuella } from "../impostor/papelNave";
import { EscenaAldea } from "./escena";
import { CastigosAldeanos, FinAldeanos } from "./fin";
import { desenlaceAldeanos, ganoYo, kickAldea, luzDe, objetivos, puedeReanimar, revAldeanos, valorNoche, vivosDe } from "./logica";
import { AnuncioNoche, TarjetaPapel, useAnuncioNoche, useTrasRevelar } from "./papel";
import "./aldeanos.css";

type Mandar = (tipo: "contestar" | "carta" | "pista", datos: Record<string, unknown>) => Promise<boolean>;

export function CelularAldeanos({ v, mi, miembros, mandar }: { v: Publico; mi: MiVista; miembros: Miembro[]; mandar: Mandar }) {
  const yo = mi.yo, a = v.aldeanos!;
  const ids = v.jugadores.map(j => j.id);
  const figura = (id: string) => miembros.find(m => m.id === id)?.figura;
  const mio = (mi.mio ?? null) as PrivadoAldeano | null;
  const fuera = a.eliminados.includes(yo);
  const vivos = vivosDe(ids, a);
  const revelada = v.fase === "revelada";
  const r = revAldeanos(v);
  const anuncio = useAnuncioNoche(v);
  const finListo = useTrasRevelar(v, 3600);
  // Segunda vuelta (Elías, 16 dic): un empate de día se vota otra vez entre los empatados, que no votan.
  const candidatos = v.desempate?.candidatos;
  const soyCandidato = !!candidatos?.includes(yo);
  const clave = `${v.ronda}-${a.etapa}${candidatos ? "-2" : ""}-${yo}`;
  const [enviado, setEnviado] = useState<string | null>(null), [reanimar, setReanimar] = useState(false), [voto, setVoto] = useState<string | null>(null);
  useEffect(() => { setEnviado(null); setReanimar(false); setVoto(null); }, [clave]);
  const yaEnvie = v.contestaron.includes(yo) || enviado === clave;
  const meToca = !revelada && !v.pausada && v.fase === "contestando" && v.esperados.includes(yo) && !fuera;
  const elige = meToca && !yaEnvie && (a.etapa === "noche" || a.etapa === "votar" || a.etapa === "disparo");
  const faltan = v.esperados.filter(j => !v.contestaron.includes(j)).length;
  const luz = luzDe(v);
  const puntos = v.puntos[yo] ?? 0;
  const txtPuntos = `Llevas ${puntos} ${puntos === 1 ? "punto" : "puntos"}`;

  const enviar = async (valor: unknown, quien: string | null) => {
    if (yaEnvie) return;
    setEnviado(clave); setVoto(quien);
    if (!(await mandar("contestar", { valor }))) { setEnviado(null); setVoto(null); }
  };

  // Final: páginas que se deslizan (resultado, castigo, posiciones), cuando ya se vio la caída o la salida.
  if (revelada && r.fin && finListo) {
    const gano = ganoYo(r, yo);
    const paginas: { id: string; titulo: string; cuerpo: JSX.Element }[] = [
      { id: "res", titulo: "Resultado", cuerpo: <><FinAldeanos v={v} miembros={miembros} modo="celular" yo={yo} sinCastigos /><p className={"nv-gane dsp" + (gano ? " si" : "")}>{gano ? "¡Ganaste!" : "Perdiste esta"} <small>· {puntos} {puntos === 1 ? "punto" : "puntos"}</small></p></> },
    ];
    if (Object.keys(r.castigos ?? {}).length) paginas.push({ id: "cas", titulo: "Castigo", cuerpo: <CastigosAldeanos v={v} miembros={miembros} modo="celular" yo={yo} /> });
    paginas.push({ id: "pos", titulo: "Posiciones", cuerpo: <Posiciones v={v} miembros={miembros} /> });
    return (
      <section className="im-cel nv-cel nv-cel-fin al-cel-fin" aria-label="Final de Aldeanos"><PaginasFin paginas={paginas} /></section>
    );
  }

  // Lo que va abajo cuando no estás eligiendo.
  let accion: JSX.Element;
  if (revelada) {
    const d = desenlaceAldeanos(v);
    const votos = r.tipo === "dia" ? Object.entries(r.votos ?? {}).sort((x, y) => y[1] - x[1]) : [];
    accion = (
      <p className="nv-ac-t dsp">{d.titular}
        {d.detalle && <small>{d.detalle}</small>}
        {votos.length > 0 && <small>Votos: {votos.map(([id, n]) => `${nombreDe(v, id)} ${n}`).join(" · ")}{r.saltos ? ` · Nadie ${r.saltos}` : ""}</small>}
        <small>{txtPuntos}. {r.fin ? "Mira la pantalla." : "El anfitrión pasa a la siguiente ronda."}</small></p>
    );
  } else if (v.pausada) accion = <p className="nv-ac-t dsp">En pausa <small>El anfitrión detuvo la partida un momento.</small></p>;
  else if (fuera) accion = <p className="nv-ac-t dsp">Estás fuera <small>Ya no actúas ni votas. No hables hasta el final. Tu papel sigue en la huella.</small></p>;
  else if (a.etapa === "noche") accion = <p className="nv-ac-t dsp">Listo. Espera a que amanezca <small>Faltan {faltan} por tocar a alguien.</small></p>;
  else if (a.etapa === "discusion") accion = <p className="nv-ac-t dsp">¡Discutan! ¿Quién es el asesino? <small>El anfitrión abre la votación cuando quieran votar.</small></p>;
  else if (a.etapa === "votar" && soyCandidato) accion = <p className="nv-ac-t dsp">Empataste <small>Los demás votan otra vez entre ustedes. Faltan {faltan} por votar.</small></p>;
  else if (a.etapa === "votar") accion = <p className="nv-ac-t dsp">Tu voto: {voto === SALTAR_VOTO ? "Nadie" : voto ? nombreDe(v, voto) : "enviado"} <small>Faltan {faltan} por votar. {candidatos ? "Si vuelve a empatar, nadie sale." : "Con empate, se vota otra vez entre los empatados."}</small></p>;
  else if (a.etapa === "disparo") accion = a.tirador === yo
    ? <p className="nv-ac-t dsp">Elegiste a quién llevarte <small>Mira la pantalla.</small></p>
    : <p className="nv-ac-t dsp">{nombreDe(v, a.tirador)} era el Pistolero <small>Elige a quién se lleva.</small></p>;
  else accion = <p className="nv-ac-t dsp">Mira tu papel y toca «Ya lo vi» <small>Luego espera a que caiga la noche.</small></p>;

  return (
    <section className={"im-cel nv-cel nm-cel al-cel " + luz} aria-label="Aldeanos" data-luz={luz}>
      <EscenaAldea v={v} miembros={miembros} yo={yo} />
      <div className="nv-cel-cab">
        <span className="nv-cel-k">{kickAldea(a)}</span>
        <RelojTurno v={v} size="2.4em" />
      </div>
      {elige ? <PanelElegir v={v} yo={yo} mio={mio} vivos={a.etapa === "votar" && candidatos ? candidatos : vivos} figura={figura} clave={clave} reanimar={reanimar} setReanimar={setReanimar} enviar={enviar} />
        : <>
          <div className="nm-huella"><LectorHuella etiqueta="Mantén el dedo para ver tu papel" pide={["Tu papel", "Suelta"]}><TarjetaPapel v={v} mio={mio} modo="dia" /></LectorHuella></div>
          <div className="nv-accion">{accion}</div>
        </>}
      {anuncio && <AnuncioNoche modo="celular" />}
    </section>
  );
}

/** Elegir a alguien: sobre la aldea, con tu papel en la huella y las burbujas en anillo (un toque marca y el botón confirma). */
function PanelElegir({ v, yo, mio, vivos, figura, clave, reanimar, setReanimar, enviar }: {
  v: Publico; yo: string; mio: PrivadoAldeano | null; vivos: string[]; figura: (id: string) => Miembro["figura"] | undefined; clave: string;
  reanimar: boolean; setReanimar: (x: boolean) => void; enviar: (valor: unknown, quien: string | null) => void;
}) {
  const a = v.aldeanos!;
  const ids = v.jugadores.map(j => j.id);
  const lista = objetivos({ etapa: a.etapa, yo, vivos, mio });
  const votos = a.votosEnVivo ? Object.values(a.votosEnVivo) : [];
  const noche = a.etapa === "noche", dia = a.etapa === "votar";
  const titulo = noche ? `Noche ${a.noche}: elige a alguien` : dia ? (v.desempate ? `Empate: ${v.desempate.candidatos.map(c => nombreDe(v, c)).join(" o ")}. ¿Quién se va?` : "¿Quién se va de la aldea?") : `${nombreDe(v, yo)}, elige a quién te llevas`;
  const confirmar = noche ? "Elegir" : dia ? "Votar" : "Disparar";
  const gente = lista.map(id => ({ id, nombre: nombreDe(v, id), figura: figura(id), color: colorDe(id, ids),
    ...(dia && votos.filter(x => x === id).length > 0 ? { insignia: votos.filter(x => x === id).length } : {}) }));
  const alElegir = (id: string) => enviar(noche ? valorNoche(mio, id, reanimar) : dia ? id : { objetivo: id }, id);
  return (
    <section className="al-panel" aria-label={titulo}>
      <div className="al-panel-cab">
        <div className="nm-huella al-huella">
          <LectorHuella etiqueta="Mantén el dedo para ver tu papel" pide={["Tu papel", "Suelta"]}><TarjetaPapel v={v} mio={mio} modo={noche ? "noche" : "dia"} /></LectorHuella>
        </div>
        <div className="al-panel-t">
          <span className="a-kick">{kickAldea(a)}</span>
          <b className="dsp ol">{titulo}</b>
          {noche && puedeReanimar(mio) && (
            <label className="al-casilla"><input type="checkbox" checked={reanimar} onChange={e => setReanimar(e.target.checked)} /> Usar mi salvada esta noche</label>
          )}
        </div>
      </div>
      <ElegirEnAnillo clave={clave} titulo={noche ? "Toca a alguien" : dia ? "¿Quién?" : "¿A quién?"} confirmar={confirmar} alElegir={alElegir} ancho={300} gente={gente} />
      {dia && <button type="button" className="nv-saltar al-nadie" onClick={() => enviar(SALTAR_VOTO, SALTAR_VOTO)}>No votar a nadie</button>}
      {mio?.rol === "paramedico" && noche && !puedeReanimar(mio) && <small className="al-nota">Ya usaste tu salvada: tu toque solo despista.</small>}
    </section>
  );
}

/** Final en páginas que se deslizan a los lados (sin bajar): pestañas arriba, deslizar o tocarlas. */
function PaginasFin({ paginas }: { paginas: { id: string; titulo: string; cuerpo: JSX.Element }[] }) {
  const [i, setI] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const ir = (n: number) => { const c = caja.current; if (c) c.scrollTo({ left: n * c.clientWidth, behavior: "smooth" }); };
  return (
    <div className="nv-pags">
      <div className="nv-pags-tabs" role="tablist">
        {paginas.map((p, n) => <button key={p.id} type="button" role="tab" aria-selected={i === n} className={i === n ? "on" : ""} onClick={() => ir(n)}>{p.titulo}</button>)}
      </div>
      <div ref={caja} className="nv-pags-caja" onScroll={e => { const c = e.currentTarget; setI(Math.round(c.scrollLeft / Math.max(1, c.clientWidth))); }}>
        {paginas.map(p => <div key={p.id} className="nv-pag" role="tabpanel" aria-label={p.titulo}>{p.cuerpo}</div>)}
      </div>
      {paginas.length > 1 && <span className="nv-pags-pista" aria-hidden="true">{i < paginas.length - 1 ? `Desliza → ${paginas[i + 1]!.titulo}` : "← Desliza para volver"}</span>}
    </div>
  );
}
