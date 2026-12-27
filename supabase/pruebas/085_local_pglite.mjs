// Prueba LOCAL de la 085 (amigos y bloqueos) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal: npm i @electric-sql/pglite@0.2.17 && node <ruta>/085_local_pglite.mjs <ruta>/084_chat.sql <ruta>/085_amigos_bloqueos.sql <ruta>/085_amigos_bloqueos_REVERTIR.sql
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
await db.exec(readFileSync(process.argv[2], "utf8")); await db.exec(readFileSync(process.argv[3], "utf8"));
const enviar = "select id from public.chat_enviar($1, $2)", todo = async sql => (await db.query(sql)).rows;
const rel = async u => { await como(u); return Object.fromEntries((await todo("select * from public.chat_relaciones()")).map(r => [r.jugador, r.relacion])); };
let dir, grupo, general;
await prueba("pedir: uno la ve pedida, el otro que le piden, y le llega un mensaje sin leer", async () => {
  await como(A); await db.query("select public.chat_amigo($1)", [B]); igual(await rel(A), { [B]: "pedida" }); igual(await rel(B), { [A]: "te_pide" }); igual(await rel(C), {});
  await como(B); const l = (await todo("select id, texto, sin_leer from public.chat_lista() where tipo = 'directo'"))[0]; dir = l.id; igual([l.texto, l.sin_leer], ["Te mandé una solicitud de amistad.", 1]); });
await prueba("pedir dos veces no la acepta ni repite el mensaje", async () => { await viejo(); await como(A); await db.query("select public.chat_amigo($1)", [B]); igual(await rel(A), { [B]: "pedida" }); igual(await uno("select count(*)::int from public.chat_mensajes"), 1); });
await prueba("aceptar: amigos los dos", async () => { await como(B); await db.query("select public.chat_amigo($1)", [A]); igual(await rel(A), { [B]: "amigo" }); igual(await rel(B), { [A]: "amigo" }); });
await prueba("quitar: ya no lo son ninguno; un tercero no puede quitarla", async () => { await como(C); await db.query("select public.chat_amigo_quitar($1)", [A]); igual(await rel(A), { [B]: "amigo" }); await como(A); await db.query("select public.chat_amigo_quitar($1)", [B]); igual(await rel(B), {}); });
await prueba("ni a mí, ni a un invitado, ni siendo invitado", async () => { await como(A); for (const x of [A, INV, null]) { await falla("select public.chat_amigo($1)", [x], "sin permiso"); await falla("select public.chat_bloquear($1, true)", [x], "sin permiso"); } await como(INV); await falla("select public.chat_amigo($1)", [A], "sin permiso"); await falla("select public.chat_bloquear($1, true)", [A], "sin permiso"); });
await prueba("pedir muy seguido se frena y no deja la solicitud a medias", async () => { await viejo(); await como(A); await db.query(enviar, [dir, "hola"]); await falla("select public.chat_amigo($1)", [C], "muy seguido"); igual(await rel(A), {}); });
await prueba("bloquear: borra la amistad, y ninguno lee, escribe, llama ni vuelve a pedir", async () => {
  await viejo(); await como(A); await db.query("select public.chat_amigo($1)", [B]); await como(B); await viejo(); await como(B); await db.query("select public.chat_amigo($1)", [A]);
  await como(A); grupo = await uno("select public.chat_grupo_crear('Los viernes', $1)", [[B, C]]); await db.query("select public.chat_bloquear($1, true)", [B]);
  igual(await rel(A), { [B]: "bloqueado" }); igual(await rel(B), {}); await viejo();
  for (const [u, o] of [[A, B], [B, A]]) { await como(u); igual(await uno("select count(*)::int from public.chat_mensajes where canal = $1", [dir]), 0); igual(await uno("select count(*)::int from public.chat_lista() where id = $1", [dir]), 0);
    await falla(enviar, [dir, "x"], "sin permiso"); await falla("select public.chat_directo($1)", [o], "sin permiso"); await falla("select public.chat_amigo($1)", [o], "sin permiso"); igual(await uno("select privado.chat_vivo($1, 'broadcast')", ["voz:" + dir]), false);
    await falla("select public.chat_grupo_crear('Otro', $1)", [[o]], "no válido"); } });
await prueba("el bloqueado ya no ve a quien lo bloqueó; quien bloquea sí lo ve, para desbloquear", async () => { await como(B); igual((await todo("select nombre from public.chat_perfiles()")).map(x => x.nombre), ["Caro"]); await como(A); igual((await todo("select nombre from public.chat_perfiles()")).map(x => x.nombre).sort(), ["Beto", "Caro"]); });
await prueba("en grupo y General: quien bloquea no ve sus mensajes ni los cuenta; los demás sí", async () => {
  await como(B); general = await uno("select id from public.chat_lista() where tipo = 'general'"); await db.query(enviar, [grupo, "soy Beto"]); await viejo(); await como(B); await db.query(enviar, [general, "a todos"]);
  await como(A); igual(await uno("select count(*)::int from public.chat_mensajes where de = $1", [B]), 0); igual(await todo("select texto, sin_leer from public.chat_lista()"), [{ texto: null, sin_leer: 0 }, { texto: null, sin_leer: 0 }]);
  await como(C); igual(await uno("select count(*)::int from public.chat_mensajes where de = $1", [B]), 2); });
await prueba("el bloqueado no puede desbloquearse", async () => { await como(B); await db.query("select public.chat_bloquear($1, false)", [A]); igual(await rel(A), { [B]: "bloqueado" }); });
await prueba("desbloquear: vuelve su historial, no la amistad", async () => { await como(A); await db.query("select public.chat_bloquear($1, false)", [B]); igual(await rel(A), {}); await como(B); igual(await uno("select count(*)::int > 0 from public.chat_mensajes where canal = $1", [dir]), true); await viejo(); await como(B); await db.query(enviar, [dir, "ya"]); });
await prueba("las tablas no se tocan directo y sin sesión no hay nada", async () => { await como(A); for (const t of ["chat_amigos", "chat_bloqueos"]) { await falla(`select * from public.${t}`, [], "permission denied"); await falla(`delete from public.${t}`, [], "permission denied"); } await falla("select privado.chat_cortado($1, $2)", [B, C], "permission denied");
  await como(null); for (const f of ["chat_relaciones()", `chat_amigo('${A}')`, `chat_amigo_quitar('${A}')`, `chat_bloquear('${A}', true)`]) await falla(`select public.${f}`, [], "permission denied"); });
if (process.argv[4]) await prueba("se puede deshacer y el chat sigue", async () => { await como(A); await db.query("select public.chat_bloquear($1, true)", [B]); await db.exec("reset role;"); await db.exec(readFileSync(process.argv[4], "utf8")); igual(await uno("select count(*)::int from pg_class where relname in ('chat_amigos', 'chat_bloqueos')"), 0); await viejo(); await como(A); await db.query(enviar, [dir, "sigo"]); await como(B); igual(await uno("select texto from public.chat_lista() where id = $1", [dir]), "sigo"); igual((await todo("select nombre from public.chat_perfiles()")).length, 2); });
console.log(`${ok} pasan, ${mal} fallan`); process.exit(mal ? 1 : 0);
