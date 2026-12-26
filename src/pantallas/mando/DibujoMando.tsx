// El dibujo del mando con lo que hace cada botón (la lámina que aprobó Elías el 26 dic 2026). En pantallas angostas las
// líneas no caben: va el mando solo y abajo la lista.
import type { ReactNode } from "react";
import { BOTONES_MANDO, rotulos, srcLogo, type AjustesMando, type BotonFisico, type Control, type EscenaMando } from "../../app/mandoAjustes";
import { Ficha } from "../azotea/Mando";

const NOMBRE: Record<Control, string> = { pal: "Palanca izquierda", cruz: "Flechas", der: "Palanca derecha", x: "", o: "", c: "", t: "", l1: "L1", r1: "R1", sel: "SELECT", start: "START" };
/** Cómo se nombra un botón en una lista: su símbolo o sus letras. */
export const SelloBoton = ({ b }: { b: Control }) => b === "x" || b === "o" || b === "c" || b === "t" ? <Ficha b={b} /> : <span className="cmd-sello">{NOMBRE[b]}</span>;

const CUERPO = "M300 98Q340 88 420 92H640Q720 88 760 98Q822 112 846 190Q884 318 892 432Q894 512 838 514Q800 514 764 462Q730 424 684 424H376Q330 424 296 462Q260 514 222 514Q166 512 168 432Q176 318 214 190Q238 112 300 98z";
const TRAZO: Record<"x" | "o" | "c" | "t", string> = { x: "M-11-11 11 11M11-11-11 11", o: "M-13 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0", c: "M-12-12H12V12H-12z", t: "M0-14 15 11H-15z" };
const FICHA = { t: [748, 154, "#17a34a", "#0a6330"], c: [690, 212, "#ffc400", "#a87400"], o: [806, 212, "#e8242f", "#8d0f18"], x: [748, 270, "#1f63f2", "#103a9a"] } as const;

const Linea = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#7f86bd" strokeWidth="2" />;
const Texto = ({ x, y, a = "start", c = "#f6f7fb", children }: { x: number; y: number; a?: "start" | "middle" | "end"; c?: string; children: ReactNode }) => <text x={x} y={y} textAnchor={a} fill={c} className="cmd-t">{children}</text>;
const Palanca = ({ x, y, si }: { x: number; y: number; si: boolean }) => <g opacity={si ? 1 : .4}><circle cx={x} cy={y + 5} r="62" fill="#a4a9c4" /><circle cx={x} cy={y} r="62" fill="#1a1d3a" /><circle cx={x} cy={y} r="43" fill="#0d0e1a" /><circle cx={x} cy={y - 4} r="38" fill="#3b4176" /><circle cx={x} cy={y - 4} r="27" fill="#2c3160" /></g>;

/** `r` null: solo el mando, sin letreros. `sena`: el botón que se está cambiando. */
export function DibujoMando({ a, r, sena, className = "" }: { a: AjustesMando; r: Record<Control, string> | null; sena?: BotonFisico | null; className?: string }) {
  const hay = (k: Control) => !r || !!r[k], aro = (k: BotonFisico) => sena === k ? { stroke: "#ffc400", strokeWidth: 7 } : {}, tono = (k: BotonFisico) => ({ opacity: hay(k) ? 1 : .4 });
  return <svg className={"cmd-dibujo " + className} viewBox={r ? "0 12 1060 536" : "160 46 740 480"} role="img" aria-label={r ? "El mando con lo que hace cada botón" : "El mando"}>
    <path d="M262 96q8-34 52-36h70q20 0 24 24v24H258z" fill={sena === "l1" ? "#ffc400" : hay("l1") ? "#d9dced" : "#8d93b5"} /><path d="M798 96q-8-34-52-36h-70q-20 0-24 24v24h150z" fill={sena === "r1" ? "#ffc400" : hay("r1") ? "#d9dced" : "#8d93b5"} />
    <Texto x={335} y={88} a="middle" c="#0d0e1a">L1</Texto><Texto x={725} y={88} a="middle" c="#0d0e1a">R1</Texto>
    <path d={CUERPO} fill="#b9bdd3" transform="translate(0 8)" /><path d={CUERPO} fill="#f6f7fb" />
    <Palanca x={312} y={210} si={hay("pal")} /><Palanca x={635} y={338} si={hay("der")} />
    <g opacity={hay("cruz") ? 1 : .4}><circle cx="425" cy="343" r="66" fill="#a4a9c4" /><circle cx="425" cy="338" r="66" fill="#1a1d3a" /><path d="M405 280h40v38h38v40h-38v38h-40v-38h-38v-40h38z" fill="#3b4176" />{[0, 90, 180, 270].map(g => <path key={g} transform={`rotate(${g} 425 338)`} d="M417 302h16l-8-11z" fill="#fff" />)}</g>
    {(["t", "c", "o", "x"] as const).map(k => { const [x, y, c, o] = FICHA[k]; return <g key={k} {...tono(k)}><circle cx={x} cy={y + 6} r="31" fill={o} /><circle cx={x} cy={y} r="31" fill={c} {...(sena === k ? { stroke: "#0d0e1a", strokeWidth: 6 } : {})} /><path transform={`translate(${x} ${y})`} d={TRAZO[k]} fill="none" stroke={k === "c" ? "#0d0e1a" : "#fff"} strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" /></g>; })}
    <image href={srcLogo(a.logo)} x="491" y="112" width="78" height="78" />
    <g {...tono("sel")}><circle cx="462" cy="228" r="23" fill="#262a4d" {...aro("sel")} /><path d="M453 221h11v11h-11zM460 227h11v11h-11" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" /></g>
    <g {...tono("start")}><circle cx="598" cy="228" r="23" fill="#262a4d" {...aro("start")} /><path d="M589 220h18M589 228h18M589 236h18" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g>
    {r && <>
      {r.l1 && <><Linea d="M262 84H216" /><Texto x={208} y={91} a="end">{r.l1}</Texto></>}{r.r1 && <><Linea d="M798 84H844" /><Texto x={852} y={91}>{r.r1}</Texto></>}
      {r.pal && <><Linea d="M248 210H168" /><Partido x={160} y={217}>{r.pal}</Partido></>}
      {r.cruz && <><Linea d="M425 408V512" /><Texto x={425} y={537} a="middle">{r.cruz}</Texto></>}{r.der && <><Linea d="M635 402V512" /><Texto x={640} y={537} a="middle">{r.der}</Texto></>}
      {r.t && <><Linea d="M782 154H892" /><Texto x={900} y={161}>{r.t}</Texto></>}{r.o && <><Linea d="M840 212H892" /><Texto x={900} y={219}>{r.o}</Texto></>}
      {r.x && <><Linea d="M782 276H892" /><Texto x={900} y={283}>{r.x}</Texto></>}{r.c && <><Linea d="M690 246V318H892" /><Texto x={900} y={325}>{r.c}</Texto></>}
      <Linea d="M530 108V50" /><Texto x={530} y={40} a="middle" c="#ffd21a">Menú de ALV</Texto>
      {r.sel && <><Linea d="M443 214 414 170V34H400" /><Texto x={392} y={41} a="end" c="#ffd21a">SELECT · {r.sel}</Texto></>}{r.start && <><Linea d="M617 214 646 170V34H660" /><Texto x={668} y={41} c="#ffd21a">START · {r.start}</Texto></>}
    </>}
  </svg>;
}
/** A la izquierda del mando solo caben 160 unidades: lo largo va en renglones. */
function Partido({ x, y, children }: { x: number; y: number; children: string }) {
  const l: string[] = []; for (const p of children.split(" ")) { const u = l[l.length - 1]; if (u && (u + " " + p).length <= 16) l[l.length - 1] = u + " " + p; else l.push(p); }
  return <text x={x} y={y - (l.length - 1) * 12} textAnchor="end" fill="#f6f7fb" className="cmd-t">{l.map((t, i) => <tspan key={i} x={x} dy={i ? 24 : 0}>{t}</tspan>)}</text>;
}

/** El mando de una parte del juego: con líneas si caben, o el mando y la lista. */
export function LaminaMando({ a, e }: { a: AjustesMando; e: EscenaMando }) {
  const r = rotulos(e, a), lista = (["pal", "cruz", "der", ...BOTONES_MANDO] as Control[]).filter(k => r[k]);
  return <div className="cmd-lamina">
    <DibujoMando a={a} r={r} className="ancho" />
    <div className="cmd-corta"><DibujoMando a={a} r={null} /><ul>{lista.map(k => <li key={k} className={r[k].length > 20 || k === "pal" || k === "cruz" || k === "der" ? "ancha" : undefined}><SelloBoton b={k} /><span>{r[k]}</span></li>)}<li><img src={srcLogo(a.logo)} alt="Botón de ALV" /><span>Menú de ALV</span></li></ul></div>
  </div>;
}
