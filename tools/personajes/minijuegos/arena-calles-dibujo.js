// Pinta las calles de CALLES sobre un piso visto desde arriba; `g` ya está en unidades del mundo. `m`: máscara de placas (la calle va sin botones).
export function pintaCalles(g, calles, m = null, asfalto = "#565b61") {
  const capa = (c, color, mas, raya = []) => { c.strokeStyle = color; c.setLineDash(raya); c.lineJoin = "round"; c.lineCap = "butt"; for (const l of calles) { c.lineWidth = mas > 0 ? l.ancho + mas : -mas; c.beginPath(); l.pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.stroke(); } c.setLineDash([]); };
  capa(g, "#e9e2cf", 1); for (const l of calles) { g.strokeStyle = asfalto; g.lineWidth = l.ancho; g.beginPath(); l.pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
  capa(g, "#f4c53a", -0.3, [3.5, 2.6]); if (m) capa(m, "#000", 1);
}
