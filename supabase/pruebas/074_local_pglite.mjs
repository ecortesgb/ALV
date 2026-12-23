// Prueba LOCAL de la 074 (perfiles rápidos) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/074_local_pglite.mjs <repo>/supabase/migrations
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const MIG = process.argv[2];
const db = new PGlite();
let ok = 0, mal = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ✓", nombre); } catch (e) { mal++; console.log("  ✗", nombre, "→", e.message); } };
const igual = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const como = async uid => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); };
const anon = async () => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`); };
const admin = async () => { await db.exec("reset role;"); };
const falla = async (fn, texto) => { try { await fn(); } catch (e) { if (!e.message.includes(texto)) throw new Error("otro error: " + e.message); return; } throw new Error("no falló"); };
const crear = (nombre) => db.query("select public.crear_perfil_rapido($1)", [nombre]);

await db.exec(`
create role anon; create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
create table auth.users (id uuid primary key, email text, created_at timestamptz default now());
create table public.perfiles (id uuid primary key, nombre text not null check (char_length(nombre) between 1 and 30),
  rapida boolean not null default false, mayor_18 boolean not null default false);
create table public.datos_cuenta (jugador uuid primary key);
insert into auth.users values
  ('${id(1)}', 'perfil_ana@jugadores.alv.invalid', now()),
  ('${id(2)}', 'perfil_beto@jugadores.alv.invalid', now() - interval '1 hour'),
  ('${id(3)}', 'usuario7@jugadores.alv.invalid', now()),
  ('${id(4)}', 'perfil_cata@jugadores.alv.invalid', now()),
  ('${id(5)}', 'perfil_dani@jugadores.alv.invalid', now());
insert into public.perfiles (id, nombre) values ('${id(1)}', 'perfil_ana'), ('${id(2)}', 'perfil_beto'), ('${id(3)}', 'usuario7'),
  ('${id(4)}', 'perfil_cata'), ('${id(5)}', 'perfil_dani');
insert into public.datos_cuenta values ('${id(4)}');
`);
await db.exec(readFileSync(join(MIG, "074_perfiles_rapidos.sql"), "utf8"));

console.log("Pruebas:");
await prueba("una cuenta perfil_ recién creada queda como perfil rápido, mayor de edad y con su nombre", async () => {
  await como(id(1)); await crear("  Ana   María "); await admin();
  igual((await db.query(`select nombre, rapida, mayor_18 from public.perfiles where id = '${id(1)}'`)).rows[0], { nombre: "Ana María", rapida: true, mayor_18: true });
});
await prueba("no se puede repetir en la misma cuenta", async () => { await como(id(1)); await falla(() => crear("Otra"), "ya creado"); await admin(); });
await prueba("una cuenta perfil_ vieja (más de 15 min) no se convierte", async () => { await como(id(2)); await falla(() => crear("Beto"), "no es perfil rápido"); await admin(); });
await prueba("una cuenta usuarioN no se convierte", async () => { await como(id(3)); await falla(() => crear("Siete"), "no es perfil rápido"); await admin(); });
await prueba("una cuenta con datos de cuenta no se convierte", async () => { await como(id(4)); await falla(() => crear("Cata"), "no es perfil rápido"); await admin(); });
await prueba("nombre de 1 letra o de 21 se rechaza", async () => {
  await como(id(5)); await falla(() => crear("D"), "nombre no válido"); await falla(() => crear("x".repeat(21)), "nombre no válido"); await admin();
});
await prueba("sin sesión no se puede", async () => { await como(""); await falla(() => crear("Nadie"), "sin sesión"); await admin(); });
await prueba("anon no tiene permiso", async () => { await anon(); await falla(() => crear("Nadie"), "permission denied"); await admin(); });
await prueba("las demás cuentas no cambiaron", async () => {
  igual((await db.query(`select count(*)::int n from public.perfiles where rapida`)).rows[0].n, 1);
});
await prueba("la reversión quita la función", async () => {
  await db.exec(readFileSync(join(MIG, "..", "pendientes", "074_perfiles_rapidos_REVERTIR.sql"), "utf8"));
  igual((await db.query(`select count(*)::int n from pg_proc where proname = 'crear_perfil_rapido'`)).rows[0].n, 0);
});
console.log(`${ok} bien, ${mal} mal`);
process.exitCode = mal ? 1 : 0;
