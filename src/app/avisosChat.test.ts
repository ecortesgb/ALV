// Avisos del chat con ALV cerrado: de quién son en cada aparato, y lo que hace el service worker al recibir y tocar uno.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ uid: "ana", hechos: [] as string[], sub: null as null | { endpoint: string }, llave: "BAAA" as string | undefined, sesion: true, guarda: true, n: 0 }));
vi.mock("../servicios/cliente", () => ({ hayNube: true, cliente: {
  auth: { getSession: async () => ({ data: { session: m.sesion ? {} : null }, error: null }) },
  functions: { invoke: async () => ({ data: { llave: m.llave }, error: null }) },
  rpc: async (f: string, p: { p_endpoint?: string }) => { m.hechos.push(`${f} ${p.p_endpoint} ${m.uid}`); return { error: m.guarda ? null : { message: "no" } }; } } }));
vi.mock("../pantallas/comun", () => ({ aviso: () => {}, confirmar: async () => true }));
vi.mock("./hubVivo", () => ({ pantallaDeTodos: () => false }));
vi.mock("./sesion", () => ({ sesionAhora: () => ({ uid: m.uid, invitado: false }), useSesion: () => ({ uid: m.uid }) }));
import { apagarAvisos, encenderAvisos, leerAvisos, sincronizarAvisos } from "./avisosChat";

let permiso = "granted";
const reg = { pushManager: { getSubscription: async () => m.sub, subscribe: async (o: { applicationServerKey: Uint8Array }) => {
  const s = { endpoint: `e${++m.n}`, options: { applicationServerKey: o.applicationServerKey.buffer }, toJSON: () => ({ keys: { p256dh: "p", auth: "a" } }), unsubscribe: async () => { m.sub = null; return true; } };
  return m.sub = s; } } };
beforeEach(() => {
  Object.assign(m, { uid: "ana", hechos: [], sub: null, llave: "BAAA", sesion: true, guarda: true, n: 0 }); permiso = "granted";
  const caja = new Map<string, string>(), Aviso = { get permission() { return permiso; }, requestPermission: async () => permiso };
  vi.stubGlobal("localStorage", { getItem: (k: string) => caja.get(k) ?? null, setItem: (k: string, v: string) => caja.set(k, v) });
  vi.stubGlobal("window", { PushManager: 1, Notification: Aviso }); vi.stubGlobal("Notification", Aviso); vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("document", { baseURI: "https://x.test/ALV/" });
  vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("de quién son los avisos de este aparato", () => {
  it("encender apunta el aparato a quien está; apagar lo quita", async () => {
    expect(await encenderAvisos("ana")).toBe(true);
    expect(m.hechos).toEqual(["chat_avisos_guardar e1 ana"]); expect(leerAvisos()).toEqual({ quienes: ["ana"], de: "ana" });
    await apagarAvisos("ana");
    expect(m.hechos[1]).toBe("chat_avisos_quitar e1 ana"); expect(m.sub).toBeNull(); expect(leerAvisos()).toEqual({ quienes: [], de: null });
  });
  it("sin permiso, sin servidor o si no se guardó, no queda encendido ni apuntado", async () => {
    permiso = "denied"; expect(await encenderAvisos("ana")).toBe(false);
    permiso = "granted"; m.llave = undefined; expect(await encenderAvisos("ana")).toBe(false);
    m.llave = "BAAA"; m.guarda = false; expect(await encenderAvisos("ana")).toBe(false);
    expect(m.sub).toBeNull(); expect(leerAvisos().quienes).toEqual([]);
  });
  it("si entra otra cuenta deja de recibir los de la anterior; al volver, se apunta sola", async () => {
    await encenderAvisos("ana");
    m.uid = "beto"; await sincronizarAvisos("beto"); expect(m.sub).toBeNull(); expect(m.hechos.length).toBe(1);
    m.uid = "ana"; await sincronizarAvisos("ana"); expect(m.hechos[1]).toBe("chat_avisos_guardar e2 ana");
  });
  it("otra cuenta suelta los de la anterior aunque el servidor no conteste", async () => {
    await encenderAvisos("ana"); m.uid = "beto"; await encenderAvisos("beto"); m.llave = undefined;
    m.uid = "ana"; await sincronizarAvisos("ana"); expect(m.sub).toBeNull();
  });
  it("cerrar sesión los suelta; quedarse sin internet no", async () => {
    await encenderAvisos("ana"); m.uid = "";
    await sincronizarAvisos(null); expect(m.sub).not.toBeNull();
    m.sesion = false; await sincronizarAvisos(null); expect(m.sub).toBeNull();
  });
  it("si cambia la llave del servidor se apunta de nuevo", async () => {
    await encenderAvisos("ana"); m.llave = "BBBB"; await sincronizarAvisos("ana"); expect(m.hechos[1]).toBe("chat_avisos_guardar e2 ana");
  });
});

describe("service worker", () => {
  const ALCANCE = "https://x.test/ALV/";
  const montar = (ventanas: object[], endpoint = "https://fcm.googleapis.com/x") => {
    const oye: Record<string, (e: unknown) => void> = {}, enseno: { body: string; tag: string; data: unknown }[] = [], abrio: string[] = [];
    runInNewContext(readFileSync("public/sw-privados.js", "utf8"), { caches: { open: async () => ({ match: async () => undefined }), delete: async () => true }, URL, console, Promise, setTimeout, encodeURIComponent,
      self: { location: { origin: "https://x.test" }, addEventListener: (t: string, f: (e: unknown) => void) => { oye[t] = f; },
        registration: { scope: ALCANCE, pushManager: { getSubscription: async () => ({ endpoint }) }, showNotification: async (_t: string, o: typeof enseno[number]) => { enseno.push(o); } },
        clients: { matchAll: async () => ventanas, openWindow: async (u: string) => { abrio.push(u); } } } });
    const manda = async (t: string, e: object) => { let p: unknown; oye[t]!({ ...e, waitUntil: (x: unknown) => { p = x; } }); await p; };
    return { enseno, abrio, llega: (d: unknown) => manda("push", { data: { json: () => { if (d === undefined) throw new Error(); return d; } } }), toca: (canal: string) => manda("notificationclick", { notification: { close() {}, data: { canal } } }) };
  };
  const ventana = (url: string, visibilityState = "visible", frameType = "top-level") => { const dicho: unknown[] = []; return { url, visibilityState, frameType, dicho, postMessage: (x: unknown) => dicho.push(x), focus: async () => { dicho.push("al frente"); } }; };

  it("enseña quién escribió, y uno general si llega vacío", async () => {
    const sw = montar([ventana(ALCANCE + "tools/personajes/minijuegos/tv-bala.html")]);
    await sw.llega({ canal: "c1", texto: "Ana te escribió" }); await sw.llega(undefined);
    expect(sw.enseno.map(x => [x.body, x.tag])).toEqual([["Ana te escribió", "chat-c1"], ["Tienes un mensaje nuevo", "chat-"]]);
  });
  it("con ALV a la vista no lo repite, salvo en Safari; oculto sí avisa", async () => {
    const a = montar([ventana(ALCANCE + "#/inicio")]); await a.llega({ canal: "c", texto: "x" }); expect(a.enseno.length).toBe(0);
    const b = montar([ventana(ALCANCE)], "https://web.push.apple.com/x"); await b.llega({ canal: "c", texto: "x" }); expect(b.enseno.length).toBe(1);
    const c = montar([ventana(ALCANCE, "hidden")]); await c.llega({ canal: "c", texto: "x" }); expect(c.enseno.length).toBe(1);
  });
  it("al tocarlo usa la ventana abierta o abre ALV en ese chat", async () => {
    const v = ventana(ALCANCE + "index.html?x=1#/inicio", "hidden"), a = montar([ventana(ALCANCE, "visible", "nested"), v]); await a.toca("c1");
    expect(v.dicho).toEqual([{ tipo: "abre-chat", canal: "c1" }, "al frente"]); expect(a.abrio).toEqual([]);
    const b = montar([]); await b.toca("c 1&"); expect(b.abrio).toEqual([ALCANCE + "?chat=c%201%26"]);
  });
});
