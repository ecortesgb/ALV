// Filtros por íconos: cada botón abre una charola con los logos que existen de verdad con los demás filtros puestos.
import { nombreSaga } from "../../../personajes/integracion";
import type { CartaAlbum } from "../../coleccionDatos";
import { TRAZO, type Emblema } from "./emblemas";
import { limpio, vuelta, type Rect } from "./sala";
export interface Filtro { id: string; nombre: string; de: (c: CartaAlbum) => Emblema | null; /** Solo si con lo demás queda algo que elegir. */ suelto?: boolean }
export class Filtros {
  puesto: Record<string, string> = {}; texto = ""; abierto = ""; cursor = 0; private cols = 4; private por = 12;
  constructor(readonly de: CartaAlbum[], readonly q: Filtro[]) {}
  lista(sin = "") { const b = this.texto.trim().toLowerCase(); return this.de.filter(c => this.q.every(f => f.id === sin || !this.puesto[f.id] || f.de(c)?.nombre === this.puesto[f.id]) && (!b || `${c.nombre} ${nombreSaga(c.saga)}`.toLowerCase().includes(b))); }
  opciones(id: string) { const f = this.q.find(x => x.id === id)!, o = new Map<string, { e: Emblema; n: number }>(); for (const c of this.lista(id)) { const e = f.de(c); if (!e) continue; const a = o.get(e.nombre); if (a) a.n++; else o.set(e.nombre, { e, n: 1 }); } return [...o.values()]; }
  visibles() { return this.q.filter(f => !f.suelto || this.puesto[f.id] || this.opciones(f.id).length > 1); }
  abre(id: string) { this.abierto = this.abierto === id ? "" : id; this.cursor = id === "busca" ? 0 : Math.max(0, this.opciones(id).findIndex(o => o.e.nombre === this.puesto[id]) + 1); }
  otro(d: number) { const l = [...this.visibles().map(f => f.id), "busca"]; const a = l[vuelta(l.indexOf(this.abierto) + d, l.length)]!; this.abierto = ""; this.abre(a); }
  elige(k: number) { const id = this.abierto, o = this.opciones(id)[k - 1]; if (o && this.puesto[id] !== o.e.nombre) this.puesto[id] = o.e.nombre; else delete this.puesto[id]; if (id === "saga") delete this.puesto.subsaga; this.abierto = ""; }
  quita() { this.puesto = {}; this.texto = ""; this.abierto = ""; }
  corre(dx: number, dy: number) { if (this.abierto === "busca") return; const n = this.opciones(this.abierto).length + 1; this.cursor = Math.max(0, Math.min(n - 1, this.cursor + dx + dy * this.cols)); }
  hoja(d: number) { const n = this.opciones(this.abierto).length + 1; this.cursor = Math.min(n - 1, Math.max(0, (Math.floor(this.cursor / this.por) + d) * this.por)); }
  html(W: number, H: number, r: Rect) {
    const hay = this.texto || Object.keys(this.puesto).length, chico = r.w < 95 * (this.visibles().length + 1), barra = this.visibles().map(f => { const p = this.puesto[f.id], e = p ? this.opciones(f.id).find(o => o.e.nombre === p)?.e : null; return `<button data-a="filtro" data-v="${f.id}" class="${p ? "si" : ""} ${this.abierto === f.id ? "ya" : ""}" aria-expanded="${this.abierto === f.id}" aria-label="${f.nombre}: ${limpio(p || "todo")}"><span class="ico">${e?.icono ?? TRAZO.todo}</span><span class="cual"><small>${f.nombre}</small>${chico ? "" : `<b>${limpio(p || "Todo")}</b>`}</span></button>`; }).join("") + `<button data-a="filtro" data-v="busca" class="${this.texto ? "si" : ""} ${this.abierto === "busca" ? "ya" : ""}" aria-label="Buscar por nombre"><span class="ico">${TRAZO.busca}</span><span class="cual"><small>Buscar</small>${chico ? "" : `<b>${limpio(this.texto || "Nombre")}</b>`}</span></button>`;
    let ch = ""; if (this.abierto) {
      const ancho = Math.min(760, Math.max(r.w, Math.min(560, W - 20))), izq = Math.min(r.x, W - 10 - ancho) - r.x, sube = r.y > H / 2, alto = (sube ? r.y - 60 : H - r.y - r.h - 20), pone = `style="width:${ancho}px;left:${Math.round(izq)}px"`, cerrar = `<button data-a="cierra" class="x" aria-label="Cerrar filtros">✕</button>`, limpia = hay ? `<button data-a="quita" class="limpia">Quitar filtros</button>` : "";
      if (this.abierto === "busca") ch = `<div class="charola" ${pone}><header><h3>Buscar</h3>${limpia}${cerrar}</header><input data-a="busca" type="search" placeholder="Escribe un nombre" value="${limpio(this.texto)}" aria-label="Buscar por nombre"><p class="cuenta">${this.lista().length} cartas</p></div>`;
      else { const f = this.q.find(x => x.id === this.abierto)!, o = this.opciones(f.id), lado = W < 600 || H < 480 ? 104 : 118; this.cols = Math.max(3, Math.floor((ancho - 20) / lado)); const filas = Math.max(1, Math.min(4, Math.floor((alto - 64) / 90))); this.por = this.cols * filas; const n = o.length + 1, hojas = Math.ceil(n / this.por), h = Math.floor(this.cursor / this.por), l = [`<button data-a="opcion" data-v="0" class="${this.puesto[f.id] ? "" : "si"} ${this.cursor ? "" : "foco"}"><span class="ico">${TRAZO.todo}</span><b>Todo</b></button>`, ...o.map((q, k) => `<button data-a="opcion" data-v="${k + 1}" class="${this.puesto[f.id] === q.e.nombre ? "si" : ""} ${this.cursor === k + 1 ? "foco" : ""}" aria-label="${limpio(q.e.nombre)}, ${q.n} cartas"><span class="ico">${q.e.icono}</span><b>${limpio(q.e.nombre)}</b><small>${q.n}</small></button>`)].slice(h * this.por, (h + 1) * this.por);
        ch = `<div class="charola" ${pone}><header><h3>${f.nombre}</h3>${limpia}${hojas > 1 ? `<button data-a="hoja" data-v="-1" aria-label="Página anterior" ${h ? "" : "disabled"}>◀</button><span>${h + 1}/${hojas}</span><button data-a="hoja" data-v="1" aria-label="Página siguiente" ${h < hojas - 1 ? "" : "disabled"}>▶</button>` : ""}${cerrar}</header><div class="op" style="grid-template-columns:repeat(${this.cols},1fr)">${l.join("")}</div></div>`; }
    }
    return `<div class="barra">${chico ? "" : `<kbd title="Abrir filtros">F</kbd>`}${barra}</div>${ch}`;
  }
}
