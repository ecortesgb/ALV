export interface JugadorFiesta { id: string; nombre: string }
export type FaseFiesta = "preparar" | "cuenta" | "jugar" | "pausa" | "resultado" | "final";
export interface Fiesta { jugadores: JugadorFiesta[]; retos: string[]; duraciones: Record<string,number>; ronda: number; fase: FaseFiesta; hasta: number; restante: number; puntos: Record<string, number>; resultados: string[][] }
export function crearFiesta(nombres: string[], retos: string[], catalogo: readonly { id: string; segundos: number }[]): Fiesta {
  const limpia = nombres.map(n => n.trim().slice(0, 24)).filter(Boolean);
  if (limpia.length < 2 || limpia.length > 14 || new Set(limpia.map(n => n.toLowerCase())).size !== limpia.length) throw Error("Escribe de 2 a 14 nombres distintos.");
  const lista = [...new Set(retos)].filter(id => catalogo.some(r => r.id === id && Number.isFinite(r.segundos) && r.segundos > 0));
  if (!lista.length) throw Error("Selecciona al menos un reto.");
  const jugadores = limpia.map((nombre,i) => ({ id: String(i+1), nombre }));
  return { jugadores, retos: lista, duraciones: Object.fromEntries(catalogo.filter(r=>lista.includes(r.id)).map(r=>[r.id,r.segundos])), ronda: 0, fase: "preparar", hasta: 0, restante: 0, puntos: Object.fromEntries(jugadores.map(j => [j.id,0])), resultados: [] };
}
export const segundosFiesta = (f: Fiesta, ahora: number) => Math.max(0, Math.ceil((f.fase === "pausa" ? f.restante : f.hasta - ahora)/1000));
export function iniciarFiesta(f: Fiesta, ahora: number): Fiesta {
  return f.fase === "preparar" ? { ...f, fase: "cuenta", hasta: ahora + 3000 } : f;
}
export function avanzarReloj(f: Fiesta, ahora: number): Fiesta {
  if (f.fase === "cuenta" && ahora >= f.hasta) {
    const hasta = f.hasta + f.duraciones[f.retos[f.ronda]!]!*1000;
    return { ...f, fase: ahora >= hasta ? "resultado" : "jugar", hasta };
  }
  if (f.fase === "jugar" && ahora >= f.hasta) return { ...f, fase: "resultado" };
  return f;
}
export function pausarFiesta(f: Fiesta, ahora: number): Fiesta {
  if (f.fase === "jugar") return { ...f, fase: "pausa", restante: Math.max(0,f.hasta-ahora) };
  if (f.fase === "pausa") return { ...f, fase: "jugar", hasta: ahora + f.restante };
  return f;
}
export function terminarRonda(f: Fiesta): Fiesta { return f.fase === "jugar" || f.fase === "pausa" ? { ...f, fase: "resultado" } : f; }
export function registrarRonda(f: Fiesta, podio: string[]): Fiesta {
  if (f.fase !== "resultado" || podio.length > 3 || new Set(podio).size !== podio.length || podio.some(id => !f.jugadores.some(j => j.id === id))) return f;
  const puntos = { ...f.puntos }; podio.forEach((id,i) => { puntos[id] = (puntos[id] ?? 0) + 3-i; });
  const final = f.ronda === f.retos.length-1;
  return { ...f, puntos, resultados: [...f.resultados,podio], ronda: final ? f.ronda : f.ronda+1, fase: final ? "final" : "preparar" };
}
export const rankingFiesta = (f: Fiesta) => [...f.jugadores].sort((a,b) => (f.puntos[b.id] ?? 0)-(f.puntos[a.id] ?? 0));
export function sortearFiesta(jugadores: JugadorFiesta[], aleatorio = Math.random): JugadorFiesta[] {
  const lista = [...jugadores]; for(let i=lista.length-1;i>0;i--){const j=Math.floor(aleatorio()*(i+1)); [lista[i],lista[j]]=[lista[j]!,lista[i]!];} return lista;
}
