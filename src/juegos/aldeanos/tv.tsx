// Aldeanos en la Pantalla, como la lámina de los juegos de mesa (Elías, 27 dic 2026): el pueblo de pie frente a la aldea; a quien
// muere, sacan o dispara lo ponen al frente. Recibe SOLO la vista pública: los papeles salen hasta que la partida los revela.
import type { Momento } from "../../app/figura3d";
import { Ico } from "../../ds/Ico";
import { SALTAR_VOTO } from "../../engine/partida";
import { PantallaLamina, type DeCada } from "../../pantallas/Lamina";
import type { Miembro } from "../../servicios/enlace";
import { Cabeza, CastigosTv, Votos } from "../general/Asamblea";
import { RelojTurno } from "../general/RelojTurno";
import { nombreDe, type Publico } from "../general/texto";
import { NOMBRE_ROL, cuantosAsesinos, desenlaceAldeanos, luzDe, revAldeanos, salidoDe, tituloFin } from "./logica";
import { AnuncioNoche, useAnuncioNoche, useTrasRevelar } from "./papel";

export function TvAldeanos({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const a = v.aldeanos!, r = revAldeanos(v), revelada = v.fase === "revelada", todos = v.jugadores.map(j => j.id);
  const anuncio = useAnuncioNoche(v), fin = useTrasRevelar(v, 3600) && revelada && !!r.fin, salido = salidoDe(v)?.id;
  const ids = fin ? todos : todos.filter(id => !a.eliminados.includes(id) || salido === id || revelada && r.tirador === id || a.etapa === "disparo" && a.tirador === id);
  const votar = !revelada && a.etapa === "votar", dia = revelada && r.tipo === "dia", cand = votar ? v.desempate?.candidatos : undefined;
  // Protagonistas: los dos empatados, quien dispara y a quien se lleva, o quien salió.
  const tira = a.etapa === "disparo" || r.tipo === "disparo" ? r.tirador ?? a.tirador ?? undefined : undefined;
  const p1 = fin ? undefined : tira ?? salido ?? (cand?.length === 2 ? cand[0] : undefined), p2 = fin ? undefined : tira && salido !== tira ? salido : cand?.length === 2 ? cand[1] : undefined;
  const vivos = a.votosEnVivo ?? (dia ? v.votosDe : undefined) ?? null, faltan = v.esperados.filter(j => !v.contestaron.includes(j)).length;
  const nadie = vivos ? Object.values(vivos).filter(x => x === SALTAR_VOTO).length : r.saltos ?? 0, d = revelada ? desenlaceAldeanos(v) : null;
  const gana = (id: string) => (r.papeles?.[id] === "asesino") === (r.fin === "asesinos");
  const momentos: { id: string; cual: Momento; n: number }[] = fin ? ids.filter(gana).map(id => ({ id, n: v.ronda, cual: "victoria" })) : [];
  const cada = (id: string): DeCada => {
    if (fin) return { clase: gana(id) ? "festeja" : "lamenta", dato: <b className="mf-pts">{r.papeles?.[id] ? NOMBRE_ROL[r.papeles[id]!] : ""}</b> };
    const listo = a.etapa === "papeles" ? (a.vistos ?? []).includes(id) : votar && v.contestaron.includes(id);
    return { rol: id === tira ? "Pistolero" : id === salido && r.papel ? NOMBRE_ROL[r.papel] : undefined,
      dentro: <>{listo && <span className="ms-insignia" aria-hidden="true"><Ico id="si" color /></span>}
        {(votar || dia) && <Votos v={v} miembros={miembros} de={vivos ? Object.entries(vivos).filter(([, x]) => x === id).map(([j]) => j) : null} n={r.votos?.[id] ?? 0} />}</> };
  };
  const conNadie = nadie ? ` · Nadie: ${nadie}` : "";
  return (
    <PantallaLamina v={v} miembros={miembros} ids={ids} escena={fin ? "fila" : p1 && p2 ? "duelo" : p1 ? "asamblea" : "votos"} a={p1} de={p2} momentos={momentos} cada={cada}
      clase={" luz-" + luzDe(v)} encima={anuncio && <div className="lm-capa"><AnuncioNoche modo="tv" /></div>}>
      <div className="tn-reloj"><RelojTurno v={v} size="14.4vh" /></div>
      {fin ? <CastigosTv titulo={tituloFin(r.fin!, a.asesinos)} castigos={r.castigos} v={v} />
        : revelada ? <Cabeza titulo={d!.titular} sub={(d!.detalle ?? "") + conNadie || undefined} />
        : a.etapa === "papeles" ? <Cabeza titulo={`Hay ${cuantosAsesinos(a.asesinos)}`} sub="Cada quien mira su papel en su celular" />
        : a.etapa === "noche" ? <Cabeza titulo="Cae la noche" sub={`Todos tocan a alguien en su celular · faltan ${faltan}`} />
        : a.etapa === "discusion" ? <Cabeza titulo="¡Discutan!" sub="¿Quién es el asesino?" />
        : votar ? <Cabeza titulo={cand ? "¡Desempate!" : "¿Quién se va?"} sub={`Voten en su celular · faltan ${faltan}${conNadie}`} />
        : <Cabeza titulo={`${nombreDe(v, a.tirador)} era el Pistolero`} sub="Elige a quién se lleva" />}
    </PantallaLamina>
  );
}
