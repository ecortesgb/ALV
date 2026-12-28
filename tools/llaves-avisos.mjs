// Prepara las llaves de los avisos del chat (supabase/functions/avisar-chat). Se corre UNA vez: node tools/llaves-avisos.mjs
// Deja el valor en el portapapeles, sin enseñarlo ni guardarlo. Se pega en Supabase → Edge Functions → Secrets con el nombre
// AVISOS_LLAVES. Si se cambia después, cada aparato se vuelve a apuntar solo al abrir ALV.
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
const j = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" });
const publica = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url");
const valor = JSON.stringify({ publica, privada: j.d });
if (process.argv.includes("--prueba")) console.log(valor); // solo para las pruebas locales
else if (spawnSync("clip", { input: valor }).status === 0) console.log("Listo: está en el portapapeles. Pégalo en Supabase como AVISOS_LLAVES y luego copia cualquier otra cosa.");
else { console.error("No se pudo copiar al portapapeles."); process.exit(1); }
