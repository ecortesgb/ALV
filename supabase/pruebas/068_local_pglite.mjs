// Prueba LOCAL de la 068 (equipos por promedio en los resultados de la nube) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/068_local_pglite.mjs <repo>/supabase/migrations
//      Con «--sin-068» corre contra lo que había antes (061): fallan los casos de promedio.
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
const cierto = (v, m) => { if (!v) throw new Error(m); };
const falla = async (sql, params, texto) => { try { await db.query(sql, params); } catch (e) { if (!e.message.includes(texto)) throw new Error("otro error: " + e.message); return; } throw new Error("no falló: " + texto); };
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const A = id(0xa), B = id(0xb), C = id(0xc), D = id(0xd), E = id(0xe), G = id(0x99);
const EV = id(0xe1), EV2 = id(0xe2);
const como = async uid => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); };
const anon = async () => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`); };
const admin = async () => { await db.exec("reset role;"); };
const filas = async (sql, p = []) => (await db.query(sql, p)).rows;
const uno = async (sql, p = []) => (await filas(sql, p))[0];

await db.exec(`
create role anon; create role authenticated;
create schema auth; create schema privado;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
create table public.perfiles (id uuid primary key, nombre text not null, invitado boolean not null default false);
create table public.eventos (id uuid primary key, anfitrion uuid, coanfitrion uuid, cerrado boolean not null default false);
create table public.miembros_evento (evento uuid references public.eventos (id), jugador uuid references public.perfiles (id), primary key (evento, jugador));
create table public.partidas (id uuid primary key, evento uuid references public.eventos (id), juego text, terminada timestamptz);
create table public.acciones (id text primary key, partida uuid, jugador uuid, tipo text, datos jsonb, n bigint generated always as identity);
create table public.movimientos_xp (id bigint generated always as identity primary key, jugador uuid, tipo text, xp int, evento uuid, partida uuid,
  xp_de_evento int not null default 0, motivo text, creado timestamptz default now());
create table public.monedas_log (jugador uuid, lugar int);
create table public.preferencias_cuenta (jugador uuid primary key references public.perfiles (id), datos jsonb not null default '{}', actualizado timestamptz);
create table public.figuras_jugador (jugador uuid, capsula smallint, figura jsonb, activa boolean);
create function privado.es_anfitrion(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eventos e where e.id = p and (select auth.uid()) in (e.anfitrion, e.coanfitrion)) $$;
create function privado.es_miembro(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros_evento m where m.evento = p and m.jugador = (select auth.uid())) $$;
create function privado.xp_de_partida(r int, t int, l int, j int) returns int language sql immutable as $$ select case when r > 0 then 20 + r else 0 end $$;
create function privado.dar_monedas_partida(p_jugador uuid, p_lugar int, p_jugadores int, p_partida uuid, p_juego text) returns int
  language sql security definer set search_path = '' as $$ insert into public.monedas_log values (p_jugador, p_lugar) returning 1 $$;
create function public.nivel_por_xp(x int) returns int language sql immutable as $$ select 1 + x / 100 $$;
create function privado.saldos_de(p_jugador uuid, p_evento uuid default null) returns table (acumulada int) language sql stable security definer set search_path = '' as $$
  select coalesce(sum(x.xp), 0)::int from public.movimientos_xp x where x.jugador = p_jugador $$;
insert into public.perfiles values ('${A}', 'Ana', false), ('${B}', 'Beto', false), ('${C}', 'Cata', false), ('${D}', 'Dani', false),
  ('${E}', 'Eva', false), ('${G}', 'Invitado', true);
insert into public.eventos values ('${EV}', '${A}', null), ('${EV2}', '${E}', null);
insert into public.miembros_evento values ('${EV}', '${A}'), ('${EV}', '${B}'), ('${EV}', '${C}'), ('${EV}', '${D}'), ('${EV}', '${G}'), ('${EV2}', '${E}');
`);
console.log("Aplicando 040, 061" + (process.argv.includes("--sin-068") ? "" : " y 068"));
await db.exec(readFileSync(join(MIG, "040_resultados_partida.sql"), "utf8"));
await db.exec("grant usage on schema privado to authenticated;"); // en Supabase ya existe
await db.exec(readFileSync(join(MIG, "061_resultados_safeupdate.sql"), "utf8"));
const acl = async () => (await uno("select proacl::text a from pg_proc where proname = 'guardar_resultados'")).a;
const aclAntes = await acl();
if (!process.argv.includes("--sin-068")) await db.exec(readFileSync(join(MIG, "068_resultados_promedio_equipos.sql"), "utf8"));

let np = 0;
/** Crea una partida con su arranque y la termina como el anfitrión. puntos: { id: n }. */
async function jugar2(juego, puntos, { rondas = 5, plan = 5, cfg = {}, temprano = false, sinPuntos = false, datos = {}, evento = EV  } = {}) {
  const p = id(0x1000 + ++np);
  await admin();
  await db.query("insert into public.partidas values ($1, $2, $3, null)", [p, evento, juego]);
  const anf = (await uno("select anfitrion from public.eventos where id = $1", [evento])).anfitrion;
  await db.query("insert into public.acciones (id, partida, jugador, tipo, datos) values ($1, $2, $3, 'control', $4)",
    [`arranque-${p}`, p, anf, { que: "arranque", rondas: plan, cfg }]);
  if (temprano) await db.query("insert into public.acciones (id, partida, jugador, tipo, datos) values ($1, $2, $3, 'control', $4)", [`t-${p}`, p, anf, { que: "terminar" }]);
  // Lugar como lo calcula el motor (para la XP), por si la prueba quita los puntos.
  const ids = Object.keys(puntos), orden = [...ids].sort((x, y) => puntos[y] - puntos[x]);
  const res = ids.map(j => ({ jugador: j, rondas, retos: 0, lugar: orden.findIndex(o => puntos[o] === puntos[j]) + 1,
    ...(sinPuntos ? {} : { puntos: puntos[j] }), ...(datos[j] ? { datos: datos[j] } : {}) }));
  // Directo a guardar_resultados: el terminar_partida_sala de la 040 no conoce los juegos nuevos.
  await db.query("select privado.guardar_resultados($1, $2, $3, $4)", [p, evento, juego, JSON.stringify(res)]);
  return p;
}
const de = async p => Object.fromEntries((await filas("select * from public.resultados_partida where partida = $1", [p])).map(r => [r.jugador, r]));


const lugares = (r, ids) => ids.map(j => r[j].lugar);
/** Equipo x de 3 (Ana, Beto, Cata) contra equipo y de 1 (Dani). */
const cfg = { modalidad: "equipos", jugadores: [{ id: A, equipo: "x" }, { id: B, equipo: "x" }, { id: C, equipo: "x" }, { id: D, equipo: "y" }] };
console.log("Pruebas:");
for (const juego of ["que-prefieres", "mas-probable", "yo-nunca", "impostor", "trivia", "verdadera", "mejor-respuesta"]) {
  await prueba(`${juego}: 3 contra 1, gana el mejor promedio (4) aunque el otro sume más (6, promedio 2)`, async () => {
    const r = await de(await jugar2(juego, { [A]: 2, [B]: 2, [C]: 2, [D]: 4 }, { cfg }));
    igual(lugares(r, [A, B, C, D]), [2, 2, 2, 1]); igual([A, D].map(j => r[j].puntos_alv), [0, 3]); igual(r[D].mvp, true); igual(r[A].mvp, false);
    igual(r[A].puntos_grupo, 6, "puntos del grupo siguen siendo la suma");
  });
}
await prueba("por turnos (Mímica) se sigue sumando", async () => {
  const r = await de(await jugar2("mimica", { [A]: 2, [B]: 2, [C]: 2, [D]: 4 }, { cfg }));
  igual(lugares(r, [A, B, C, D]), [1, 1, 1, 2]);
});
await prueba("equipos parejos: suma y promedio dan lo mismo", async () => {
  const par = { modalidad: "parejas", jugadores: [{ id: A, equipo: "x" }, { id: B, equipo: "x" }, { id: C, equipo: "y" }, { id: D, equipo: "y" }] };
  igual(lugares(await de(await jugar2("trivia", { [A]: 2, [B]: 5, [C]: 3, [D]: 3 }, { cfg: par })), [A, B, C, D]), [1, 1, 2, 2]);
});
await prueba("individual no cambia", async () => {
  igual(lugares(await de(await jugar2("trivia", { [A]: 5, [B]: 3, [C]: 3, [D]: 1 })), [A, B, C, D]), [1, 2, 2, 4]);
});
await prueba("con un decimal: 5 puntos entre 3 (1.7) pierde con 2; 6 entre 3 empata con 2", async () => {
  // x: 5 puntos entre 3 = 1.67 → 1.7; y: 1 jugador con 2 → gana y. Con x = 6 entre 3 = 2 → empate.
  igual(lugares(await de(await jugar2("trivia", { [A]: 2, [B]: 2, [C]: 1, [D]: 2 }, { cfg })), [A, D]), [2, 1]);
  igual(lugares(await de(await jugar2("trivia", { [A]: 2, [B]: 2, [C]: 2, [D]: 2 }, { cfg })), [A, D]), [1, 1]);
});
await prueba("quien ya salió de la sala sigue contando en el promedio de su equipo, como en la pantalla", async () => {
  // x: 4 + 0 + 0 = promedio 1.3; y: 2. Cata (0 puntos) salió: sin contarla x tendría 2 y empataría.
  await admin(); await db.query("delete from public.miembros_evento where evento = $1 and jugador = $2", [EV, C]);
  const r = await de(await jugar2("trivia", { [A]: 4, [B]: 0, [C]: 0, [D]: 2 }, { cfg }));
  await admin(); await db.query("insert into public.miembros_evento values ($1, $2)", [EV, C]);
  igual(!!r[C], false); igual(lugares(r, [A, D]), [2, 1]);
});
await prueba("aparato viejo sin puntos: usa el lugar que mandó", async () => {
  igual(lugares(await de(await jugar2("que-prefieres", { [A]: 5, [B]: 3 }, { sinPuntos: true })), [A, B]), [1, 2]);
});
await prueba("los permisos de la función no cambian", async () => { await admin(); igual(await acl(), aclAntes); });
console.log(`${ok} bien, ${mal} mal`);
process.exitCode = mal ? 1 : 0;
