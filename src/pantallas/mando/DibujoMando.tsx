// El dibujo del mando con lo que hace cada botón (la lámina que aprobó Elías el 26 dic 2026). En pantallas angostas las
// líneas no caben: va el mando solo y abajo la lista.
import { useSyncExternalStore, type ReactNode } from "react";
import { alCambiarEstilo, conBotones, estiloBotones, estiloConectado, srcLogoMando, srcPieza, type LugarBoton, type PiezaMando } from "../../app/estiloBotones";
import { BOTONES_MANDO, rotulos, type AjustesMando, type BotonFisico, type Control, type EscenaMando } from "../../app/mandoAjustes";
import { Ficha, Gatillo } from "../azotea/Mando";

const NOMBRE: Record<Control, string> = { pal: "Palanca izquierda", cruz: "Flechas", der: "Palanca derecha", x: "", o: "", c: "", t: "", l1: "", r1: "", l2: "", r2: "", sel: "SELECT", start: "START" };
/** Cómo se nombra un botón en una lista: su símbolo o sus letras. */
export const SelloBoton = ({ b }: { b: Control }) => b === "x" || b === "o" || b === "c" || b === "t" ? <Ficha b={b} /> : <span className="cmd-sello">{b === "l1" || b === "r1" || b === "l2" || b === "r2" ? <Gatillo b={b} /> : NOMBRE[b]}</span>;

const CUERPO = "M300 98Q340 88 420 92H640Q720 88 760 98Q822 112 846 190Q884 318 892 432Q894 512 838 514Q800 514 764 462Q730 424 684 424H376Q330 424 296 462Q260 514 222 514Q166 512 168 432Q176 318 214 190Q238 112 300 98z";
const FICHA: Record<LugarBoton, [number, number]> = { t: [748, 154], c: [690, 212], o: [806, 212], x: [748, 270] };

const Linea = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#7f86bd" strokeWidth="2" />;
const Texto = ({ x, y, a = "start", c = "#f6f7fb", children }: { x: number; y: number; a?: "start" | "middle" | "end"; c?: string; children: ReactNode }) => <text x={x} y={y} textAnchor={a} fill={c} className="cmd-t">{children}</text>;
const Pieza = ({ p, x, y, r, si = true, sena }: { p: PiezaMando; x: number; y: number; r: number; si?: boolean; sena?: boolean }) => <g opacity={si ? 1 : .4}><ellipse cx={x} cy={y + r * .13} rx={r} ry={r} fill="#0d0e1a" opacity=".22" />{sena && <circle cx={x} cy={y} r={r + 7} fill="#ffc400" />}<image href={srcPieza(p)} x={x - r} y={y - r} width={r * 2} height={r * 2} /></g>;
const Palanca = ({ x, y, si }: { x: number; y: number; si: boolean }) => <g opacity={si ? 1 : .4}><Pieza p="base" x={x} y={y} r={62} /><Pieza p="palanca" x={x} y={y} r={46} /></g>;

/** `r` null: solo el mando, sin letreros. `sena`: el botón que se está cambiando. */
export function DibujoMando({ a, r, sena, className = "" }: { a: AjustesMando; r: Record<Control, string> | null; sena?: BotonFisico | null; className?: string }) {
  useSyncExternalStore(alCambiarEstilo, estiloBotones, estiloBotones);
  const hay = (k: Control) => !r || !!r[k];
  return <svg className={"cmd-dibujo " + className} viewBox={r ? "0 -62 1060 610" : "160 -32 740 556"} role="img" aria-label={r ? "El mando con lo que hace cada botón" : "El mando"}>
    {([["l2", 256, 120, 82, -26], ["r2", 684, 120, 82, -26], ["l1", 222, 190, 68, 42], ["r1", 648, 190, 68, 42]] as const).map(([k, x, w, h, y]) => <image key={k} href={srcPieza(k)} x={x} y={y} width={w} height={h} opacity={hay(k) ? 1 : .5} className={sena === k ? "sena" : undefined} />)}
    <path d={CUERPO} fill="#8f94ab" transform="translate(0 8)" /><path d={CUERPO} className="cmd-cuerpo" stroke="#fff" strokeWidth="2" />
    <Palanca x={312} y={210} si={hay("pal")} /><Palanca x={635} y={338} si={hay("der")} />
    <Pieza p="cruz" x={425} y={338} r={66} si={hay("cruz")} />
    {(["t", "c", "o", "x"] as const).map(k => <Pieza key={k} p={k} x={FICHA[k][0]} y={FICHA[k][1]} r={33} si={hay(k)} sena={sena === k} />)}
    <image href={srcLogoMando(a.logo)} x="491" y="112" width="78" height="78" />
    <Pieza p="sel" x={462} y={228} r={23} si={hay("sel")} sena={sena === "sel"} /><Pieza p="start" x={598} y={228} r={23} si={hay("start")} sena={sena === "start"} />
    {r && <>
      {r.l1 && <><Linea d="M232 88H216" /><Partido x={208} y={95} ancho={21}>{r.l1}</Partido></>}{r.r1 && <><Linea d="M828 88H844" /><Texto x={852} y={91}>{r.r1}</Texto></>}
      {r.l2 && <><Linea d="M254 8H216" /><Texto x={208} y={15} a="end">{r.l2}</Texto></>}{r.r2 && <><Linea d="M806 8H844" /><Texto x={852} y={15}>{r.r2}</Texto></>}
      {r.pal && <><Linea d="M248 210H168" /><Partido x={160} y={217}>{r.pal}</Partido></>}
      {r.cruz && <><Linea d="M425 408V512" /><Texto x={425} y={537} a="middle">{r.cruz}</Texto></>}{r.der && <><Linea d="M635 402V512" /><Texto x={640} y={537} a="middle">{r.der}</Texto></>}
      {r.t && <><Linea d="M782 154H892" /><Texto x={900} y={161}>{r.t}</Texto></>}{r.o && <><Linea d="M840 212H892" /><Texto x={900} y={219}>{r.o}</Texto></>}
      {r.x && <><Linea d="M782 276H892" /><Texto x={900} y={283}>{r.x}</Texto></>}{r.c && <><Linea d="M690 246V318H892" /><Texto x={900} y={325}>{r.c}</Texto></>}
      <Linea d="M530 108V50" /><Texto x={530} y={40} a="middle" c="#ffd21a">Menú de ALV</Texto>
      {r.sel && <><Linea d="M443 214 414 170V-42H400" /><Texto x={392} y={-35} a="end" c="#ffd21a">SELECT · {r.sel}</Texto></>}{r.start && <><Linea d="M617 214 646 170V-42H660" /><Texto x={668} y={-35} c="#ffd21a">START · {r.start}</Texto></>}
    </>}
  </svg>;
}
/** A la izquierda del mando solo caben 160 unidades: lo largo va en renglones. */
function Partido({ x, y, ancho = 16, children }: { x: number; y: number; /** Letras por renglón. */ ancho?: number; children: string }) {
  const l: string[] = []; for (const p of children.split(" ")) { const u = l[l.length - 1]; if (u && (u + " " + p).length <= ancho) l[l.length - 1] = u + " " + p; else l.push(p); }
  return <text x={x} y={y - (l.length - 1) * 12} textAnchor="end" fill="#f6f7fb" className="cmd-t">{l.map((t, i) => <tspan key={i} x={x} dy={i ? 24 : 0}>{t}</tspan>)}</text>;
}

/** El mando de una parte del juego: con líneas si caben, o el mando y la lista. */
export function LaminaMando({ a, e }: { a: AjustesMando; e: EscenaMando }) {
  useSyncExternalStore(alCambiarEstilo, estiloBotones, estiloBotones);
  const crudos = rotulos(e, a), r = Object.fromEntries(Object.entries(crudos).map(([k, t]) => [k, conBotones(t)])) as typeof crudos, lista = (["pal", "cruz", "der", ...BOTONES_MANDO, ...(estiloConectado() ? ["l2", "r2"] : [])] as Control[]).filter(k => r[k]);
  return <div className="cmd-lamina">
    <DibujoMando a={a} r={r} className="ancho" />
    <div className="cmd-corta"><DibujoMando a={a} r={null} /><ul>{lista.map(k => <li key={k} className={r[k].length > 20 || k === "pal" || k === "cruz" || k === "der" ? "ancha" : undefined}><SelloBoton b={k} /><span>{r[k]}</span></li>)}<li><img src={srcLogoMando(a.logo)} alt="Botón de ALV" /><span>Menú de ALV</span></li></ul></div>
  </div>;
}
