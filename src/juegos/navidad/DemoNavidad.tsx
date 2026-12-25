// La animación de cómo se juega un juego navideño: tres de los personajes de la partida actúan cada paso (content/demoNavidad.ts).
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { DEMO_NAVIDAD } from "../../content/demoNavidad";
import { srcArte } from "../../pantallas/TarjetasConfig";
import { Elenco } from "../../pantallas/comun";
import { Escena3D } from "../../app/figura3d";
import { Ico } from "../../ds/Ico";
import type { Miembro } from "../../servicios/enlace";
import { leerV3, trajeDe, useCatalogoV3 } from "../../personajes/integracion";
import "./demo.css";

const PASO_MS = 2600;
const SUPLENTES = ["mujer-maravilla", "capitan-america", "deadpool"];
export function DemoNavidad({ juego, arte, gente, gano }: { juego: string; /** Ya se está jugando: quien acaba de ganar un punto festeja. */ gano?: string; arte?: string; gente: readonly (Pick<Miembro, "id" | "nombre"> & Partial<Pick<Miembro, "figura">>)[] }) {
  const pasos = DEMO_NAVIDAD[juego]!, [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN(x => x + 1), PASO_MS); return () => clearInterval(t); }, []);
  // Siempre tres, y siempre personajes del catálogo: si faltan, o alguien no ha elegido el suyo, entran los suplentes.
  const cat = useCatalogoV3(), quienes = gente.map(g => g.id).join();
  const tres = useMemo(() => SUPLENTES.map((sup, i) => {
    const m = gente[i], suya = m?.figura && leerV3(m.figura) ? m.figura : null;
    return { id: `demo-${i}-${m?.id ?? "x"}`, figura: suya ?? ((cat && trajeDe(cat, sup)) as Miembro["figura"]) ?? m?.figura };
  }), [quienes, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = pasos[n % pasos.length]!;
  const suyo = gano ? gente.findIndex(g => g.id === gano) : -1;
  const momentos = useMemo(() => suyo >= 0 && suyo < 3 ? [{ id: tres[suyo]!.id, cual: "victoria" as const, n: n + 1 }] : juego === "regalos"
    ? tres.map((q, i) => ({ id: q.id, cual: p.hacen.find(([quien]) => quien === i)?.[1] ?? "espera" as const, n: n + 1 }))
    : p.hacen.map(([q, cual]) => ({ id: tres[q]!.id, cual, n: n + 1 })), [n, tres, suyo, juego]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={"dn" + (juego === "regalos" ? " dn-regalos" : "") + (p.efecto ? ` con-${p.efecto}` : "")} aria-label={`Así se juega: ${p.pie}`}>
      {arte && <div className="dn-fondo" aria-hidden="true" style={{ backgroundImage: `url("${srcArte(arte)}")` }} />}
      <div className="dn-gente">{juego === "regalos"
        ? <Escena3D figuras={tres.map((q, columna) => ({ ...q, columna }))} momentos={momentos} modo="sala" columnas={3} sinPedestal alto="100%" />
        : <Elenco gente={tres} momentos={momentos} alto="100%" />}</div>
      <div className="dn-capa" aria-hidden="true">
        {p.sobre && <span className="dn-sobre" key={`${p.sobre.ico}-${n}`} style={{ "--en": p.sobre.en } as CSSProperties}><Ico id={p.sobre.ico} color /></span>}
        {p.efecto === "notas" && [0, 1, 2, 3, 4].map(i => <i key={i} className="dn-nota" style={{ "--i": i } as CSSProperties} />)}
        {p.efecto === "momia" && [0, 1, 2, 3, 4].map(i => <i key={i} className="dn-tira" style={{ "--i": i } as CSSProperties} />)}
        {p.efecto === "galleta" && <i className="dn-galletita" key={n} />}
        {p.efecto === "tablero" && <span className="dn-tablero">{Array.from({ length: 15 }, (_, i) => <i key={i} className={i === 7 ? "si" : ""}>{(Math.floor(i / 5) + 1) * 100}</i>)}</span>}
      </div>
      <p className="dn-pie" key={n}>{p.pie}</p>
    </div>
  );
}
