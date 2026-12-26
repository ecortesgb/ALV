// Ligas completas para QR y para copiar. La página publicada usa base "./": pegar esa base al dominio perdía «/ALV/» y el QR
// abría una dirección que no existe (Elías, 26 dic 2026). Siempre se resuelve contra la página abierta.
export const ligaApp = (ruta: string, base: string = import.meta.env.BASE_URL, pagina: string = location.href) => `${new URL(base, pagina.replace(/[?#].*$/, "")).href}#/${ruta}`;
