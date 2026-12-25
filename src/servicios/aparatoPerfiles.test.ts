// Agregar jugadores por nombre contra un servidor de mentira: qué se llama y qué se le contesta a la persona.
import { beforeEach, describe, expect, it, vi } from "vitest";

const cuentas = new Map<string, { id: string; nombre: string }>();
const llamadas: string[] = [];
let salidas = 0;
const cliente = () => {
  let yo = "";
  const consulta = (tabla: string) => {
    const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: tabla === "perfiles" ? { nombre: [...cuentas.values()].find(c => c.id === yo)?.nombre } : null }) };
    return q;
  };
  return {
    auth: {
      signInWithPassword: async ({ email }: { email: string }) => { const c = cuentas.get(email); if (!c) return { data: { user: null }, error: { message: "Invalid login credentials" } }; yo = c.id; return { data: { user: { id: yo } }, error: null }; },
      signUp: async ({ email }: { email: string }) => { if (cuentas.has(email)) return { data: {}, error: { message: "User already registered" } }; yo = "id-" + email.split("@")[0]; cuentas.set(email, { id: yo, nombre: "" }); return { data: { user: { id: yo }, session: {} }, error: null }; },
      signOut: async () => { salidas++; },
    },
    rpc: async (f: string, p: Record<string, string>) => { llamadas.push(f); if (f === "crear_perfil_rapido") [...cuentas.values()].find(c => c.id === yo)!.nombre = p.p_nombre!; return { error: null }; },
    from: consulta,
  };
};
vi.mock("./cliente", () => ({ cliente: {}, hayNube: true, clienteAparte: cliente, clienteSostenido: cliente, fijarUsuario: () => undefined }));
const { crearPerfilEnAparato, entrarPerfilEnAparato } = await import("./aparato");
const SALA = { id: "s1", codigo: "ABC234" };

describe("perfiles que juegan en el aparato del anfitrión", () => {
  beforeEach(() => { cuentas.clear(); llamadas.length = 0; salidas = 0; });
  it("el nuevo se crea, entra a la sala y queda listo", async () => {
    const r = await crearPerfilEnAparato("  Tía  Lupe ", null, SALA);
    expect(r).toMatchObject({ id: "id-perfil_tialupe", nombre: "Tía Lupe" });
    expect(llamadas).toEqual(["crear_perfil_rapido", "unirse_evento", "marcar_en_sala"]);
  });
  it("un nombre repetido no crea nada: avisa para preguntar «¿Eres tú?»", async () => {
    await crearPerfilEnAparato("Beto", null, SALA); llamadas.length = 0;
    expect(await crearPerfilEnAparato("BETO", null, SALA)).toBe("existe");
    expect(llamadas).toEqual([]);
  });
  it("el guardado entra con su nombre; si ya no existe lo dice, y no entra dos veces", async () => {
    expect(await entrarPerfilEnAparato("beto", SALA, [])).toBe("no-existe");
    await crearPerfilEnAparato("Beto", null, SALA);
    expect(await entrarPerfilEnAparato("beto", SALA, [])).toMatchObject({ nombre: "Beto" });
    expect(await entrarPerfilEnAparato("beto", SALA, ["id-perfil_beto"])).toEqual({ error: "Ese jugador ya está en el lobby." });
    expect(salidas).toBe(1);
  });
  it("un nombre que no sirve no llega al servidor", async () => {
    expect(await crearPerfilEnAparato("!", null, SALA)).toHaveProperty("error");
    expect(cuentas.size).toBe(0);
  });
});
