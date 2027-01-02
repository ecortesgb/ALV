// Prueba LOCAL de la 096 (comprar una carta suelta) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/096_local_pglite.mjs <repo>/supabase/migrations
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const db = new PGlite();
let ok = 0, mal = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ✓", nombre); } catch (e) { mal++; console.log("  ✗", nombre, "→", e.message); } finally { await db.exec("reset role;"); } };
const igual = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const cierto = (v, m) => { if (!v) throw new Error(m); };
const falla = async (fn, texto) => { try { await fn(); } catch (e) { if (e.message.includes(texto)) return; throw new Error(`falló con «${e.message}», esperaba «${texto}»`); } throw new Error(`debía fallar con «${texto}»`); };
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const A = id(0xa), B = id(0xb), C = id(0xc), D = id(0xd);
let np = 0; const pedido = () => `11111111-1111-1111-1111-${String(++np).padStart(12, "0")}`;
const como = async uid => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); };
const filas = async (sql, p = []) => (await db.query(sql, p)).rows;
const uno = async (sql, p = []) => (await filas(sql, p))[0];
const comprar = async (t, c, precio, p = pedido()) => (await uno("select public.comprar_carta($1, $2, $3, $4) r", [t, c, precio, p])).r;
const como0 = async (sql, p) => { await db.exec("reset role"); return filas(sql, p); };

await db.exec(`
create role anon; create role authenticated;
create schema auth; create schema privado;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public, privado to authenticated, anon;
create table public.perfiles (id uuid primary key);
create table public.movimientos_monedas (id bigint generated always as identity, jugador uuid not null, cantidad int not null check (cantidad <> 0 and cantidad between -100000 and 100000), motivo text not null check (char_length(motivo) between 1 and 60));
create function privado.monedas_de(p uuid) returns int language sql stable security definer set search_path = '' as $$ select coalesce(sum(m.cantidad), 0)::int from public.movimientos_monedas m where m.jugador = p $$;
create function public.puedo_ver_personajes() returns boolean language sql stable as $$ select auth.uid() <> '${D}' $$;
create table privado.catalogo_tienda_personajes (id text primary key, rareza text, activo boolean default true);
insert into privado.catalogo_tienda_personajes values ('batman-returns', 'epica', true), ('thor', 'rara', false), ('superior-spider-man', 'rara', false);
create table privado.personajes_comprados (jugador uuid, personaje text references privado.catalogo_tienda_personajes (id), origen text not null default 'compra' check (origen in ('compra', 'nivel', 'regalo')), primary key (jugador, personaje));
create table public.comodines_tienda (id text primary key, especial boolean not null default false, activo boolean not null default true);
insert into public.comodines_tienda values ('turno', false, true), ('escudo', false, true), ('duelo-dados', true, true), ('apagado', false, false);
create table public.comodines_jugador (jugador uuid, comodin text, cantidad int not null check (cantidad between 0 and 9), primary key (jugador, comodin));
create table privado.sobres_alv (id text primary key, activo boolean not null default true); insert into privado.sobres_alv values ('basico');
insert into public.perfiles values ('${A}'), ('${B}'), ('${C}'), ('${D}');
insert into public.movimientos_monedas (jugador, cantidad, motivo) select j, 100000, 'prueba' from unnest(array['${A}', '${D}']::uuid[]) j;
insert into public.movimientos_monedas (jugador, cantidad, motivo) values ('${B}', 99, 'prueba'), ('${C}', 100, 'prueba');
insert into privado.personajes_comprados values ('${B}', 'thor', 'nivel'), ('${B}', 'superior-spider-man', 'compra');
`);
await db.exec(readFileSync(join(process.argv[2], "083_sobres_cartas.sql"), "utf8"));
await db.exec(readFileSync(join(process.argv[2], "096_comprar_carta.sql"), "utf8"));
const monedas = async u => (await como0("select privado.monedas_de($1) m", [u]))[0].m;
const carta = async (u, c) => (await como0("select cantidad from privado.cartas_jugador where jugador = $1 and carta = $2", [u, c]))[0]?.cantidad ?? 0;
const comun = (await como0("select id from privado.catalogo_cartas where tipo = 'coleccionable' and rareza = 'comun' order by id limit 3")).map(x => x.id);

await prueba("compra un arte: cobra su precio y da una copia", async () => { await como(C); const r = await comprar("coleccionable", comun[0], 80); igual(r.monedas, 20); igual(await monedas(C), 20); igual(await carta(C, comun[0]), 1); });
await prueba("sin saldo no cobra ni entrega", async () => { await como(C); await falla(() => comprar("coleccionable", comun[1], 80), "saldo insuficiente"); igual(await monedas(C), 20); igual(await carta(C, comun[1]), 0); });
await prueba("el mismo pedido dos veces cobra una sola vez", async () => { await como(A); const p = pedido(), a = await comprar("coleccionable", comun[0], 80, p), b = await comprar("coleccionable", comun[0], 80, p); igual(a, b); igual(await monedas(A), 99920); igual(await carta(A, comun[0]), 1); });
await prueba("un pedido repetido con otra carta no pasa", async () => { await como(A); const p = pedido(); await comprar("coleccionable", comun[1], 80, p); await falla(() => comprar("coleccionable", comun[2], 80, p), "pedido inválido"); igual(await carta(A, comun[2]), 0); });
await prueba("la que ya se tiene no se vende otra vez", async () => { await como(A); await falla(() => comprar("coleccionable", comun[0], 80), "tienes"); igual(await monedas(A), 99840); });
await prueba("el precio lo pone el servidor", async () => { await como(A); for (const x of [1, 0, -80, 250]) await falla(() => comprar("coleccionable", comun[2], x), "precio"); igual(await monedas(A), 99840); });
await prueba("los cuatro precios por rareza", async () => { for (const [r, n] of [["comun", 80], ["rara", 250], ["epica", 900], ["legendaria", 3000]]) { const c = (await como0("select tipo, id from privado.catalogo_cartas c where rareza = $1 and not exists (select 1 from privado.cartas_jugador j where j.jugador = $2 and j.carta = c.id) order by id desc limit 1", [r, A]))[0], m = await monedas(A); await como(A); await comprar(c.tipo, c.id, n); igual(await monedas(A), m - n, r); } });
await prueba("un personaje de venta queda desbloqueado y con una sola copia", async () => { const r = (await como0("select rareza from privado.catalogo_cartas where tipo = 'personaje' and id = 'batman-returns'"))[0].rareza; await como(A); await comprar("personaje", "batman-returns", { comun: 80, rara: 250, epica: 900, legendaria: 3000 }[r]); igual(await carta(A, "batman-returns"), 1); igual((await como0("select origen from privado.personajes_comprados where jugador = $1", [A])).map(x => x.origen), ["compra"]); });
await prueba("no hay cartas inventadas, apagadas ni tácticas", async () => { await db.exec(`update privado.catalogo_cartas set activo = false where id = '${comun[2]}'`); await como(A); await falla(() => comprar("coleccionable", "no-existe", 80), "no disponible"); await falla(() => comprar("coleccionable", comun[2], 80), "no disponible"); await falla(() => comprar("comodin", "turno", 80), "no disponible"); await falla(() => comprar("personaje", comun[1], 80), "no disponible"); await falla(() => comprar(null, null, null), "inválido"); });
await prueba("sin acceso a personajes, sin sesión o anónimo no compra", async () => { await como(D); await falla(() => comprar("coleccionable", comun[0], 80), "sin acceso"); await como(""); await falla(() => comprar("coleccionable", comun[0], 80), "sin sesión"); await db.exec("reset role; set role anon;"); await falla(() => comprar("coleccionable", comun[0], 80), "permission denied"); });
console.log(`${ok} pasan, ${mal} fallan`); process.exit(mal ? 1 : 0);
