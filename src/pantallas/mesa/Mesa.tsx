// El Coleccionador (Elías, 31 dic 2026: «una baraja física que puedo manipular», no «otro catálogo de tarjetas»): todas las cartas sobre
// una mesa 3D, repartidas en mazos que se abren, se extienden, se arrastran y se juntan. El álbum es el libro que está en la misma mesa.
// Aquí van los datos, los letreros y los botones; lo que se mueve está en nucleoMesa.ts y lo que se dibuja, en escena.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { versionPortadas } from "../../app/portadas";
import { atras, ir } from "../../app/rutas";
import { useSesion } from "../../app/sesion";
import { sonar } from "../../app/sonido";
import { NOMBRE_EDICION } from "../../content/cartasV2";
import { banderaV3, cartasUnicas, nombreSaga, principales, subsagaDe, tarjetas, useEstadoCatalogoV3 } from "../../personajes/integracion";
import { fondoDe } from "../../personajes/niveles/paraAlbum";
import { cargarTienda, marcarVistas, useTienda } from "../../servicios/tienda";
import { ambienteDe } from "../album/ambientes";
import { sitioDe } from "../album/sitios";
import { BotonAtras, Ficha, Gatillo } from "../azotea/Mando";
import { Biblioteca } from "../Coleccion";
import { leerColocadas, primeraVez } from "./libroDatos";
import { armarAlbum, avance, type CartaAlbum } from "../coleccionDatos";
import { Marco } from "../comun";
import { usePuedeUsar } from "../lobby/ElegirTraje";
import { abreEscena } from "./escena";
import { Figura } from "./Figura";
import { conFavoritas, FAVORITAS, guardaDe, leerCuidado, leerMontones, NOMBRE_AGRUPA, porSagas, repartir, soloMias, type Agrupa, type Cuidado, cuidar, figuraDe } from "./mesaDatos";
import { creaNucleo, type Estado, type NucleoMesa, type Recuerdo, type Tecla } from "./nucleoMesa";
import { paso } from "./paso";
import "./mesa.css";

const FICHA: Readonly<Partial<Record<Tecla, "x" | "o" | "c" | "t" | "sel">>> = { a: "x", b: "o", x: "c", y: "t", v: "sel" };
const AGRUPAS: readonly Agrupa[] = ["sagas", "rarezas", "tipos", "repetidas"], RECUERDO = "alv-mesa-donde";
const leerRecuerdo = (): Recuerdo | null => { try { const r = JSON.parse(sessionStorage.getItem(RECUERDO) ?? "null") as Partial<Recuerdo> | null; return r && AGRUPAS.includes(r.agrupa!) && Array.isArray(r.ruta) ? { agrupa: r.agrupa!, ruta: r.ruta.filter(x => typeof x === "string"), abanico: r.abanico ?? null, carta: r.carta ?? null } : null; } catch { return null; } };
const anota = (donde: Storage, k: string, v: unknown) => { try { donde.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: vale solo para esta visita */ } };

const claveCuida = (uid: string | null | undefined) => `alv-mesa-cuida-${uid ?? "yo"}`;
const cuidadoDe = (uid: string | null | undefined): Cuidado => { try { return leerCuidado(localStorage.getItem(claveCuida(uid))); } catch { return leerCuidado(null); } };

export function Mesa() {
  const t = useTienda(), puedeUsar = usePuedeUsar(true), { uid } = useSesion(), { catalogo, estado: carga, reintentar } = useEstadoCatalogoV3();
  const lienzo = useRef<HTMLDivElement>(null), toca = useRef<HTMLDivElement>(null), letreros = useRef<HTMLDivElement>(null), nucleo = useRef<NucleoMesa | null>(null);
  const inicio = useRef(leerRecuerdo()).current, [agrupa, setAgrupa] = useState<Agrupa>(inicio?.agrupa ?? "sagas"), [e, setE] = useState<Estado | null>(null), [sin3d, setSin3d] = useState(false), [buscando, setBuscando] = useState(false);
  const dentro = useRef(false);
  useEffect(() => { dentro.current = true; paso.a = null; void cargarTienda(); return () => { dentro.current = false; setTimeout(() => { if (!dentro.current) marcarVistas(); }); }; }, []);

  const portadas = versionPortadas(), lista = useMemo(() => catalogo ? tarjetas(catalogo.catalogo) : [], [catalogo]), gente = useMemo(() => principales(lista), [lista]);
  const cartas = useMemo(() => armarAlbum(cartasUnicas(lista), t.cartas ?? {}, t.comodines, puedeUsar), [lista, t.cartas, t.comodines, t.personajes, t.catalogoPersonajes, portadas]); // eslint-disable-line react-hooks/exhaustive-deps
  const sagas = useMemo(() => porSagas(cartas, gente), [cartas, gente]), [cuida, setCuida] = useState(() => ({ uid, c: cuidadoDe(uid) }));
  const suyo = cuida.uid === uid ? cuida : { uid, c: cuidadoDe(uid) }; if (suyo !== cuida) setCuida(suyo);
  const { favoritas, guardadas } = suyo.c, mazos = useMemo(() => conFavoritas(soloMias(repartir(agrupa, cartas, sagas)), cartas, favoritas), [agrupa, cartas, sagas, favoritas]), enFunda = useMemo(() => new Set(guardadas), [guardadas]), queridas = useMemo(() => new Set(favoritas), [favoritas]), ediciones = useMemo(() => new Map(cartas.map(c => [c.clave, c.edicion] as const)), [cartas]);
  const cambiaCuidado = (k: string, que: keyof Cuidado) => { const c = cuidar(suyo.c, que, k); anota(localStorage, claveCuida(uid), c); setCuida({ uid, c }); };
  const total = avance(cartas), hay = !!catalogo && t.cartas !== null, clave = `alv-mesa-${uid ?? "yo"}`;

  const otroReparto = (d: number) => { const con = AGRUPAS.filter(a => soloMias(repartir(a, cartas, sagas)).length); setAgrupa(a => con[(con.indexOf(a) + d + con.length) % con.length] ?? "sagas"); sonar("barajar"); };
  // El núcleo se arma una sola vez y lee de aquí lo que cambia.
  const ahora = useRef({ sagas, cartas, mazos, agrupa, otroReparto, enFunda, queridas, ediciones, cambiaCuidado, catalogo }); ahora.current = { sagas, cartas, mazos, agrupa, otroReparto, enFunda, queridas, ediciones, cambiaCuidado, catalogo };
  useEffect(() => {
    if (!hay || !lienzo.current || !toca.current || !letreros.current) return;
    let vivo = true, cierra = () => {}; const mias = new Set(cartas.filter(c => c.mia).map(c => c.clave)); let guardado: string | null = null; try { guardado = localStorage.getItem(clave); } catch { /* sin almacenamiento */ }
    // Lo que ya estaba en su bolsa: la primera vez, todo menos lo recién ganado.
    const claveLibro = `alv-libro-${uid ?? "yo"}`; let antesPuestas: Set<string> | null = null; try { antesPuestas = leerColocadas(localStorage.getItem(claveLibro)); } catch { /* sin almacenamiento */ }
    const colocadas = antesPuestas ?? primeraVez(cartas, t.nuevas); if (!antesPuestas) anota(localStorage, claveLibro, [...colocadas]);
    void abreEscena(lienzo.current).then(E => {
      if (!vivo) { E.cierra(); return; }
      E.ambiente = c => { const s = c.tipo === "personaje" ? { saga: c.saga, sub: subsagaDe(c.id, c.saga)?.id } : sitioDe(c); return ambienteDe(s.saga, s.sub).color; };
      const n = nucleo.current = creaNucleo(E, toca.current!, letreros.current!, {
        mazos: () => ahora.current.mazos, agrupa: () => ahora.current.agrupa, cambiaAgrupa: d => ahora.current.otroReparto(d), inicio, montones: leerMontones(guardado, k => mias.has(k)),
        guarda: l => anota(localStorage, clave, l), recuerda: r => anota(sessionStorage, RECUERDO, r), alEstado: setE, salir: atras, libro: {
          sagas: () => ahora.current.sagas, colocadas: () => colocadas, coloca: l => { l.forEach(k => colocadas.add(k)); anota(localStorage, claveLibro, [...colocadas]); },
          figuraEnPie: () => { const c = ahora.current.cartas.find(x => x.clave === "personaje:iron-man" && x.mia), id = c && figuraDe(c, f => !!ahora.current.catalogo?.catalogo.has(f)); return c && id ? { id, color: ambienteDe(c.saga, subsagaDe(id, c.saga)?.id).color } : null; },
          otraSaga: k => ir("coleccion", k),
        },
        tapete: (lugar, color) => void E.tapete(fondoDe(lugar), color),
        ficha: c => { const a = "p." + c.id; paso.a = a; ir("coleccion", a); }, buscar: () => setBuscando(true), tieneFigura: c => !!figuraDe(c, id => !!ahora.current.catalogo?.catalogo.has(id)),
        guardaDe: k => { const { enFunda: g, ediciones: d } = ahora.current, x = d.get(k); return x && g.has(k) ? guardaDe(x) : null; }, esFavorita: k => ahora.current.queridas.has(k), cuida: (k, que) => ahora.current.cambiaCuidado(k, que),
      });
      if (import.meta.env.DEV) Object.assign(window, { mesaDev: { E, n } });
      cierra = () => { n.quita(); nucleo.current = null; E.cierra(); };
    }).catch(() => { if (vivo) setSin3d(true); });
    return () => { vivo = false; cierra(); };
  }, [hay, clave]); // eslint-disable-line react-hooks/exhaustive-deps
  const antes = useRef({ agrupa, mazos, enFunda });
  useEffect(() => { const a = antes.current; if (a.mazos === mazos && a.enFunda === enFunda) return; antes.current = { agrupa, mazos, enFunda }; nucleo.current?.refresca(a.agrupa !== agrupa); }, [mazos, agrupa, enFunda]);

  if (sin3d) return <Biblioteca alAtras={atras} />;
  const m = e?.mazo ?? null, c = e?.carta ?? null, idFigura = c ? figuraDe(c, id => !!catalogo?.catalogo.has(id)) : null, libro = e?.libro, cuenta = libro && !libro.entera ? libro : m ? { mias: m.cartas.length, total: m.total ?? m.cartas.length } : total, enRaiz = e?.nivel === "mazos" && !e.ruta.length && !libro;
  const haz = (k: Tecla) => nucleo.current?.haz(k), hombros = e && e.modo !== "dedo" && e.nivel !== "carta" && !enRaiz && !libro;
  return (
    <Marco clase="cmz" fondo={<></>} fijo={buscando && <Buscador cartas={cartas.filter(c => c.mia)} alCerrar={() => setBuscando(false)} alElegir={k => { setBuscando(false); nucleo.current?.ver(k); }} />}>
      <div className="cmz-caja" data-nivel={e?.nivel} data-figura={e?.figura ? "" : undefined} data-modo={e?.modo} data-sueltas={e?.sueltas && !libro ? "" : undefined} style={{ "--c": libro?.color ?? m?.color ?? "#ffd23f" } as CSSProperties}>
        <div ref={lienzo} className="cmz-lienzo" aria-hidden="true" />
        <div ref={toca} className="cmz-toca" role="application" aria-label={libro ? "Tu álbum. Jala la esquina de una hoja para pasarla; toca una bolsa para sacar su carta." : "Mesa con tus cartas. Toca un mazo para abrirlo; arrastra una carta para moverla."} />
        <div ref={letreros} className="cmz-letreros" />
        {e?.figura && c && catalogo && idFigura && <Figura id={idFigura} catalogo={catalogo} color={ambienteDe(c.saga, subsagaDe(idFigura, c.saga)?.id).color} />}
        {libro?.figura && catalogo && <div className="cmz-pagfigura" style={{ left: libro.figura.x, top: libro.figura.y, width: libro.figura.w, height: libro.figura.h }}><Figura id={libro.figura.id} catalogo={catalogo} color={libro.figura.color} /></div>}
        <header className="cmz-top">
          <BotonAtras onClick={() => haz("b")}>{enRaiz || !e ? "Atrás" : "Volver"}</BotonAtras>
          <nav className="cmz-ruta" aria-label="Dónde estás">
            <button type="button" disabled={enRaiz || !e} onClick={() => nucleo.current?.subeA(0)}>Mi colección</button>
            {e?.ruta.map((r, k) => <button key={k} type="button" disabled={(e.nivel === "mazos" || e.nivel === "libro") && k === e.ruta.length - 1} onClick={() => nucleo.current?.subeA(k + 1)}>{r}</button>)}
            {e && e.nivel !== "mazos" && !libro && <b>{m && m.nombre !== e.ruta.at(-1) ? m.nombre : m ? "Todas" : "Cartas sueltas"}</b>}
          </nav>
          {hay && m?.clave === FAVORITAS ? <p className="cmz-avance"><strong>★ {cuenta.mias}</strong></p> : hay && <p className="cmz-avance" aria-label={`Tienes ${cuenta.mias} de ${cuenta.total} cartas`}><strong>{cuenta.mias}<small>/{cuenta.total}</small></strong><i><u style={{ width: `${cuenta.total ? cuenta.mias / cuenta.total * 100 : 0}%` }} /></i></p>}
        </header>
        {!hay && <div className="cmz-espera" role="status">{carga === "cargando" || catalogo ? <p>Sacando tus cartas…</p> : <><p>Los personajes no están disponibles en esta sesión.</p>{banderaV3() && <button type="button" className="sm-b si" onClick={reintentar}>Reintentar</button>}</>}</div>}
        <p className="cmz-carta" aria-live="polite">{c && e?.nivel !== "mazos" && e?.nivel !== "libro" && <><b>{c.nombre}</b><span>{[NOMBRE_EDICION[c.edicion], c.tipo === "comodin" ? "Táctica" : nombreSaga(c.saga), c.cuantas > 1 ? `Tienes ${c.cuantas}` : ""].filter(Boolean).join(" · ")}</span>{e?.lugar && <em>{e.lugar[0]} de {e.lugar[1]}</em>}</>}</p>
        {e && <footer className="cmz-pie">
          {hombros && <span className="cmz-hombros" aria-hidden="true"><Gatillo b="l1" /><Gatillo b="r1" />Otro mazo</span>}
          {e.acciones.filter(a => a.tecla !== "b" || e.modo !== "dedo").map(a => { const f = FICHA[a.tecla], texto = a.tecla === "x" && enRaiz ? NOMBRE_AGRUPA[agrupa] : a.texto; return <button key={a.tecla} type="button" className="mn-b" tabIndex={-1} aria-label={a.tecla === "x" && enRaiz ? `Mazos: ${texto}. Cambiar` : undefined} onClick={a.hace}>{f && f !== "sel" && <Ficha b={f} />}{(a.tecla === "arr" || a.tecla === "aba") && <i className="cmz-cruz" data-hacia={a.tecla} aria-hidden="true" />}<b>{texto}</b></button>; })}
          {e.sueltas > 0 && e.nivel === "mazos" && !libro && !e.mano && <button type="button" className="mn-b" onClick={() => nucleo.current?.ordena()}><b>Guardar sueltas</b></button>}
        </footer>}
      </div>
    </Marco>
  );
}

const plano = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
/** Buscar una carta por su nombre: la saca de su mazo y la pone enfrente. */
function Buscador({ cartas, alElegir, alCerrar }: { cartas: readonly CartaAlbum[]; alElegir: (clave: string) => void; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null), [texto, setTexto] = useState("");
  useEffect(() => { const d = caja.current!; if (!d.open) d.showModal(); }, []);
  const q = plano(texto).trim(), salen = q ? cartas.filter(c => plano(c.nombre).includes(q)).slice(0, 8) : [];
  return <dialog ref={caja} className="cmz-busca" aria-label="Buscar una carta" onClose={alCerrar} onClick={e => { if (e.target === e.currentTarget) alCerrar(); }}>
    <form onSubmit={e => { e.preventDefault(); if (salen[0]) alElegir(salen[0].clave); }}>
      <input type="search" autoFocus maxLength={60} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Nombre de la carta" aria-label="Nombre de la carta" />
      <ul>{salen.map(c => <li key={c.clave}><button type="button" onClick={() => alElegir(c.clave)}><b>{c.nombre}</b><span>{NOMBRE_EDICION[c.edicion]}</span></button></li>)}</ul>
      {q && !salen.length && <p>No tienes ninguna carta con ese nombre.</p>}
      <div><button type="button" className="mn-b" data-b="t" onClick={() => ir("coleccion", "biblioteca")}><Ficha b="t" /><b>Ver lista completa</b></button><BotonAtras onClick={alCerrar}>Cerrar</BotonAtras></div>
    </form>
  </dialog>;
}
