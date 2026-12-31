// Adelanta el código de las pantallas en ratos libres: de una en una, una sola vez por página y sin fallar hacia afuera.
let empezado = false;

const enRato = (f: () => void) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(f, { timeout: 3000 }); else setTimeout(f, 300);
};

export function adelantar(cargas: readonly (() => Promise<unknown>)[], rato: (f: () => void) => void = enRato): void {
  if (empezado) return;
  empezado = true;
  const sigue = (i: number) => {
    const carga = cargas[i];
    if (carga) rato(() => void carga().catch(() => { /* se vuelve a pedir al abrir la pantalla */ }).then(() => sigue(i + 1)));
  };
  sigue(0);
}
