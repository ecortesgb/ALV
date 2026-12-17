// Tiempo real (Maestro §22.1): un solo archivo escucha los cambios de la sala.
// Estados: conectando → vivo. Si el servidor no confirma en 5 s, respaldo: se consulta cada 3 s.
// Aun en vivo se consulta cada 12 s, por si se perdió un aviso. Cada aparato recibe solo lo que RLS le deja leer.
import { cliente } from "./cliente";

export type EstadoRed = "conectando" | "vivo" | "respaldo";
const TABLAS = ["partidas", "datos_privados", "acciones", "miembros_evento", "eventos", "figuras_jugador"] as const;
export const ESPERA_VIVO_MS = 5000, RESPALDO_MS = 3000, LATIDO_MS = 12000;

/** Escucha la sala. `alCambiar` se llama en cada aviso (o cada consulta de respaldo). Devuelve cómo dejar de escuchar. */
export function escucharSala(salaId: string, alCambiar: () => void, alEstado?: (e: EstadoRed) => void): () => void {
  let estado: EstadoRed = "conectando", cerrado = false;
  let reloj: ReturnType<typeof setInterval> | undefined;
  const fijar = (e: EstadoRed) => {
    if (cerrado || e === estado && reloj) return;
    estado = e; alEstado?.(e);
    clearInterval(reloj);
    reloj = setInterval(alCambiar, e === "vivo" ? LATIDO_MS : RESPALDO_MS);
  };
  fijar("conectando");
  const espera = setTimeout(() => { if (estado !== "vivo") fijar("respaldo"); }, ESPERA_VIVO_MS);
  if (!cliente) { fijar("respaldo"); return () => { cerrado = true; clearInterval(reloj); clearTimeout(espera); }; }
  let canal = cliente.channel(`sala-${salaId}`);
  for (const t of TABLAS) canal = canal.on("postgres_changes", { event: "*", schema: "public", table: t }, () => { if (!cerrado) alCambiar(); });
  canal.subscribe(s => {
    if (cerrado) return;
    if (s === "SUBSCRIBED") { fijar("vivo"); alCambiar(); }
    else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") fijar("respaldo");
  });
  const visible = () => { if (document.visibilityState === "visible") alCambiar(); };
  document.addEventListener("visibilitychange", visible);
  addEventListener("online", alCambiar);
  return () => {
    cerrado = true; clearInterval(reloj); clearTimeout(espera);
    document.removeEventListener("visibilitychange", visible);
    removeEventListener("online", alCambiar);
    void cliente?.removeChannel(canal);
  };
}

// ---------- ¿Está la Pantalla? (P-02) ----------
// No había ninguna señal de que la Pantalla esté viva (el latido de 12 s de arriba es la consulta de cada aparato, no de la Pantalla).
// Se usa la misma conexión de Realtime, sin tablas ni funciones nuevas: la Pantalla manda un latido por un canal de difusión
// (`pantalla-<sala>`, no se guarda) y los celulares avisan si pasan unos segundos sin oírlo.
// Se probó antes la presencia de Realtime y se descartó: si el canal está vacío cuando un celular entra, supabase-js 2.10 deja
// encolados los avisos de entrada y salida y el celular nunca se entera.
/** «relevo»: no hay Pantalla, pero el anfitrión eligió seguir sin ella y su celular lleva la partida (todos pueden jugar). */
export type PresenciaPantalla = "desconocida" | "presente" | "ausente" | "relevo";
export const LATIDO_PANTALLA_MS = 1500, SILENCIO_PANTALLA_MS = 4000, REVISION_PANTALLA_MS = 500;

/** Lleva la cuenta del último latido: «ausente» solo si pasa el silencio sin oír la Pantalla (también al arrancar sin oírla). */
export function crearDetectorPantalla(alEstado: (p: PresenciaPantalla) => void, silencioMs = SILENCIO_PANTALLA_MS) {
  let actual: PresenciaPantalla = "desconocida", desde = Date.now(), ultimo = 0, ultimoRelevo = 0;
  const poner = (p: PresenciaPantalla) => { if (p !== actual) { actual = p; alEstado(p); } };
  return {
    /** Se oyó a la Pantalla. */
    latido() { ultimo = Date.now(); poner("presente"); },
    /** Se oyó al anfitrión avisar que sigue sin Pantalla. Si la Pantalla está presente, ella manda. */
    relevo() { ultimoRelevo = Date.now(); if (actual !== "presente") poner("relevo"); },
    /** Llamar cada rato: da la Pantalla por ida si pasó el silencio («relevo» si el anfitrión sigue avisando, si no «ausente»). */
    revisar() {
      if (actual === "ausente" || Date.now() - Math.max(ultimo, desde) <= silencioMs) return;
      poner(ultimoRelevo > 0 && Date.now() - ultimoRelevo <= silencioMs ? "relevo" : "ausente");
    },
    /** Sin canal (error o cerrado): no se sabe, así que no se avisa. */
    perdido() { desde = Date.now(); ultimo = 0; poner("desconocida"); },
    estado: () => actual,
  };
}

/**
 * Vigila la Pantalla de una sala. Si `soyPantalla`, este aparato manda el latido mientras esté abierto.
 * Sin servidor (respaldo local) no hay canal: queda «desconocida» y no se avisa nada.
 */
export function vigilarPantalla(salaId: string, soyPantalla: boolean, alEstado: (p: PresenciaPantalla) => void, relevo = false): () => void {
  if (!cliente) return () => { /* nada */ };
  const det = crearDetectorPantalla(alEstado);
  let cerrado = false, reloj: ReturnType<typeof setInterval> | undefined;
  const canal = cliente.channel(`pantalla-${salaId}`);
  if (!soyPantalla && !relevo) {
    canal.on("broadcast", { event: "tv" }, () => { if (!cerrado) det.latido(); });
    canal.on("broadcast", { event: "relevo" }, () => { if (!cerrado) det.relevo(); });
  }
  // La Pantalla late «tv»; el anfitrión que sigue sin ella late «relevo» (los demás celulares dejan de esperar la TV).
  const latir = () => { void canal.send({ type: "broadcast", event: relevo ? "relevo" : "tv", payload: {} }); };
  canal.subscribe(s => {
    if (cerrado) return;
    clearInterval(reloj);
    if (s === "SUBSCRIBED") {
      if (soyPantalla || relevo) { latir(); reloj = setInterval(latir, LATIDO_PANTALLA_MS); }
      else { det.perdido(); reloj = setInterval(() => det.revisar(), REVISION_PANTALLA_MS); }
    } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") det.perdido();
  });
  return () => { cerrado = true; clearInterval(reloj); void cliente?.removeChannel(canal); };
}

// ---------- El lobby único (fase de prueba, 8 personas) ----------
// Sin tablas ni funciones nuevas: el aparato del anfitrión (su celular en la sala o la Pantalla) anuncia el código del
// lobby abierto por un canal de difusión (`alv-lobby`, no se guarda). Quien abre ALV lo oye y entra con un toque.
// Entrar sigue pasando por `unirse_evento` (cuenta, mayor de 18, sala abierta y con lugar): oír un código no da acceso.
export const ANUNCIO_LOBBY_MS = 2500, OLVIDO_LOBBY_MS = 9000;
const CODIGO_LOBBY = /^[A-Z0-9]{6}$/;

/** Anuncia el lobby mientras esté abierto. Devuelve cómo dejar de anunciar. */
export function anunciarLobby(codigo: string): () => void {
  if (!cliente || !CODIGO_LOBBY.test(codigo)) return () => { /* nada */ };
  let reloj: ReturnType<typeof setInterval> | undefined;
  const canal = cliente.channel("alv-lobby");
  const decir = () => { void canal.send({ type: "broadcast", event: "lobby", payload: { codigo } }); };
  canal.subscribe(s => { clearInterval(reloj); if (s === "SUBSCRIBED") { decir(); reloj = setInterval(decir, ANUNCIO_LOBBY_MS); } });
  return () => { clearInterval(reloj); void cliente?.removeChannel(canal); };
}

/** Escucha el anuncio: da el código mientras se oiga y null si pasa un rato sin oírlo. */
export function buscarLobby(alCodigo: (codigo: string | null) => void): () => void {
  if (!cliente) return () => { /* nada */ };
  let ultimo: string | null = null, oido = 0;
  const poner = (c: string | null) => { if (c !== ultimo) { ultimo = c; alCodigo(c); } };
  const canal = cliente.channel("alv-lobby");
  canal.on("broadcast", { event: "lobby" }, m => {
    const c = String((m.payload as { codigo?: unknown } | undefined)?.codigo ?? "");
    if (CODIGO_LOBBY.test(c)) { oido = Date.now(); poner(c); }
  });
  canal.subscribe();
  const reloj = setInterval(() => { if (ultimo && Date.now() - oido > OLVIDO_LOBBY_MS) poner(null); }, 1000);
  return () => { clearInterval(reloj); void cliente?.removeChannel(canal); };
}

// ---------- ¿Quién juega en su propio celular? (Elías, 27 nov) ----------
// El celular del anfitrión puede jugar por los personajes rápidos que creó. Si esa persona entra con su usuario en su celular,
// su celular late por un canal de difusión (`celulares-<sala>`, no se guarda) y el anfitrión deja de pasarle el turno.
// El latido no da ningún permiso: solo decide a quién le pide el celular el anfitrión.
export const LATIDO_CELULAR_MS = 3000, SILENCIO_CELULAR_MS = 8000;
export function celularesEnSala(salaId: string, yo: string, latir: boolean, alOir?: (ids: string[]) => void): () => void {
  if (!cliente) return () => { /* nada */ };
  let cerrado = false, reloj: ReturnType<typeof setInterval> | undefined;
  const vistos = new Map<string, number>();
  const avisar = () => { const ahora = Date.now(); alOir?.([...vistos].filter(([, t]) => ahora - t < SILENCIO_CELULAR_MS).map(([id]) => id).sort()); };
  const canal = cliente.channel(`celulares-${salaId}`);
  if (alOir) canal.on("broadcast", { event: "aqui" }, ({ payload }) => {
    const id = typeof payload?.id === "string" ? payload.id.slice(0, 40) : "";
    if (!cerrado && id) { vistos.set(id, Date.now()); avisar(); }
  });
  canal.subscribe(s => {
    if (cerrado || s !== "SUBSCRIBED") return;
    clearInterval(reloj);
    reloj = setInterval(() => { if (latir) void canal.send({ type: "broadcast", event: "aqui", payload: { id: yo } }); avisar(); }, LATIDO_CELULAR_MS);
    if (latir) void canal.send({ type: "broadcast", event: "aqui", payload: { id: yo } });
  });
  return () => { cerrado = true; clearInterval(reloj); void cliente?.removeChannel(canal); };
}
