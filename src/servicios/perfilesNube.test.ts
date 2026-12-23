// Entrar y crear perfiles rápidos contra un servidor simulado: qué correo y llave se mandan, cuándo «no existe»,
// qué pasa si el nombre ya está tomado y si la RPC falla (no se queda una sesión a medias).
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = { llamadas: [] as unknown[][], existe: new Set<string>(), rpcFalla: false, usuario: null as string | null };
vi.mock("./cliente", () => ({
  hayNube: true,
  fijarUsuario: (u: string | null) => { s.usuario = u; },
  cliente: {
    auth: {
      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        s.llamadas.push(["entrar", email, password]);
        return s.existe.has(email) ? { error: null } : { error: { message: "Invalid login credentials" } };
      },
      signUp: async ({ email, password }: { email: string; password: string }) => {
        s.llamadas.push(["crear", email, password]);
        if (s.existe.has(email)) return { data: { session: null }, error: { message: "User already registered" } };
        s.existe.add(email); return { data: { session: {} }, error: null };
      },
      signOut: async () => { s.llamadas.push(["salir"]); return { error: null }; },
    },
    rpc: async (n: string, a: unknown) => { s.llamadas.push(["rpc", n, a]); return { error: s.rpcFalla ? { message: "x" } : null }; },
  },
}));
const { clavePerfil, crearPerfil, entrarPerfil } = await import("./perfiles");

describe("perfiles rápidos en el servidor", () => {
  beforeEach(() => { s.llamadas = []; s.existe.clear(); s.rpcFalla = false; s.usuario = null; vi.spyOn(console, "error").mockImplementation(() => {}); });

  it("entrar usa el correo interno perfil_ y la llave del nombre; mayúsculas y acentos dan el mismo perfil", async () => {
    s.existe.add("perfil_anamaria@jugadores.alv.invalid");
    expect(await entrarPerfil("Ana María")).toBe("ok");
    expect(await entrarPerfil("ANA MARIA")).toBe("ok");
    expect(s.llamadas[0]).toEqual(["entrar", "perfil_anamaria@jugadores.alv.invalid", clavePerfil("anamaria")]);
    expect(s.usuario).toBe("perfil_anamaria");
  });
  it("si nadie lo ha creado dice «no-existe» y no abre sesión", async () => {
    expect(await entrarPerfil("Beto")).toBe("no-existe");
    expect(s.usuario).toBeNull();
  });
  it("crear registra la cuenta y guarda el nombre tal como se escribió", async () => {
    expect(await crearPerfil("  Ana   María ")).toBeNull();
    expect(s.llamadas).toEqual([["crear", "perfil_anamaria@jugadores.alv.invalid", clavePerfil("anamaria")], ["rpc", "crear_perfil_rapido", { p_nombre: "Ana María" }]]);
    expect(s.usuario).toBe("perfil_anamaria");
  });
  it("nombre ya tomado: avisa sin llamar a la RPC", async () => {
    s.existe.add("perfil_ana@jugadores.alv.invalid");
    expect(await crearPerfil("Ana")).toMatch(/Ya hay un jugador «Ana»/);
    expect(s.llamadas.some(l => l[0] === "rpc")).toBe(false);
  });
  it("si la RPC falla cierra la sesión recién abierta", async () => {
    s.rpcFalla = true;
    expect(await crearPerfil("Carla")).toMatch(/No se pudo/);
    expect(s.llamadas.at(-1)).toEqual(["salir"]);
    expect(s.usuario).toBeNull();
  });
  it("nombres que no sirven no llegan al servidor", async () => {
    expect(await crearPerfil("!")).toMatch(/2 a 16/);
    expect(await entrarPerfil("")).toEqual({ error: expect.stringMatching(/2 a 16/) });
    expect(s.llamadas).toEqual([]);
  });
});
