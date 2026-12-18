// Prueba LOCAL de la 069 (calificar cartas desde cada celular) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/069_local_pglite.mjs <repo>/supabase
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const SUPA = process.argv[2], leer = f => readFileSync(join(SUPA, f), "utf8");
const db = new PGlite();
let ok = 0, mal = 0;
const prueba = async (n, fn) => { try { await fn(); ok++; console.log("  ✓", n); } catch (e) { mal++; console.log("  ✗", n, "→", e.message); } };
const falla = async (sql, texto) => { try { await db.query(sql); } catch (e) { if (!e.message.includes(texto)) throw new Error("otro error: " + e.message); return; } throw new Error("no falló: " + texto); };
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [A, B, C, SINPERFIL] = [1, 2, 3, 9].map(id);
const como = async u => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${u}', false); set role authenticated;`); };
const comoAnon = async () => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`); };
const es = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const votar = (c, v) => `select public.votar_carta('${c}', ${v})`;
const totales = async () => (await db.query("select carta, mas, menos, mio from public.votos_cartas() order by carta")).rows;

await db.exec(`
create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to authenticated, anon;
create table public.perfiles (id uuid primary key);
alter table public.perfiles enable row level security;
-- Como en Supabase: los roles reciben permisos por omisión sobre las tablas nuevas de public.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
insert into public.perfiles values ('${A}'), ('${B}'), ('${C}');
`);
await db.exec(leer("migrations/069_votos_carta.sql"));

await prueba("anon no puede votar ni leer", async () => {
  await comoAnon(); await falla(votar("verdad-001", 1), "permission denied"); await falla("select * from public.votos_cartas()", "permission denied");
});
await prueba("nadie toca la tabla directo", async () => {
  await como(A);
  await falla("select * from public.votos_carta", "permission denied");
  await falla(`insert into public.votos_carta values ('${A}', 'verdad-001', 1)`, "permission denied");
});
await prueba("sin sesión o sin perfil no se vota", async () => {
  await como(""); await falla(votar("verdad-001", 1), "sin sesión");
  await como(SINPERFIL); await falla(votar("verdad-001", 1), "sin perfil");
});
await prueba("carta o voto no válidos", async () => {
  await como(A);
  await falla(votar("Verdad 1; drop", 1), "carta no válida");
  await falla(votar("x".repeat(81), 1), "carta no válida");
  await falla(votar("verdad-001", 2), "voto no válido");
});
await prueba("cada quien vota; los totales suman y el voto propio sale", async () => {
  await como(A); await db.query(votar("verdad-001", 1)); await db.query(votar("reto-002", -1));
  await como(B); await db.query(votar("verdad-001", -1));
  await como(C); await db.query(votar("verdad-001", -1));
  es(await totales(), [{ carta: "reto-002", mas: 0, menos: 1, mio: 0 }, { carta: "verdad-001", mas: 1, menos: 2, mio: -1 }]);
  await como(A); es((await totales()).find(t => t.carta === "verdad-001").mio, 1);
});
await prueba("cambiar el voto no duplica; 0 lo quita", async () => {
  await como(B); await db.query(votar("verdad-001", 1));
  es((await totales()).find(t => t.carta === "verdad-001"), { carta: "verdad-001", mas: 2, menos: 1, mio: 1 });
  await db.query(votar("verdad-001", 0)); await db.query(votar("verdad-001", 0));
  es((await totales()).find(t => t.carta === "verdad-001"), { carta: "verdad-001", mas: 1, menos: 1, mio: 0 });
});
await prueba("borrar el perfil borra sus votos", async () => {
  await db.exec("reset role;"); await db.query(`delete from public.perfiles where id = '${C}'`);
  await como(A); es((await totales()).find(t => t.carta === "verdad-001"), { carta: "verdad-001", mas: 1, menos: 0, mio: 1 });
});
await prueba("se puede repetir la migración de funciones sin error", async () => {
  await db.exec("reset role;");
  const funciones = leer("migrations/069_votos_carta.sql").split("-- Vota (1 o -1)")[1];
  await db.exec("-- " + funciones);
});
await prueba("la reversión deja todo limpio", async () => {
  await db.exec("reset role;"); await db.exec(leer("pendientes/069_votos_carta_REVERTIR.sql"));
  es((await db.query("select count(*)::int n from pg_proc where proname in ('votar_carta','votos_cartas')")).rows[0].n, 0);
  es((await db.query("select to_regclass('public.votos_carta') t")).rows[0].t, null);
});
console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
