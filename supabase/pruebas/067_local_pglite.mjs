// Prueba LOCAL de la 067 (relevo del anfitrión) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/067_local_pglite.mjs <repo>/supabase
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
const [A, B, C, FUERA, EV, CERRADA, P] = [1, 2, 3, 4, 10, 11, 20].map(id);
const como = async u => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${u}', false); set role authenticated;`); };
const admin = () => db.exec("reset role;");
const relevo = async () => { await admin(); return (await db.query(`select coanfitrion c from public.eventos where id = '${EV}'`)).rows[0].c; };
const es = (a, b) => { if (a !== b) throw new Error(`esperaba ${b} y fue ${a}`); };
const nombrar = (q, e = EV) => `select public.nombrar_relevo('${e}', ${q ? `'${q}'` : "null"})`;

// Copia de las políticas vivas de acciones y de es_anfitrion/es_miembro (leídas de producción el 17 dic 2026).
await db.exec(`
create role anon; create role authenticated; create schema auth; create schema privado;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public, privado to authenticated, anon;
create table public.eventos (id uuid primary key, anfitrion uuid, coanfitrion uuid, cerrado boolean not null default false);
create table public.miembros_evento (evento uuid references public.eventos (id) on delete cascade, jugador uuid, primary key (evento, jugador));
create table public.partidas (id uuid primary key, evento uuid, terminada timestamptz);
create table public.acciones (id text primary key, partida uuid, jugador uuid, tipo text, datos jsonb not null default '{}');
create function privado.es_anfitrion(p_evento uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eventos e where e.id = p_evento and (select auth.uid()) in (e.anfitrion, e.coanfitrion)) $$;
create function privado.es_miembro(p_evento uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros_evento m where m.evento = p_evento and m.jugador = (select auth.uid())) $$;
alter table public.eventos enable row level security; alter table public.miembros_evento enable row level security;
alter table public.partidas enable row level security; alter table public.acciones enable row level security;
grant select on public.eventos, public.partidas to authenticated; grant select, insert on public.acciones to authenticated;
create policy eventos_leer on public.eventos for select to authenticated using (privado.es_miembro(id));
create policy partidas_leer on public.partidas for select to authenticated using (privado.es_miembro(evento));
create policy acciones_crear on public.acciones for insert to authenticated with check (jugador = (select auth.uid()) and tipo <> 'comodin' and exists (
  select 1 from public.partidas p where p.id = acciones.partida and p.terminada is null and privado.es_miembro(p.evento) and (acciones.tipo <> 'control' or privado.es_anfitrion(p.evento))));
create policy acciones_leer on public.acciones for select to authenticated using (jugador = (select auth.uid()) or exists (
  select 1 from public.partidas p where p.id = acciones.partida and privado.es_anfitrion(p.evento)));
insert into public.eventos values ('${EV}', '${A}', null, false), ('${CERRADA}', '${A}', null, true);
insert into public.miembros_evento values ('${EV}', '${A}'), ('${EV}', '${B}'), ('${EV}', '${C}'), ('${CERRADA}', '${A}'), ('${CERRADA}', '${B}');
insert into public.partidas values ('${P}', '${EV}', null);
insert into public.acciones values ('arranque', '${P}', '${A}', 'control', '{}'), ('voto-c', '${P}', '${C}', 'contestar', '{}');
`);
await db.exec(leer("migrations/067_relevo_anfitrion.sql"));
await db.exec(leer("migrations/067_relevo_anfitrion.sql")); // se puede repetir

const control = (n, u) => `insert into public.acciones values ('${n}', '${P}', '${u}', 'control', '{}')`;
await prueba("antes de nombrarlo, un jugador no manda controles ni lee lo de otros", async () => {
  await como(B); await falla(control("c1", B), "row-level security");
  es((await db.query("select * from public.acciones")).rows.length, 0);
});
await prueba("sin sesión y sin rol no se puede", async () => {
  await como(""); await falla(nombrar(B), "sin sesión");
  await db.exec("reset role; set role anon;"); await falla(nombrar(B), "permission denied");
});
await prueba("un jugador no se nombra solo", async () => { await como(B); await falla(nombrar(B), "sin permiso"); es(await relevo(), null); });
await prueba("quien no está en la sala no nombra", async () => { await como(FUERA); await falla(nombrar(FUERA), "sin permiso"); });
await prueba("el anfitrión no nombra a alguien de fuera ni a sí mismo, ni en sala cerrada", async () => {
  await como(A); await falla(nombrar(FUERA), "jugador no válido"); await falla(nombrar(A), "jugador no válido"); await falla(nombrar(B, CERRADA), "sin permiso");
});
await prueba("el anfitrión nombra y el relevo ya puede llevar la partida", async () => {
  await como(A); await db.query(nombrar(B)); es(await relevo(), B);
  await como(B); await db.query(control("c2", B)); es((await db.query("select * from public.acciones")).rows.length, 3);
});
await prueba("el relevo no nombra a otro y los demás siguen igual", async () => {
  await como(B); await falla(nombrar(C), "sin permiso");
  await como(C); await falla(control("c3", C), "row-level security"); es((await db.query("select * from public.acciones")).rows.length, 1);
});
await prueba("al cambiar de relevo, el anterior pierde el permiso", async () => {
  await como(A); await db.query(nombrar(C));
  await como(B); await falla(control("c4", B), "row-level security");
});
await prueba("si sale de la sala deja de ser el relevo; si sale otro, no cambia", async () => {
  await admin(); await db.query(`delete from public.miembros_evento where evento = '${EV}' and jugador = '${B}'`); es(await relevo(), C);
  await db.query(`delete from public.miembros_evento where evento = '${EV}' and jugador = '${C}'`); es(await relevo(), null);
});
await prueba("null quita el relevo", async () => {
  await admin(); await db.query(`insert into public.miembros_evento values ('${EV}', '${B}')`);
  await como(A); await db.query(nombrar(B)); await db.query(nombrar(null)); es(await relevo(), null);
});
await prueba("borrar una sala con relevo no truena, y la reversión deja todo como antes", async () => {
  await como(A); await db.query(nombrar(B)); await admin();
  await db.exec(leer("pendientes/067_relevo_anfitrion_REVERTIR.sql")); es(await relevo(), null);
  await db.exec(leer("migrations/067_relevo_anfitrion.sql")); await como(A); await db.query(nombrar(B)); await admin();
  await db.query(`delete from public.eventos where id = '${EV}'`);
});
console.log(`${ok} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
