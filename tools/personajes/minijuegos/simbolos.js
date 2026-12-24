// Los cuatro botones del control con su símbolo y su color (los mismos de src/pantallas/azotea/Mando.tsx).
// a = ✕ (abajo), b = ○ (derecha), x = □ (izquierda), y = △ (arriba): así caen en un control de Xbox o de PlayStation.
export const SIMBOLOS = {
  a: { nombre: "equis", color: "#1f63f2", orilla: "#103a9a", trazo: '<path d="M5 5l14 14M19 5L5 19"/>' },
  b: { nombre: "círculo", color: "#e8242f", orilla: "#8d0f18", trazo: '<circle cx="12" cy="12" r="8.4"/>' },
  x: { nombre: "cuadro", color: "#ffc400", orilla: "#a87400", trazo: '<path d="M4.4 4.4h15.2v15.2H4.4z"/>', tinta: "#0d0e1a" },
  y: { nombre: "triángulo", color: "#17a34a", orilla: "#0a6330", trazo: '<path d="M12 3.6l9 15.8H3z"/>' },
};
const dibujo = b => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIMBOLOS[b].trazo}</svg>`;
/** Los cuatro botones en cruz, como en el control. */
export const cruzDeBotones = () => ["y", "x", "b", "a"].map(b =>
  `<button type="button" data-b="${b}" class="bx bx-${b}" aria-label="${SIMBOLOS[b].nombre}">${dibujo(b)}</button>`).join("");
export const dibujoBoton = dibujo;
