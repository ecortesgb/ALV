// Buscar en el mazo (△): por nombre, número o característica. Tapa solo el panel, nunca «Elegir». Al cerrar, el mazo se queda con lo encontrado.
import { useEffect, useRef, useState } from "react";
import { reintentarFoto } from "../app/portadas";
import { sonar } from "../app/sonido";
import { CATEGORIAS } from "../content/categoriasPersonajes";
import { NOMBRE_RAREZA, type Rareza } from "../content/rarezas";
import { Icono } from "../ds";
import { BotonMando } from "../pantallas/azotea/Mando";
import { nombreSaga } from "./galeriaDatos";
import { conSegmentos, cuantos, figuraPara, filtrarMazo, sinSegmentos, type FiltroMazo } from "./mazoDatos";
import type { Bando, Id } from "./tipos";
import type { Principal } from "./variantes";

export const ROLES: readonly { id: Bando; nombre: string }[] = [{ id: "heroe", nombre: "Héroes" }, { id: "villano", nombre: "Villanos" }, { id: "otro", nombre: "Otros" }];
const RAREZAS = Object.keys(NOMBRE_RAREZA) as Rareza[];

export function BuscarMazo({ todos, inicial, saga, actual, puedeUsar, alCerrar }: {
  todos: readonly Principal[]; inicial: FiltroMazo; saga: Id; actual: Principal; puedeUsar: (id: Id) => boolean; /** Con quién se queda, si tocó a uno. */ alCerrar: (f: FiltroMazo, quien?: Principal) => void;
}) {
  const [f, setF] = useState(inicial), caja = useRef<HTMLInputElement>(null);
  // En celular no se abre el teclado solo: taparía los segmentos.
  useEffect(() => { if (matchMedia("(hover: hover) and (pointer: fine)").matches) caja.current?.focus(); }, []);
  const l = filtrarMazo(todos, f), poner = (c: Partial<FiltroMazo>) => { sonar("tic"); setF({ ...f, ...c }); };
  const soloTexto = { ...sinSegmentos(null), texto: f.texto }, sueltos = l.length || !f.texto.trim() ? 0 : filtrarMazo(todos, soloTexto).length;
  const fila = <K extends "saga" | "rol" | "categoria" | "rareza">(nombre: string, clave: K, opciones: readonly { id: FiltroMazo[K]; nombre: string }[]) => <div className="bm-fila" role="group" aria-label={nombre}>
    <small aria-hidden="true">{nombre}</small><div className="sp-corre">{opciones.map(o => { const si = f[clave] === o.id, n = cuantos(todos, f, { [clave]: o.id }); return <button key={o.id ?? "todas"} type="button" aria-pressed={si} disabled={!si && !n}
      onClick={() => poner({ [clave]: si && clave !== "saga" ? null : o.id })}>{o.nombre}<b>{n}</b></button>; })}</div></div>;
  return <div className="sp-todos bm" role="dialog" aria-modal="true" aria-label="Buscar personaje">
    <header>
      <input ref={caja} type="search" aria-label="Nombre, número o característica" placeholder="Nombre, número o característica" maxLength={60} value={f.texto} enterKeyHint="search"
        onChange={e => setF({ ...f, texto: e.target.value, saga: e.target.value.trim() ? null : f.saga })} onKeyDown={e => { if (e.key === "Enter" && l.length) alCerrar(f); }} />
      <BotonMando b="o" onClick={() => alCerrar(l.length ? f : inicial)}>Cerrar</BotonMando>
    </header>
    {fila("Dónde", "saga", [{ id: null, nombre: "Todo ALV" }, { id: saga, nombre: nombreSaga(saga) }])}
    {fila("Rol", "rol", ROLES)}
    {fila("Tipo", "categoria", CATEGORIAS)}
    {fila("Rareza", "rareza", RAREZAS.map(id => ({ id, nombre: NOMBRE_RAREZA[id] })))}
    <div className="bm-cuenta"><p role="status">{l.length === 1 ? "1 personaje" : `${l.length} personajes`}</p>
      {conSegmentos(f) && <button type="button" className="sp-voltear" onClick={() => { sonar("tic"); setF(sinSegmentos(f.saga)); }}>Quitar filtros</button>}</div>
    {l.length ? <div className="sp-rejilla">
      {l.map(p => { const t = figuraPara(p, f, puedeUsar), tiene = puedeUsar(t.id); return <button key={p.id} type="button" className="sp-quien" aria-pressed={p === actual} title={p.nombre} aria-label={p.nombre + (tiene ? "" : ", por conseguir")} onClick={() => alCerrar(f, p)}>
        {t.foto && <img className={tiene ? undefined : "sp-sombra"} src={t.foto} alt="" loading="lazy" decoding="async" draggable={false} onError={reintentarFoto} />}
        {!tiene && <i aria-hidden="true"><Icono id="lock" /></i>}</button>; })}
    </div> : <div className="bm-nada"><p>Nadie coincide{f.texto.trim() ? ` con «${f.texto.trim()}»` : ""}.</p>
      {sueltos > 0 && <button type="button" className="sp-voltear" onClick={() => { sonar("tic"); setF(soloTexto); }}>Ver {sueltos} sin filtros</button>}</div>}
  </div>;
}
