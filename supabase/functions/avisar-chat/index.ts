// Avisos del chat con la app cerrada (086). La app la llama después de escribir: `{ canal }`. Quién escribe sale de SU
// sesión; a quién se avisa lo decide la base (chat_avisos_para), una sola vez por mensaje. El aviso va cifrado para cada
// aparato y solo dice quién escribió, nunca el texto. `{ llave: true }` devuelve la llave pública con la que el navegador se apunta.
// AVISOS_LLAVES es un secreto de la función: {"publica":"…","privada":"…"} (tools/llaves-avisos.mjs lo prepara).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const URL_BASE = Deno.env.get("SUPABASE_URL")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGENES = ["https://ecortesgb.github.io", "http://localhost:5173"];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const llaves = (() => { try { return JSON.parse(Deno.env.get("AVISOS_LLAVES") ?? "") as { publica: string; privada: string }; } catch { return null; } })();

function respuesta(origen: string | null, status: number, cuerpo: unknown) {
  return new Response(status === 204 ? null : JSON.stringify(cuerpo), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origen && ORIGENES.includes(origen) ? origen : ORIGENES[0]!,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}

Deno.serve(async req => {
  const origen = req.headers.get("Origin");
  if (req.method === "OPTIONS") return respuesta(origen, 204, null);
  if (req.method !== "POST") return respuesta(origen, 405, { error: "Método no permitido" });
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return respuesta(origen, 401, { error: "Sin sesión" });
  if (!llaves) { console.error("avisar-chat: falta AVISOS_LLAVES"); return respuesta(origen, 503, { error: "Sin avisos" }); }

  let canal = "", llave = false;
  try { const c = await req.json(); canal = String(c?.canal ?? ""); llave = c?.llave === true; } catch { return respuesta(origen, 400, { error: "No válido" }); }
  if (llave) return respuesta(origen, 200, { llave: llaves.publica });
  if (!UUID.test(canal)) return respuesta(origen, 400, { error: "No válido" });

  const admin = createClient(URL_BASE, SERVICE, { auth: { persistSession: false } });
  const { data: quien, error: errQuien } = await admin.auth.getUser(auth.slice(7));
  if (errQuien || !quien?.user) return respuesta(origen, 401, { error: "Sin sesión" });
  const { data, error } = await admin.rpc("chat_avisos_para", { p_canal: canal, p_de: quien.user.id });
  if (error) { console.error("avisar-chat", error.message); return respuesta(origen, 500, { error: "No se pudo" }); }

  const muertos: string[] = [];
  await Promise.allSettled((data as { endpoint: string; p256dh: string; auth: string; de: string; grupo: string | null }[]).map(async a => {
    try {
      const r = webpush.generateRequestDetails({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ canal, texto: a.grupo ? `${a.de} escribió en ${a.grupo}` : `${a.de} te escribió` }),
        { vapidDetails: { subject: ORIGENES[0]!, publicKey: llaves.publica, privateKey: llaves.privada }, TTL: 86400, urgency: "high", topic: canal.replaceAll("-", "") });
      // Sin seguir desvíos: la dirección ya pasó la lista de la base y no debe acabar en otro lado.
      const s = await fetch(r.endpoint, { method: "POST", headers: r.headers as Record<string, string>, body: new Uint8Array(r.body!), redirect: "manual", signal: AbortSignal.timeout(8000) });
      await s.body?.cancel();
      if (s.status === 404 || s.status === 410) muertos.push(a.endpoint); // ese aparato ya no quiere avisos
      else if (!s.ok) console.error("avisar-chat: rechazado", s.status, new URL(a.endpoint).host);
    } catch (e) { console.error("avisar-chat: no salió", (e as Error).message); }
  }));
  if (muertos.length) await admin.from("chat_avisos").delete().in("endpoint", muertos);
  return respuesta(origen, 200, { ok: true });
});
