// Prueba LOCAL de la 083 (tres sobres, cartas repetidas y descarte) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/083_local_pglite.mjs <repo>/supabase/migrations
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
const abrir = async (s, precio, p = pedido()) => (await uno("select public.abrir_sobre_cartas($1, $2, $3) r", [s, precio, p])).r;
const descartar = async (l, p = pedido()) => (await uno("select public.descartar_repetidas($1::jsonb, $2) r", [JSON.stringify(l), p])).r;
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

const N = { comun: 1, rara: 2, epica: 3, legendaria: 4 };
await prueba("quien ya había comprado tiene su carta; los retirados no", async () => {
  await como(B); igual((await uno("select public.mis_cartas() r")).r, [{ tipo: "personaje", carta: "thor", cantidad: 1 }]);
});
for (const [s, precio, n, min] of [["basico", 100, 3, 0], ["epico", 200, 4, 3], ["legendario", 350, 5, 4]])
  await prueba(`${s}: contenido, precio, asegurada y sin repetir dentro (60 aperturas)`, async () => {
    await db.exec(`delete from public.comodines_jugador; insert into public.movimientos_monedas (jugador, cantidad, motivo) values ('${A}', 100000, 'prueba')`);
    for (let k = 0; k < 60; k++) {
      await db.exec("reset role"); if (k % 8 === 0) await db.exec("delete from public.comodines_jugador"); const antes = (await uno(`select privado.monedas_de('${A}') m`)).m;
      await como(A); const r = await abrir(s, precio), v = r.cartas;
      igual(r.monedas, antes - precio, "saldo"); igual(v.length, n, "cartas");
      igual([v[0].tipo, v[1].tipo, v[2].tipo], ["comodin", "coleccionable", "personaje"]);
      cierto(v[0].id !== "apagado", "comodín apagado"); cierto(new Set(v.map(c => c.tipo + c.id)).size === n, "repetida dentro");
      cierto(Math.max(...v.slice(1).map(c => N[c.rareza])) >= min, "sin la asegurada");
    }
  });
await prueba("cuenta repetidas igual que la suma de lo abierto", async () => {
  await como(A); const mias = (await uno("select public.mis_cartas() r")).r;
  igual(mias.reduce((s, c) => s + c.cantidad, 0), 60 * (2 + 3 + 4)); cierto(mias.some(c => c.cantidad > 1), "ninguna repetida");
});
await prueba("las rarezas salen con sus porcentajes (básico, 1500 cartas)", async () => {
  await db.exec(`insert into public.movimientos_monedas (jugador, cantidad, motivo) select '${A}', 100000, 'prueba'`);
  const h = { comun: 0, rara: 0, epica: 0, legendaria: 0 }; await como(A);
  for (let k = 0; k < 750; k++) { if (k % 8 === 0) { await db.exec("reset role; delete from public.comodines_jugador"); await como(A); } for (const c of (await abrir("basico", 100)).cartas.slice(1)) h[c.rareza]++; }
  for (const [r, p, m] of [["comun", 60, 6], ["rara", 30, 6], ["epica", 8.5, 3], ["legendaria", 1.5, 1.5]]) cierto(Math.abs(h[r] / 15 - p) < m, `${r}: ${h[r] / 15} %`);
});
await prueba("el mismo pedido dos veces no cobra ni da dos veces; con otros datos se rechaza", async () => {
  await como(A); const p = pedido(), a = await abrir("epico", 200, p), b = await abrir("epico", 200, p);
  igual(b.cartas, a.cartas); igual(b.monedas, a.monedas); await falla(() => abrir("basico", 100, p), "pedido inválido");
});
await prueba("rechaza precio viejo, sobre inventado, saldo corto y a quien no tiene acceso", async () => {
  await como(A); await falla(() => abrir("basico", 1), "el precio cambió"); await falla(() => abrir("gratis", 1), "sobre no disponible"); await falla(() => abrir(null, 1), "pedido inválido");
  await como(B); await falla(() => abrir("basico", 100), "saldo insuficiente");
  await como(D); await falla(() => abrir("basico", 100), "sin acceso");
  igual((await como0(`select privado.monedas_de('${D}') m`))[0].m, 100000);
});
await prueba("comodín con 9 copias se cambia por 10 monedas", async () => {
  await db.exec(`insert into public.comodines_jugador select '${C}', id, 9 from public.comodines_tienda where activo`);
  await como(C); const r = await abrir("basico", 100); igual([r.cartas[0].tipo, r.cartas[0].cantidad, r.monedas], ["monedas", 10, 10]);
});
await prueba("comprar un traje da su carta; si sale en un sobre queda desbloqueado", async () => {
  await db.exec(`insert into privado.personajes_comprados values ('${C}', 'batman-returns', 'compra')`);
  igual((await filas(`select cantidad from privado.cartas_jugador where jugador = '${C}' and carta = 'batman-returns'`)).length, 1);
  igual((await filas(`select count(*)::int n from privado.cartas_jugador j where j.carta = 'batman-returns' and j.jugador = '${A}' and not exists (select 1 from privado.personajes_comprados p where p.jugador = j.jugador and p.personaje = j.carta)`))[0].n, 0);
  igual((await filas(`select 1 from privado.personajes_comprados where jugador = '${A}' and personaje <> 'batman-returns'`)).length, 0, "desbloqueó algo que no se vende");
});
await prueba("descartar paga por rareza, deja una y no se repite el pago", async () => {
  await db.exec(`delete from privado.cartas_jugador where jugador = '${B}'; delete from public.comodines_jugador where jugador = '${B}';
    insert into privado.cartas_jugador values ('${B}', 'personaje', 'thanos', 3), ('${B}', 'coleccionable', 'endgame', 2); insert into public.comodines_jugador values ('${B}', 'turno', 4), ('${B}', 'duelo-dados', 2)`);
  await como(B); const l = [{ tipo: "personaje", id: "thanos", cuantas: 2 }, { tipo: "coleccionable", id: "endgame", cuantas: 1 }, { tipo: "comodin", id: "turno", cuantas: 3 }, { tipo: "comodin", id: "duelo-dados", cuantas: 1 }], p = pedido();
  const r = await descartar(l, p); igual([r.gano, r.monedas], [150 + 25 + 15 + 10, 299]);
  igual((await descartar(l, p)).monedas, 299); await falla(() => descartar(l.slice(0, 1)), "repetidas");
  igual((await uno("select public.mis_cartas() r")).r.map(c => c.cantidad), [1, 1]);
});
await prueba("descartar: ni la última, ni partida en dos renglones, ni datos raros; si una falla no cambia ninguna", async () => {
  await db.exec(`update privado.cartas_jugador set cantidad = 2 where jugador = '${B}'`); await como(B);
  const t = { tipo: "personaje", id: "thanos", cuantas: 1 };
  await falla(() => descartar([t, t]), "repetidas"); await falla(() => descartar([t, { tipo: "personaje", id: "elsa", cuantas: 1 }]), "repetidas");
  for (const x of [[], {}, [1], [{ ...t, cuantas: -1 }], [{ ...t, cuantas: 1.5 }], [{ ...t, cuantas: 0 }], [{ ...t, tipo: "otro" }], [{ ...t, id: "'; drop" }], [{ tipo: "personaje", id: "thanos" }], Array(401).fill(t)]) await falla(() => descartar(x), "pedido inválido");
  igual((await uno("select public.mis_cartas() r")).r.map(c => c.cantidad), [2, 2]);
});
await prueba("sin sesión no hay nada, y las tablas no se leen ni se escriben directo", async () => {
  await db.exec("select set_config('request.jwt.claim.sub', '', false); set role anon;");
  for (const f of ["mis_cartas()", `abrir_sobre_cartas('basico', 100, '${pedido()}')`, `descartar_repetidas('[]', '${pedido()}')`]) await falla(() => db.query("select public." + f), "permission denied");
  await db.exec("reset role; set role authenticated"); await falla(() => db.query("select public.mis_cartas()"), "sin sesión");
  await como(B); for (const t of ["catalogo_cartas", "cartas_jugador", "sobres_cartas", "pedidos_cartas"]) await falla(() => db.query("select * from privado." + t), "permission denied");
  await falla(() => db.query(`insert into privado.cartas_jugador values ('${B}', 'personaje', 'elsa', 99)`), "permission denied");
});
await prueba("los sobres viejos quedan apagados", async () => igual((await filas("select 1 from privado.sobres_alv where activo")).length, 0));
console.log(`${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
