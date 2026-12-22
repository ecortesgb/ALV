// Prueba LOCAL de la 072 (aros de saga, nivel en la sala y nivel máximo 100) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/072_local_pglite.mjs <repo>/supabase/migrations
//      Con «--sin-072» corre sin la 072: fallan los casos nuevos.
// La 072 se guarda con el md5 de los cuerpos vivos en producción; PGlite escribe las funciones con otro formato, así que
// la prueba cambia esos md5 por los de sus propios cuerpos (lo demás del archivo corre tal cual).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const MIG = process.argv[2];
const SIN = process.argv.includes("--sin-072");
const db = new PGlite();
let ok = 0, mal = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ✓", nombre); } catch (e) { mal++; console.log("  ✗", nombre, "→", e.message); } finally { await db.exec("reset role;"); } };
const igual = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const cierto = (v, m) => { if (!v) throw new Error(m); };
const falla = async (fn, texto) => { try { await fn(); } catch (e) { if (!texto || e.message.includes(texto)) return; throw new Error(`falló con «${e.message}», esperaba «${texto}»`); } throw new Error(`debía fallar con «${texto}»`); };
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const A = id(0xa), B = id(0xb), C = id(0xc);
const EV = id(0xe1), EV2 = id(0xe2);
const pedido = n => `11111111-1111-1111-1111-${String(n).padStart(12, "0")}`;
const como = async uid => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); };
const anon = async () => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`); };
const filas = async (sql, p = []) => (await db.query(sql, p)).rows;
const uno = async (sql, p = []) => (await filas(sql, p))[0];

const m001 = readFileSync(join(MIG, "001_base.sql"), "utf8");
const nivel001 = m001.slice(m001.indexOf("create function public.nivel_por_xp"), m001.indexOf("end $$;", m001.indexOf("create function public.nivel_por_xp")) + 7);
const m058 = readFileSync(join(MIG, "058_tienda_v2.sql"), "utf8");
const i58 = m058.indexOf("create function public.abrir_sobre_alv");
const abrir058 = m058.slice(i58, m058.indexOf("end $$;", i58) + 7);

await db.exec(`
create role anon; create role authenticated;
create schema auth; create schema privado;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
create table public.perfiles (id uuid primary key, nombre text not null);
create table public.eventos (id uuid primary key, inicia timestamptz default now(), cerrado boolean not null default false);
create table public.miembros_evento (evento uuid references public.eventos (id), jugador uuid references public.perfiles (id), primary key (evento, jugador));
create table public.movimientos_xp (jugador uuid, xp int);
create table public.movimientos_monedas (id bigint generated always as identity, jugador uuid, cantidad int, motivo text);
create function privado.saldos_de(p_jugador uuid, p_evento uuid default null) returns table (acumulada int, disponible int, del_evento int, evento uuid)
  language sql stable security definer set search_path = '' as $$
  select coalesce(sum(x.xp), 0)::int, 0, 0, null::uuid from public.movimientos_xp x where x.jugador = p_jugador $$;
create function privado.monedas_de(p_jugador uuid) returns int language sql stable security definer set search_path = '' as $$
  select coalesce(sum(m.cantidad), 0)::int from public.movimientos_monedas m where m.jugador = p_jugador $$;
create function public.puedo_ver_personajes() returns boolean language sql stable as $$ select true $$;
create table privado.catalogo_tienda_personajes (id text primary key, rareza text, activo boolean default true);
create table privado.personajes_comprados (jugador uuid, personaje text, origen text, primary key (jugador, personaje));
create table privado.accesorios_tienda (id text primary key, donante text, parte text, activo boolean default true);
create table privado.accesorios_jugador (jugador uuid, pieza text, origen text, primary key (jugador, pieza));
create table public.comodines_tienda (id text primary key, especial boolean default false, activo boolean default true);
create table public.comodines_jugador (jugador uuid, comodin text, cantidad int, primary key (jugador, comodin));
insert into public.comodines_tienda (id) values ('escudo');
create table privado.sobres_alv (id text primary key, precio int, ranuras text[], pesos jsonb, minimo text, activo boolean not null default true);
insert into privado.sobres_alv values ('prueba', 1, array['accesorio', 'accesorio', 'accesorio'], '{"rara": 0, "epica": 100, "legendaria": 0}', null, true);
create table privado.pedidos_sobres_alv (jugador uuid, pedido uuid, sobre text, precio int, cartas jsonb, primary key (jugador, pedido));
${nivel001}
${abrir058}
grant execute on function public.abrir_sobre_alv(text, int, uuid) to authenticated;
insert into public.perfiles values ('${A}', 'Ana'), ('${B}', 'Beto'), ('${C}', 'Cata');
insert into public.eventos (id) values ('${EV}'), ('${EV2}');
insert into public.miembros_evento values ('${EV}', '${A}'), ('${EV}', '${B}'), ('${EV2}', '${C}');
insert into public.movimientos_xp values ('${A}', 106919), ('${B}', 10000000), ('${C}', 300);
insert into public.movimientos_monedas (jugador, cantidad, motivo) values ('${A}', 1000, 'prueba'), ('${B}', 100, 'prueba'), ('${C}', 100000, 'prueba');
`);

if (!SIN) {
  let mig = readFileSync(join(MIG, "072_aros_nivel.sql"), "utf8");
  const md5s = [...new Set([...mig.matchAll(/<> '([0-9a-f]{32})'/g)].map(m => m[1]))];
  cierto(md5s.length === 2, "la 072 no trae las guardas de md5 de las dos funciones");
  const vivo = async f => (await uno(`select md5(pg_get_functiondef('${f}'::regprocedure)) m`)).m;
  mig = mig.split(md5s[0]).join(await vivo("public.nivel_por_xp(integer)")).split(md5s[1]).join(await vivo("public.abrir_sobre_alv(text,integer,uuid)"));
  await db.exec(mig);
}

console.log(SIN ? "Sin la 072:" : "Con la 072:");
await prueba("comprar con saldo descuenta 250 y el aro queda en «mios»", async () => {
  await como(A);
  const r = (await uno(`select public.comprar_aro('saga-noche', 250, '${pedido(1)}') r`)).r;
  igual(r.monedas, 750);
  igual((await uno(`select public.estado_aros() e`)).e.mios, ["saga-noche"]);
});
await prueba("repetir el mismo pedido no cobra otra vez", async () => {
  await como(A);
  const r = (await uno(`select public.comprar_aro('saga-noche', 250, '${pedido(1)}') r`)).r;
  igual([r.monedas, r.repetido], [750, true]);
});
await prueba("un precio distinto se rechaza", async () => {
  await como(A);
  await falla(() => db.query(`select public.comprar_aro('saga-magia', 100, '${pedido(2)}')`), "el precio cambió");
});
await prueba("sin saldo se rechaza", async () => {
  await como(B);
  await falla(() => db.query(`select public.comprar_aro('saga-magia', 250, '${pedido(3)}')`), "saldo insuficiente");
});
await prueba("elegir una saga que no es tuya falla", async () => {
  await como(A);
  await falla(() => db.query(`select public.elegir_aro('saga-magia')`), "no es tuyo");
});
await prueba("elegir la tuya y volver al rango (null)", async () => {
  await como(A);
  await db.query(`select public.elegir_aro('saga-noche')`);
  igual((await uno(`select public.estado_aros() e`)).e.elegido, "saga-noche");
  await db.query(`select public.elegir_aro(null)`);
  igual((await uno(`select public.estado_aros() e`)).e.elegido, null);
  await db.query(`select public.elegir_aro('saga-noche')`);
});
await prueba("niveles_sala: nivel y aro de cada miembro (tope 100)", async () => {
  await como(B);
  const r = await filas(`select jugador, nivel, aro from public.niveles_sala('${EV}') order by jugador`);
  igual(r.map(x => [x.jugador, x.nivel, x.aro]), [[A, 99, "saga-noche"], [B, 100, null]]);
});
await prueba("niveles_sala: nada a quien no es miembro", async () => {
  await como(C);
  igual((await filas(`select * from public.niveles_sala('${EV}')`)).length, 0);
});
await prueba("si ya no tiene el aro elegido, niveles_sala da el de rango (null)", async () => {
  await db.exec(`delete from privado.aros_jugador where jugador = '${A}'`);
  await como(B);
  igual((await uno(`select aro from public.niveles_sala('${EV}') where jugador = '${A}'`)).aro, null);
});
await prueba("nivel_por_xp topa en 100", async () => {
  igual((await uno(`select public.nivel_por_xp(10000000) n`)).n, 100);
  igual((await uno(`select public.nivel_por_xp(106920) n`)).n, 100);
  igual((await uno(`select public.nivel_por_xp(106919) n`)).n, 99);
  igual((await uno(`select public.nivel_por_xp(0) n`)).n, 1);
});
await prueba("sin sesión (anon) no se ejecuta ninguna función nueva", async () => {
  await anon();
  for (const f of ["public.estado_aros()", `public.niveles_sala('${EV}')`, "public.elegir_aro(null)", `public.comprar_aro('saga-magia', 250, '${pedido(9)}')`])
    await falla(() => db.query(`select ${f}`), "permission denied");
});
await prueba("los sobres dan aros como carta épica sin repetir hasta tener los 6", async () => {
  await como(C);
  const vistos = [];
  for (let k = 0; k < 60 && vistos.length < 6; k++) {
    const r = (await uno(`select public.abrir_sobre_alv('prueba', 1, '${pedido(100 + k)}') r`)).r;
    for (const c of r.cartas) if (c.tipo === "aro") { cierto(c.rareza === "epica", "rareza"); cierto(!vistos.includes(c.id), "repetido " + c.id); vistos.push(c.id); }
  }
  igual(vistos.length, 6, "aros");
  const r = (await uno(`select public.abrir_sobre_alv('prueba', 1, '${pedido(999)}') r`)).r;
  cierto(!r.cartas.some(c => c.tipo === "aro"), "salió un aro con los 6 ya tuyos");
});
await prueba("con otra versión de la función, se detiene antes de crear nada", async () => {
  const db2 = new PGlite();
  await db2.exec(`create role anon; create role authenticated; create schema auth; create schema privado;
    create table public.perfiles (id uuid primary key);
    create function public.nivel_por_xp(p_xp int) returns int language sql as $$ select 1 $$;
    create function public.abrir_sobre_alv(p_sobre text, p_precio int, p_pedido uuid) returns jsonb language sql as $$ select '{}'::jsonb $$;`);
  await falla(() => db2.exec(readFileSync(join(MIG, "072_aros_nivel.sql"), "utf8")), "072: nivel_por_xp no es la 001");
  igual((await db2.query(`select to_regclass('privado.aros_tienda') t`)).rows[0].t, null);
});
console.log(`${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
