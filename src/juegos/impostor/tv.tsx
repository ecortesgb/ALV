// El impostor en la Pantalla, como la lámina de los juegos de mesa (Elías, 27 dic 2026): quien habla pasa al frente y cada quien
// lleva su palabra en un globo; al votar, todos con sus votos; en un empate, los dos empatados frente a frente.
// Recibe SOLO la vista pública: los papeles y la palabra salen hasta que la partida los revela.
import type { CSSProperties } from "react";
import type { Momento } from "../../app/figura3d";
import { SALTAR_VOTO } from "../../engine/partida";
import { PantallaLamina, type DeCada } from "../../pantallas/Lamina";
import { Ico } from "../../ds/Ico";
import type { Miembro } from "../../servicios/enlace";
import { RelojTurno } from "../general/RelojTurno";
import { desenlaceImpostor, nombreDe, ultimaOportunidad, type Publico } from "../general/texto";
import { Cabeza, CastigosTv, Votos } from "../general/Asamblea";
import { ExpulsionNave, VictoriaNave, ganadores, revNave, usePasoExpulsion, votosVisibles } from "./nave";
import { AnuncioDiscusion, useAnuncioDiscusion } from "./papelNave";

export function TvImpostor({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const im = v.impostor!, r = revNave(v), revelada = v.fase === "revelada", todos = v.jugadores.map(j => j.id);
  const [paso, saltarVictoria] = usePasoExpulsion(v), anuncio = useAnuncioDiscusion(v), atrapado = ultimaOportunidad(v);
  const fin = revelada && !!r.fin, papeles = im.etapa === "papeles", votar = !revelada && im.etapa === "votar";
  // Siguen en escena quienes juegan y, al revelar, quien acaba de salir. En el final regresan todos.
  const ids = fin ? todos : todos.filter(id => !im.eliminados.includes(id) || revelada && r.eliminado === id);
  const habla = !revelada && im.etapa === "pistas" ? v.turnoDe : undefined, cand = votar ? v.desempate?.candidatos : undefined;
  const a = atrapado ? atrapado.jugador : fin ? undefined : revelada ? r.eliminado ?? undefined : habla ?? (cand?.length === 2 ? cand[0] : undefined), de = cand?.length === 2 ? cand[1] : undefined;
  const escena = fin ? "fila" : atrapado ? "reto" : de ? "duelo" : a ? "asamblea" : "votos";
  const visibles = votosVisibles(v), ganan = fin ? ganadores(v, r) : [], d = revelada ? desenlaceImpostor(v) : null;
  const nadie = visibles ? Object.values(visibles).filter(x => x === SALTAR_VOTO).length : r.saltos ?? 0, faltan = v.esperados.filter(j => !v.contestaron.includes(j)).length;
  const papel = (id: string) => (r.bufon === id ? "Bufón" : r.impostores?.includes(id) ? "Impostor" : "Civil");
  const momentos: { id: string; cual: Momento; n: number }[] = fin ? ids.filter(id => ganan.includes(id)).map(id => ({ id, n: v.ronda, cual: "victoria" }))
    : votar ? v.contestaron.map(id => ({ id, n: v.ronda, cual: "saludar" })) : [];
  const cada = (id: string): DeCada => {
    if (fin) return { clase: ganan.includes(id) ? "festeja" : "lamenta", dato: <b className="mf-pts">{papel(id)}</b> };
    const dijo = v.pistas[id], listo = papeles ? (im.vistos ?? []).includes(id) : votar && v.contestaron.includes(id);
    return { clase: id === habla ? "turno" : "", rol: id === habla ? "Le toca" : revelada && id === r.eliminado && !atrapado ? (r.secreto ? "¿Quién sabe?" : r.eraImpostor ? "¡Impostor!" : "Era civil") : undefined,
      globo: atrapado || id === habla || revelada && id === r.eliminado ? undefined : dijo && <span key={dijo}>{dijo}</span>,
      dentro: <>{listo && <span className="ms-insignia" aria-hidden="true"><Ico id="si" color /></span>}
        {(votar || revelada && !atrapado) && <Votos v={v} miembros={miembros} de={visibles ? Object.entries(visibles).filter(([, x]) => x === id).map(([j]) => j) : null} n={r.votos?.[id] ?? 0} />}</> };
  };
  const tema = `Tema: ${v.carta?.texto ?? ""} · ${im.total} ${im.total === 1 ? "impostor" : "impostores"}`;
  return (
    <PantallaLamina v={v} miembros={miembros} ids={ids} escena={escena} a={a} de={de} momentos={momentos} cada={cada} encima={<div className="lm-capa" style={{ "--oro": "#ffc21a" } as CSSProperties}>
      {anuncio && <AnuncioDiscusion modo="tv" />}
      {paso === "vuela" && <ExpulsionNave v={v} miembros={miembros} modo="tv" />}
      {paso === "victoria" && <VictoriaNave v={v} miembros={miembros} modo="tv" alSaltar={saltarVictoria} />}
    </div>}>
      <div className="tn-reloj"><RelojTurno v={v} size="14.4vh" /></div>
      {atrapado ? <article className="tn-carta lm-carta">
        <header><b>Última oportunidad</b><span>{nombreDe(v, atrapado.jugador)} elige en su celular</span></header>
        <p className="lm-pregunta">¿Cuál era la palabra?</p>
        <ul className="lm-opciones">{atrapado.opciones.map(p => <li key={p}>{p}</li>)}</ul>
      </article>
        : fin ? <CastigosTv titulo={d!.titular} detalle={d!.detalle} castigos={r.castigos} v={v} />
        : papeles ? <Cabeza titulo={`Hay ${im.total} ${im.total === 1 ? "impostor" : "impostores"}`} sub="Cada quien mira su papel en su celular" />
        : revelada ? <Cabeza titulo={d!.titular} sub={[d!.detalle, nadie > 0 && `Nadie: ${nadie} ${nadie === 1 ? "voto" : "votos"}`].filter(Boolean).join(" · ")} />
        : votar ? <Cabeza titulo={cand ? "¡Desempate!" : "¿Quién es el impostor?"} sub={`Voten en su celular · faltan ${faltan}${nadie ? ` · Nadie: ${nadie}` : ""}`} />
        : <Cabeza sub={tema} />}
    </PantallaLamina>
  );
}
