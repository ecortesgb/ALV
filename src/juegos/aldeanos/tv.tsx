// Aldeanos en la Pantalla (TV o laptop). Recibe SOLO la vista pública: la aldea en 3D a pantalla completa, una franja
// arriba con lo que pasa y, según la etapa, quién ya vio su papel o el tablero de votos. Nunca lee nada privado.
import { colorDe } from "../../app/colorJugador";
import { SALTAR_VOTO } from "../../engine/partida";
import { Burbuja } from "../../pantallas/Identidad";
import type { Miembro } from "../../servicios/enlace";
import { RelojTurno } from "../general/RelojTurno";
import { nombreDe, type Publico } from "../general/texto";
import { EscenaAldea } from "./escena";
import { FinAldeanos } from "./fin";
import { cuantosAsesinos, desenlaceAldeanos, kickAldea, luzDe, revAldeanos, vivosDe } from "./logica";
import { AnuncioNoche, useAnuncioNoche, useTrasRevelar } from "./papel";
import "./aldeanos.css";

export function TvAldeanos({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  const a = v.aldeanos!;
  const ids = v.jugadores.map(j => j.id);
  const revelada = v.fase === "revelada";
  const r = revAldeanos(v);
  const anuncio = useAnuncioNoche(v);
  const finListo = useTrasRevelar(v, 3600);
  const luz = luzDe(v);
  const vistos = a.vistos ?? [];
  const faltan = v.esperados.filter(j => !v.contestaron.includes(j)).length;
  const figura = (id: string) => miembros.find(m => m.id === id)?.figura;
  const d = revelada ? desenlaceAldeanos(v) : null;

  let titulo: string, sub = "";
  if (revelada) { titulo = d!.titular; sub = r.fin ? "" : d!.detalle ?? ""; }
  else if (a.etapa === "papeles") { titulo = `Hay ${cuantosAsesinos(a.asesinos)} en la aldea`; sub = `Cada quien mira su papel en su celular · ${vistos.length} de ${ids.length} listos`; }
  else if (a.etapa === "noche") { titulo = "Cae la noche"; sub = `Cada quien toca a alguien en su celular · faltan ${faltan}`; }
  else if (a.etapa === "discusion") { titulo = "¡Discutan!"; sub = "¿Quién es el asesino?"; }
  else if (a.etapa === "votar" && v.desempate) { titulo = "¡Desempate!"; sub = `Empate entre ${v.desempate.candidatos.map(c => nombreDe(v, c)).join(" y ")}. Votan los demás · faltan ${faltan}`; }
  else if (a.etapa === "votar") { titulo = "¡A votar!"; sub = `¿Quién se va de la aldea? Voten en su celular · faltan ${faltan}`; }
  else { titulo = `${nombreDe(v, a.tirador)} era el Pistolero`; sub = "Elige a quién se lleva"; }

  // Tablero de votos: con votos a la vista, cuántos tiene cada quien; secretos, solo quién ya votó.
  const votando = !revelada && a.etapa === "votar";
  const diaRevelado = revelada && r.tipo === "dia";
  const enVivo = a.votosEnVivo;
  const conteo = (id: string) => diaRevelado ? r.votos?.[id] ?? 0 : enVivo ? Object.values(enVivo).filter(x => x === id).length : 0;
  const nadie = diaRevelado ? r.saltos ?? 0 : enVivo ? Object.values(enVivo).filter(x => x === SALTAR_VOTO).length : 0;
  const vivos = vivosDe(ids, a);
  const enTablero = diaRevelado ? ids.filter(id => vivos.includes(id) || r.eliminado === id) : vivos;

  return (
    <div className={"nv-tv nm-tv al-tv " + luz} data-luz={luz}>
      <EscenaAldea v={v} miembros={miembros} tv />
      <header className="nm-tv-cab">
        <span className="nv-kick">{kickAldea(a)}</span>
        <span className="nm-tv-t dsp ol">{titulo}</span>
        {sub && <span className="nv-pant-sub">{sub}</span>}
        <RelojTurno v={v} size="3.4em" />
      </header>
      {!revelada && a.etapa === "papeles" && (
        <ol className="nv-vistos-tv nm-tv-vistos" aria-label="Quién ya vio su papel">
          {ids.map(id => <li key={id} className={vistos.includes(id) ? "si" : ""}><Burbuja p={{ id, nombre: nombreDe(v, id), figura: figura(id), color: colorDe(id, ids), insignia: vistos.includes(id) ? "✓" : undefined }} tamano="4em" conNombre /></li>)}
        </ol>
      )}
      {(votando || diaRevelado) && (
        <ol className="nv-vistos-tv nm-tv-vistos al-tablero" aria-label="Votos">
          {enTablero.map(id => {
            const n = conteo(id);
            const insignia = n > 0 ? n : votando && !enVivo && v.contestaron.includes(id) ? "✓" : undefined;
            return <li key={id} className={(id === r.eliminado && diaRevelado ? "sale " : "") + "si"}><Burbuja p={{ id, nombre: nombreDe(v, id), figura: figura(id), color: colorDe(id, ids), insignia, apagada: diaRevelado && !vivos.includes(id) }} tamano="3.6em" conNombre /></li>;
          })}
          {(nadie > 0 || votando) && <li className="si al-nadie-tv"><b className="dsp">Nadie</b>{nadie > 0 && <span className="ide-b-ins dsp">{nadie}</span>}</li>}
        </ol>
      )}
      {anuncio && <AnuncioNoche modo="tv" />}
      {revelada && r.fin && finListo && <FinAldeanos v={v} miembros={miembros} modo="tv" />}
    </div>
  );
}
