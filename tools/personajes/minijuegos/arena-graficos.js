// Gráficos de la Arena: cada quien los ajusta en su aparato y ahí se guardan. Nada de esto cambia las reglas.
// «Automática» escoge según el aparato y baja sola si la partida se traba; al mover un ajuste, manda lo que la persona eligió.
const NIVEL = ["Apagadas", "Bajas", "Medias", "Altas"], SI = { nombre: v => (v ? "Sí" : "No"), pasos: [false, true] };
const PRESET = { auto: "Automática", baja: "Baja", media: "Media", alta: "Alta", ultra: "Ultra", propia: "A tu gusto" };
export const AJUSTES = [
  { id: "res", titulo: "Resolución", nombre: v => Math.round(v * 100) + "%", pasos: [0.5, 0.65, 0.8, 1, 1.25, 1.5] },
  { id: "sombras", titulo: "Sombras", nombre: v => NIVEL[v], pasos: [0, 1, 2, 3] },
  { id: "brillo", titulo: "Brillo de luces", ...SI },
  { id: "color", titulo: "Color de cine", ...SI },
  { id: "rayos", titulo: "Rayos de sol", ...SI },
  { id: "nubes", titulo: "Nubes con volumen", ...SI },
  { id: "detalles", titulo: "Detalles", nombre: v => ["Pocos", "Normales", "Muchos"][v - 1], pasos: [1, 2, 3] },
  { id: "niebla", titulo: "Aire y niebla", ...SI },
  { id: "reflejos", titulo: "Reflejos en agua", ...SI },
  { id: "desenfoque", titulo: "Desenfoque de movimiento", ...SI },
  { id: "lluvia", titulo: "Lluvia", ...SI, mapa: "mexico" },
  { id: "ciudadanos", titulo: "Ciudadanos", ...SI, mapa: "mexico" },
];
export function crearGraficos({ mundo, dedo, guardado, alCambiar, foco }) {
  const $ = id => document.getElementById(id), lista = AJUSTES.filter(a => !a.mapa || a.mapa === mundo.mapa), CLAVE = "alv-arena-graficos", ORDEN = ["auto", "baja", "media", "alta", "ultra"];
  let modo = "auto", abierto = false;
  const guarda = () => guardado(CLAVE, JSON.stringify({ modo, op: mundo.op })), aplica = op => { mundo.pon(op); alCambiar(mundo.op.res); };
  const botones = new Map(), propios = new Map(), hace = (id, titulo) => { const b = document.createElement("button"), t = document.createElement("span"), v = document.createElement("b"); t.textContent = titulo; b.append(t, v); b.dataset.ajuste = "graf-" + id; b.onclick = () => ajusta(b, 1, true); $("graficos-lista").append(b); botones.set(id, v); };
  hace("modo", "Calidad"); lista.forEach(a => hace(a.id, a.titulo));
  function pinta() { botones.get("modo").textContent = PRESET[modo]; for (const a of lista) botones.get(a.id).textContent = a.nombre(mundo.op[a.id]); for (const [p, x] of propios) botones.get(p).textContent = x.nombre(); $("graficos-nota").textContent = modo === "auto" ? "Se ajusta sola si tu aparato se traba." : dedo && (mundo.op.reflejos || mundo.op.nubes || mundo.op.rayos || mundo.op.res > 1) ? "Si se traba, apaga reflejos, nubes o rayos." : "Se guarda en este aparato."; }
  function ajusta(el, s, vuelta = false) {
    const id = el.dataset.ajuste?.startsWith("graf-") && el.dataset.ajuste.slice(5); if (!id) return false;
    if (propios.has(id)) { propios.get(id).cambia(); pinta(); return true; }
    const mueve = (l, i) => l[vuelta ? (i + s + l.length) % l.length : Math.max(0, Math.min(l.length - 1, i + s))];
    if (id === "modo") { modo = mueve(ORDEN, modo === "propia" ? (s > 0 ? -1 : 1) : ORDEN.indexOf(modo)); aplica(mundo.PRESETS[modo === "auto" ? (dedo ? "media" : "alta") : modo]); }
    else { const a = lista.find(x => x.id === id), v = mueve(a.pasos, a.pasos.indexOf(mundo.op[id])); if (v !== mundo.op[id]) { modo = "propia"; aplica({ ...mundo.op, [id]: v }); } }
    guarda(); pinta(); return true;
  }
  function cierra() { abierto = false; $("graficos").hidden = true; foco($("ver-graficos")); }
  $("ver-graficos").onclick = () => { abierto = true; $("graficos").hidden = false; pinta(); foco($("graficos-lista").firstElementChild); }; $("graficos-listo").onclick = cierra;
  // Lo guardado puede venir de otra versión: solo entra lo que existe.
  try { const x = JSON.parse(guardado(CLAVE) || "null"); if (x && x.modo in PRESET && x.modo !== "auto") { modo = x.modo; const op = { ...mundo.op, ...(mundo.PRESETS[modo] || {}) }; if (modo === "propia") for (const a of AJUSTES) if (a.pasos.includes(x.op?.[a.id])) op[a.id] = x.op[a.id]; aplica(op); } } catch { /* se queda en automática */ }
  /** Un ajuste de otra parte del juego: su botón, lo que dice y lo que hace al cambiarlo. */
  const propio = (id, titulo, nombre, cambia) => { hace(id, titulo); propios.set(id, { nombre, cambia }); pinta(); };
  /** «Automática» se trabó: apaga una cosa y aplica la resolución que haya quedado. */
  const baja = () => { if (!mundo.baja()) return; alCambiar(mundo.op.res); if (abierto) pinta(); };
  return { ajusta, cierra, propio, baja, get abierto() { return abierto; }, get auto() { return modo === "auto"; } };
}
