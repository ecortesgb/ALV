// El saldo y las cartas REALES, para las salas que no dibuja React. Nada se cobra ni se suma aquí: eso lo hace `servicios/tienda` (en la nube, el servidor).
import { sesionAhora } from "../../../app/sesion";
import { PAGO_REPETIDA, PRECIO_CARTA, TOPE_COMODIN } from "../../../content/tienda";
import { claveCarta } from "../../../engine/sobresTienda";
import { estilosDe } from "../../../personajes/integracion";
import { comprarCarta, suscribirTienda, tiendaAhora } from "../../../servicios/tienda";
import type { CartaAlbum } from "../../coleccionDatos";
import { cuidar, guardaDe, leerCuidado, type Cuidado, type Guarda } from "../../mesa/mesaDatos";

export type Proteccion = Guarda | null;
/** La misma llave que usa la mesa: una favorita marcada aquí también lo es allá. */
const clave = () => `alv-mesa-cuida-${sesionAhora().uid || "yo"}`;

class Bolsa {
  ultima = ""; ocupada = false;
  private cuidado: { k: string; c: Cuidado } | null = null;
  get monedas() { return tiendaAhora().monedas; }
  cuantas(k: string) { const e = tiendaAhora(); return (k.startsWith("comodin:") ? e.comodines[k.slice(8)] : e.cartas?.[k]) ?? 0; }
  /** Lo que cuesta suelta. 0: todavía no se vende. */
  precio(c: CartaAlbum) { const e = tiendaAhora(); return !e.activa || !e.cartas ? 0 : c.tipo === "comodin" && !e.demo ? e.preciosReposicion[c.id] ?? 0 : PRECIO_CARTA[c.rareza]; }
  /** Por qué no se puede comprar, o "" si se puede. */
  traba(c: CartaAlbum) { const n = this.cuantas(c.clave) || (c.tipo === "personaje" && estilosDe(c.id).some(e => this.cuantas(claveCarta("personaje", e))) ? 1 : 0); return this.ocupada ? "Un momento…" : c.tipo === "comodin" ? n >= TOPE_COMODIN ? `Ya tienes ${TOPE_COMODIN}, el máximo` : this.precio(c) ? "" : "Muy pronto" : n ? "Ya es tuya" : this.precio(c) ? "" : "Muy pronto"; }
  /** null si se compró; si no, qué decirle. */
  async compra(c: CartaAlbum): Promise<string | null> {
    const t = this.traba(c); if (t) return t;
    this.ocupada = true;
    try { const e = await comprarCarta(c.tipo, c.id, c.rareza); if (!e) this.ultima = c.nombre; return e; }
    catch (e) { console.error("comprarCarta", e); return "No se pudo comprar la carta. Intenta otra vez."; }
    finally { this.ocupada = false; }
  }
  // ---------- Favoritas y fundas: viven en el aparato, igual que en la mesa ----------
  private lee(): Cuidado { const k = clave(); if (this.cuidado?.k !== k) { let t: string | null = null; try { t = localStorage.getItem(k); } catch { /* sin almacenamiento */ } this.cuidado = { k, c: leerCuidado(t) }; } return this.cuidado.c; }
  /** Al entrar se vuelve a leer: pudo cambiar en la mesa. */
  olvida() { this.cuidado = null; this.ultima = ""; }
  favorita(k: string) { return this.lee().favoritas.includes(k); }
  proteccion(c: CartaAlbum): Proteccion { return this.lee().guardadas.includes(c.clave) ? guardaDe(c.edicion) : null; }
  cuida(que: keyof Cuidado, k: string) { const c = cuidar(this.lee(), que, k); this.cuidado = { k: clave(), c }; try { localStorage.setItem(clave(), JSON.stringify(c)); } catch { /* vale para esta visita */ } }
  alCambiar(f: () => void) { return suscribirTienda(f); }
}
export const bolsa = new Bolsa();
export const pagoDe = (c: CartaAlbum) => PAGO_REPETIDA[c.rareza];
