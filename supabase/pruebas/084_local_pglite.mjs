// Prueba LOCAL de la 084 (chat) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal: npm i @electric-sql/pglite@0.2.17 && node <ruta>/084_local_pglite.mjs <ruta>/084_chat.sql
import { readFileSync } from "node:fs"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const { PGlite } = await import(pathToFileURL(createRequire(process.cwd() + "/x.js").resolve("@electric-sql/pglite")).href);
const db = new PGlite(); let ok = 0, mal = 0;
const prueba = async (n, f) => { try { await f(); ok++; console.log("  ✓", n); } catch (e) { mal++; console.log("  ✗", n, "→", e.message); } };
const igual = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const falla = async (sql, p, t) => { try { await db.query(sql, p); } catch (e) { if (!e.message.includes(t)) throw new Error("otro error: " + e.message); return; } throw new Error("no falló: " + sql); };
const [A, B, C, INV] = ["a", "b", "c", "d"].map(x => `00000000-0000-0000-0000-00000000000${x}`), SALA = "00000000-0000-0000-0000-0000000000e1";
const como = u => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${u ?? ""}', false); set role ${u ? "authenticated" : "anon"};`);
const uno = async (sql, p = []) => Object.values((await db.query(sql, p)).rows[0] ?? {})[0];
const viejo = () => db.exec("reset role; update public.chat_mensajes set creado = creado - interval '10 seconds'; update public.chat_leidos set hasta = hasta - interval '10 seconds';");
await db.exec(`create role anon; create role authenticated; create schema auth; create schema privado; create schema realtime;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic', true) $$;
create table realtime.messages (id int generated always as identity, extension text); alter table realtime.messages enable row level security;
grant usage on schema auth, public, realtime, privado to authenticated; grant usage on schema auth, public to anon; grant execute on all functions in schema auth, realtime to anon, authenticated;
grant select, insert on realtime.messages to authenticated; create publication supabase_realtime;
create table public.perfiles (id uuid primary key, nombre text, mayor_18 boolean default true, invitado boolean default false, rapida boolean not null default false);
create table public.eventos (id uuid primary key, cerrado boolean default false, inicia timestamptz default now());
create table public.miembros_evento (evento uuid references public.eventos on delete cascade, jugador uuid, primary key (evento, jugador));
create table public.figuras_jugador (jugador uuid, figura jsonb, activa boolean);
create function public.nivel_por_xp(int) returns int language sql as $$ select 1 $$;
create function privado.saldos_de(p uuid, e uuid default null) returns table (acumulada int) language sql as $$ select 0 $$;
create function privado.es_miembro(p uuid) returns boolean language sql stable security definer as $$ select exists (select 1 from public.miembros_evento where evento = p and jugador = auth.uid()) $$;
insert into public.perfiles values ('${A}', 'Ana'), ('${B}', 'Beto'), ('${C}', 'Caro'); insert into public.perfiles values ('${INV}', 'Inv', true, true);
insert into public.eventos (id) values ('${SALA}'); insert into public.miembros_evento values ('${SALA}', '${A}'), ('${SALA}', '${INV}');`);
await db.exec(readFileSync(process.argv[2], "utf8"));
const enviar = "select id from public.chat_enviar($1, $2)";
let dir, grupo, sala, general;
await prueba("directo: el mismo canal para los dos", async () => { await como(A); dir = await uno("select public.chat_directo($1)", [B]); await como(B); igual(await uno("select public.chat_directo($1)", [A]), dir); });
await prueba("se guarda y el otro lo ve sin leer aunque no estaba", async () => {
  await como(A); await db.query(enviar, [dir, "  hola\n\tBeto "]); await como(B);
  igual((await db.query("select tipo, texto, sin_leer from public.chat_lista() where id = $1", [dir])).rows, [{ tipo: "directo", texto: "hola Beto", sin_leer: 1 }]);
  await db.query("select public.chat_leido($1)", [dir]); igual(await uno("select sin_leer from public.chat_lista() where id = $1", [dir]), 0); });
await prueba("una tercera cuenta no lee, no escribe, no marca y no entra a la voz", async () => {
  await como(C); igual(await uno("select count(*)::int from public.chat_mensajes"), 0); igual(await uno("select count(*)::int from public.chat_lista() where id = $1", [dir]), 0);
  await falla(enviar, [dir, "x"], "sin permiso"); await falla("select public.chat_leido($1)", [dir], "sin permiso"); igual(await uno("select privado.chat_vivo($1, 'broadcast')", ["voz:" + dir]), false); });
await prueba("nadie escribe ni borra directo, ni ve quién está en qué canal", async () => {
  await como(A); await falla("insert into public.chat_mensajes (canal, de, texto) values ($1, $2, 'x')", [dir, B], "permission denied"); await falla("delete from public.chat_mensajes", [], "permission denied");
  await falla("select * from public.chat_miembros", [], "permission denied"); await falla("select * from public.chat_canales", [], "permission denied"); });
await prueba("sin sesión no hay nada", async () => { await como(null); await falla("select * from public.chat_mensajes", [], "permission denied"); await falla("select * from public.chat_perfiles()", [], "permission denied"); await falla("select public.chat_visita()", [], "permission denied"); });
await prueba("tope: uno por segundo y 30 en cinco minutos", async () => {
  await viejo(); await como(A); await db.query(enviar, [dir, "1"]); await falla(enviar, [dir, "2"], "muy seguido");
  await db.exec(`reset role; insert into public.chat_mensajes (canal, de, texto, creado) select '${dir}', '${A}', 'x', now() - interval '1 minute' from generate_series(1, 30);`);
  await viejo(); await como(A); await falla(enviar, [dir, "3"], "muy seguido"); await db.exec("reset role; delete from public.chat_mensajes;"); });
await prueba("largo: vacío y 201 no pasan, 200 sí", async () => { await como(A); await falla(enviar, [dir, " \n "], "no válido"); await falla(enviar, [dir, "a".repeat(201)], "no válido"); await db.query(enviar, [dir, "a".repeat(200)]); });
await prueba("grupo: lo ven sus miembros y, al salir, ya no", async () => {
  await viejo(); await como(A); grupo = await uno("select public.chat_grupo_crear('Los viernes', $1)", [[B, A]]); await db.query(enviar, [grupo, "aquí"]);
  await como(B); igual(await uno("select count(*)::int from public.chat_mensajes where canal = $1", [grupo]), 1); await db.query("select public.chat_grupo_agregar($1, $2)", [grupo, [C]]);
  await como(C); igual(await uno("select cardinality(miembros) from public.chat_lista() where id = $1", [grupo]), 3); await db.query("select public.chat_grupo_salir($1)", [grupo]);
  igual(await uno("select count(*)::int from public.chat_mensajes where canal = $1", [grupo]), 0); await falla("select public.chat_grupo_agregar($1, $2)", [grupo, [C]], "sin permiso"); });
await prueba("grupo: sin gente, con invitado o con nombre corto no", async () => { await como(A); await falla("select public.chat_grupo_crear('Hola', '{}')", [], "no válido"); await falla("select public.chat_grupo_crear('Hola', $1)", [[INV]], "no válido"); await falla("select public.chat_grupo_crear(' a ', $1)", [[B]], "no válido"); });
await prueba("grupo: caben 14, no 15", async () => { await db.exec("reset role;"); const g = []; for (let i = 0; i < 13; i++) { const u = `00000000-0000-0000-0000-0000000001${String(i).padStart(2, "0")}`; g.push(u); await db.query("insert into public.perfiles values ($1, 'X')", [u]); }
  await como(A); const l = await uno("select public.chat_grupo_crear('Lleno', $1)", [g]); await falla("select public.chat_grupo_agregar($1, $2)", [l, [B]], "grupo lleno"); });
await prueba("directo no se vuelve grupo ni se abandona", async () => { await como(A); await falla("select public.chat_grupo_agregar($1, $2)", [dir, [C]], "sin permiso"); await falla("select public.chat_grupo_salir($1)", [dir], "sin permiso"); });
await prueba("sala: solo quienes están en ella, invitados incluidos", async () => { await como(A); sala = await uno("select public.chat_de_sala($1)", [SALA]); await como(INV); igual(await uno("select public.chat_de_sala($1)", [SALA]), sala); await db.query(enviar, [sala, "ya"]);
  await como(B); await falla("select public.chat_de_sala($1)", [SALA], "sin permiso"); await falla(enviar, [sala, "x"], "sin permiso"); });
await prueba("invitado: sin lista de perfiles ni directos", async () => { await como(INV); igual(await uno("select count(*)::int from public.chat_perfiles()"), 0); await falla("select public.chat_directo($1)", [A], "sin permiso"); await como(A); await falla("select public.chat_directo($1)", [INV], "sin permiso"); await falla("select public.chat_directo($1)", [A], "sin permiso"); });
await prueba("general: lo leen todos; no hay voz general", async () => { await viejo(); await como(A); general = await uno("select id from public.chat_lista() where tipo = 'general'"); await db.query(enviar, [general, "a todos"]); await como(C); igual(await uno("select texto from public.chat_mensajes"), "a todos"); igual(await uno("select privado.chat_vivo($1, 'broadcast')", ["voz:" + general]), false); });
await prueba("en vivo: su voz sí; por el canal de en línea no pasan mensajes; temas raros no", async () => { await como(A); const v = (t, e) => uno("select privado.chat_vivo($1, $2)", [t, e]);
  igual([await v("voz:" + dir, "broadcast"), await v("alv-hub", "presence"), await v("alv-hub", "broadcast"), await v("voz:x", "broadcast"), await v("otra", "broadcast")], [true, true, false, false, false]);
  await db.exec(`select set_config('realtime.topic', 'voz:${dir}', false); insert into realtime.messages (extension) values ('broadcast');`); await como(C); await falla("insert into realtime.messages (extension) values ('broadcast')", [], "row-level security"); });
await prueba("última visita y perfiles sin mí ni invitados", async () => { await como(B); await db.query("select public.chat_visita()"); await como(A); const r = (await db.query("select nombre, visto is not null v from public.chat_perfiles()")).rows; igual(r[0], { nombre: "Beto", v: true }); igual(r.some(x => x.nombre === "Ana" || x.nombre === "Inv"), false); });
await prueba("lo de más de 90 días se borra al escribir ahí", async () => { await db.exec("reset role; update public.chat_mensajes set creado = now() - interval '91 days';"); await como(A); await db.query(enviar, [general, "nuevo"]); igual(await uno("select count(*)::int from public.chat_mensajes where canal = $1", [general]), 1); });
if (process.argv[3]) await prueba("se puede deshacer", async () => { await db.exec("reset role;"); await db.exec(readFileSync(process.argv[3], "utf8")); igual(await uno("select count(*)::int from pg_class where relname like 'chat_%'"), 0); });
console.log(`${ok} pasan, ${mal} fallan`); process.exit(mal ? 1 : 0);
