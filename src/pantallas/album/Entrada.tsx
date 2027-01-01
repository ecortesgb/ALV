// La entrada del álbum (Elías, 31 dic 2026: «debería sentirse como un álbum físico interactivo, que agrupa todo»): un solo libro cerrado.
// La tapa se jala con el dedo o se abre con A; adentro está el índice con todas las sagas.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { reintentarFoto } from "../../app/portadas";
import { ir } from "../../app/rutas";
import { sonar } from "../../app/sonido";
import { estaCompleto, inclina } from "../albumMotion";
import { Argollas, SelloChico } from "../AlbumPiezas";
import { BotonMando } from "../azotea/Mando";
import { SeccionMenu } from "../SeccionMenu";
import { PasaHoja } from "./hoja";
import { Global, Pie, useDedo, type Cuenta } from "./Seccion";

export interface Renglon extends Cuenta { id: string; nombre: string; color: string; fondo: string; /** Su logo; sin él va el nombre. */ logo?: string; abrir: () => void }

/** La tapa: sigue al dedo y, pasada la tercera parte, se abre sola. */
function Tapa({ abierto, alAbrir, children }: { abierto: boolean; alAbrir: () => void; children: ReactNode }) {
  const desde = useRef<number | null>(null), movio = useRef(false), caja = useRef<HTMLButtonElement>(null), va = useRef(0);
  const pon = (v: number) => { va.current = v; const e = caja.current; if (!e) return; if (v) { e.dataset.jala = ""; e.style.setProperty("--abre", v.toFixed(3)); } else { delete e.dataset.jala; e.style.removeProperty("--abre"); } };
  const suelta = () => { if (desde.current === null) return; desde.current = null; const abre = va.current > .33; pon(0); if (abre) alAbrir(); };
  return <button ref={caja} type="button" className="ab-tapa" data-sin-clic data-b={abierto ? undefined : "x"} tabIndex={abierto ? -1 : 0} aria-hidden={abierto || undefined} aria-label="Abrir el álbum"
    onPointerDown={e => { if (e.button) return; desde.current = e.clientX; movio.current = false; }}
    onPointerMove={(e: PointerEvent<HTMLButtonElement>) => {
      if (desde.current === null) { inclina.onPointerMove(e); return; }
      const d = desde.current - e.clientX; if (!movio.current && Math.abs(d) < 8) return;
      if (!movio.current) { movio.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* un toque simulado no se puede tomar */ } inclina.onPointerLeave(e); }
      pon(Math.max(0, Math.min(1, d / (e.currentTarget.offsetWidth * 1.3))));
    }}
    onPointerUp={suelta} onPointerCancel={() => { desde.current = null; pon(0); }} onPointerLeave={inclina.onPointerLeave} onClick={() => { if (movio.current) { movio.current = false; return; } alAbrir(); }}>{children}</button>;
}

export function Entrada({ abierto, alAbrir, alCerrar, indice, total, gente, ultimo, primera, espera }: { abierto: boolean; alAbrir: () => void; alCerrar: () => void; indice: readonly Renglon[]; total: Cuenta; /** Quiénes salen en la primera página. */ gente: readonly string[];
  ultimo: { id: string; nombre: string; foto: string | null } | null; /** La saga que sigue al pasar la hoja. */ primera?: Renglon; /** En vez del índice, mientras carga. */ espera?: ReactNode }) {
  const dedo = useDedo(d => { if (d > 0) primera?.abrir(); else alCerrar(); }), caja = useRef<HTMLDivElement>(null), antes = useRef(abierto), [sube, setSube] = useState(!abierto);
  // Al abrirla, el control ya está en el índice; al cerrarla, en la tapa.
  useEffect(() => { if (antes.current === abierto) return; antes.current = abierto; setSube(true); const r = setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || caja.current?.contains(a)) caja.current?.querySelector<HTMLElement>(abierto ? "[data-primero]" : ".ab-tapa")?.focus({ preventScroll: true }); }, 60); return () => clearTimeout(r); }, [abierto]);
  const fuera = abierto ? {} : { inert: "" };
  return <SeccionMenu limpia clase="t-coleccionador ab ab-entrada" activa="coleccion" titulo="Álbum">
    <div ref={caja} className="ab-mesa" data-cerrado={abierto ? undefined : ""} style={{ "--sg": "#2f63ff", "--sg2": "#ffd23f", "--papel": "#141a3c", "--sep": "#2f63ff" } as CSSProperties}><div className={"ab-libro ab-portada ab-general" + (abierto ? " abierto" : "")}>
      <section className="ab-hoja izq ab-interior" aria-label="Tu álbum" {...fuera} {...dedo}>
        <h2>ALV Collection</h2>
        <div className="ab-interior-arte" aria-hidden="true">{gente.map(f => <img key={f} src={f} alt="" decoding="async" draggable={false} onError={reintentarFoto} />)}</div>
        <Global {...total} nombre="todo el álbum" />
        <div className="ab-accesos">
          {ultimo && <button type="button" className="ab-seguir" onClick={() => ir("coleccion", "p." + ultimo.id)}>{ultimo.foto && <img src={ultimo.foto} alt="" draggable={false} />}<span><small>Seguir en</small><b>{ultimo.nombre}</b></span></button>}
          <BotonMando b="t" onClick={() => ir("coleccion", "biblioteca")}>Biblioteca</BotonMando><BotonMando b="c" onClick={() => ir("tienda")}>Sobres</BotonMando>
        </div>
      </section>
      <Argollas />
      <section className="ab-hoja der" aria-label="Índice" {...fuera} {...dedo}>
        <h2 className="ab-indice-tit">Índice</h2>
        {espera ?? <div className="ab-indice" data-sube={sube || undefined}>{indice.map((r, k) => <button key={r.id} type="button" data-sin-clic data-primero={k ? undefined : ""} style={{ "--sg": r.color, "--k": k, "--lugar": `url("${r.fondo}")` } as CSSProperties} onClick={r.abrir}
          aria-label={`${r.nombre}, ${r.mias} de ${r.total}${r.nuevas ? `, ${r.nuevas} nuevas` : ""}`}>
          <span className="logo">{r.logo ? <img src={r.logo} alt="" draggable={false} /> : r.nombre}</span><span className="van"><b>{r.mias}</b>/{r.total}</span>{r.nuevas > 0 ? <i className="ab-mas" aria-hidden="true">+{r.nuevas}</i> : estaCompleto(r.mias, r.total) && <SelloChico />}
        </button>)}</div>}
      </section>
      <Tapa abierto={abierto} alAbrir={() => { sonar("tapa"); alAbrir(); }}>
        <span className="ab-tapa-giro"><span className="ab-tapa-frente"><i className="ab-studs" aria-hidden="true" /><i className="ab-tapa-luz" aria-hidden="true" /><b>ALV</b><em>Collection</em><small>{total.total ? `${total.mias} de ${total.total}` : "Tu universo"}</small></span>
          <span className="ab-tapa-dentro" aria-hidden="true" /></span>
      </Tapa>
    </div><PasaHoja /></div>
    <Pie oculto={!abierto} antes={{ nombre: "Cerrar", ir: () => { sonar("tapa"); alCerrar(); } }} despues={primera && { nombre: primera.nombre, ir: primera.abrir }} />
  </SeccionMenu>;
}
