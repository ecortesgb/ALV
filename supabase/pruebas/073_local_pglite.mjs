// Prueba LOCAL de la 073 (Navidad en familia da XP; el Jeopardy por equipos cuenta por promedio) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/073_local_pglite.mjs <repo>/supabase/migrations
//      Con «--sin-073» corre contra lo vivo antes de la 073: fallan los casos navideños.
// La 073 se guarda con los md5 de los cuerpos vivos en producción; aquí PGlite escribe las funciones con otro formato, así
// que la prueba cambia esos md5 por los de sus propios cuerpos (lo demás del archivo corre tal cual).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const MIG = process.argv[2];
const SIN = process.argv.includes("--sin-073");
const db = new PGlite();
let ok = 0, mal = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ✓", nombre); } catch (e) { mal++; console.log("  ✗", nombre, "→", e.message); } };
const igual = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperaba ${JSON.stringify(b)} y fue ${JSON.stringify(a)}`); };
const cierto = (v, m) => { if (!v) throw new Error(m); };
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const A = id(0xa), B = id(0xb), C = id(0xc), D = id(0xd);
const EV = id(0xe1);
const como = async uid => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); };
const anon = async () => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`); };
const admin = async () => { await db.exec("reset role;"); };
const filas = async (sql, p = []) => (await db.query(sql, p)).rows;
const uno = async (sql, p = []) => (await filas(sql, p))[0];
const FIRMA = "public.terminar_partida_sala(uuid,text,integer,jsonb)";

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
create function privado.xp_de_partida(r int, t int, l int, j int) returns int language sql immutable as $$ select case when r > 0 then 20 + r + 5 * t else 0 end $$;
create function privado.dar_monedas_partida(p_jugador uuid, p_lugar int, p_jugadores int, p_partida uuid, p_juego text) returns int
  language sql security definer set search_path = '' as $$ insert into public.monedas_log values (p_jugador, p_lugar) returning 1 $$;
create function public.nivel_por_xp(x int) returns int language sql immutable as $$ select 1 + x / 100 $$;
create function privado.saldos_de(p_jugador uuid, p_evento uuid default null) returns table (acumulada int) language sql stable security definer set search_path = '' as $$
  select coalesce(sum(x.xp), 0)::int from public.movimientos_xp x where x.jugador = p_jugador $$;
insert into public.perfiles values ('${A}', 'Ana', false), ('${B}', 'Beto', false), ('${C}', 'Cata', false), ('${D}', 'Dani', false);
insert into public.eventos values ('${EV}', '${A}', null);
insert into public.miembros_evento values ('${EV}', '${A}'), ('${EV}', '${B}'), ('${EV}', '${C}'), ('${EV}', '${D}');
`);
// Lo vivo antes de la 073: resultados (040, 061, 068), terminar_partida_sala de la 066 con los topes de 16 (070) y la 071.
await db.exec(readFileSync(join(MIG, "040_resultados_partida.sql"), "utf8"));
await db.exec("grant usage on schema privado to authenticated;"); // en Supabase ya existe
await db.exec(readFileSync(join(MIG, "061_resultados_safeupdate.sql"), "utf8"));
await db.exec(readFileSync(join(MIG, "068_resultados_promedio_equipos.sql"), "utf8"));
await db.exec(readFileSync(join(MIG, "066_mejor_respuesta_xp.sql"), "utf8")
  .replace("not between 2 and 8 then", "not between 2 and 16 then").replace("jsonb_array_length(p_resultados) > 8 then", "jsonb_array_length(p_resultados) > 16 then"));
await db.exec(`revoke execute on function ${FIRMA} from public; grant execute on function ${FIRMA} to authenticated;`);
const md5De = async f => (await uno(`select md5(pg_get_functiondef('${f}'::regprocedure)) m`)).m;
const GUARDAR = "privado.guardar_resultados(uuid,uuid,text,jsonb)";
const t071 = readFileSync(join(MIG, "071_tablero_xp.sql"), "utf8");
await db.exec(t071.replace(t071.match(/md5\(d\) <> '([0-9a-f]{32})'/)[1], await md5De(FIRMA)));
const cuerpo = async () => (await uno(`select pg_get_functiondef('${FIRMA}'::regprocedure) d`)).d;
const md5Term = await md5De(FIRMA), md5Guard = await md5De(GUARDAR);
const acl = async () => (await filas("select proname, proacl::text a, prosecdef s from pg_proc where proname in ('terminar_partida_sala', 'guardar_resultados') order by 1"));
const aclAntes = await acl();
const textoMig = readFileSync(join(MIG, "073_navidad_xp.sql"), "utf8");
const [m1, m2] = [...textoMig.matchAll(/md5\(d\) <> '([0-9a-f]{32})'/g)].map(m => m[1]);
cierto(m1 && m2, "la 073 no trae las dos guardas de md5");
const mig073 = textoMig.replace(m1, md5Term).replace(m2, md5Guard);
if (!SIN) { console.log("Aplicando 073"); await db.exec(mig073); } else console.log("Sin la 073");

let np = 0;
/** Crea una partida, la termina como Ana (anfitriona) y devuelve su id. */
async function terminar(juego, res, cfg = {}, jugadores = res.length) {
  const p = id(0x1000 + ++np);
  await admin();
  await db.query("insert into public.partidas values ($1, $2, $3, null)", [p, EV, juego]);
  await db.query("insert into public.acciones (id, partida, jugador, tipo, datos) values ($1, $2, $3, 'control', $4)",
    [`arranque-${p}`, p, A, { que: "arranque", rondas: res[0]?.rondas ?? 8, cfg }]);
  await como(A);
  await db.query(`select public.terminar_partida_sala($1, $2, $3, $4)`, [p, juego, jugadores, JSON.stringify(res)]);
  await admin();
  return p;
}
const xpDe = async p => Object.fromEntries((await filas("select jugador, xp, motivo from public.movimientos_xp where partida = $1", [p])).map(r => [r.jugador, r]));
const lugares = async p => Object.fromEntries((await filas("select jugador, lugar from public.resultados_partida where partida = $1", [p])).map(r => [r.jugador, r.lugar]));
const fila = (jugador, lugar, puntos = 0, rondas = 8) => ({ jugador, rondas, retos: 0, lugar, puntos });

console.log("Pruebas:");
await prueba("Robo de regalos termina: XP con motivo partida:regalos para los 4, todos en 1.º", async () => {
  const p = await terminar("regalos", [fila(A, 1), fila(B, 1), fila(C, 1), fila(D, 1)].map(f => ({ ...f, rondas: 4 })));
  const xp = await xpDe(p);
  igual(Object.keys(xp).length, 4, "filas de XP"); igual(xp[B].motivo, "partida:regalos");
  igual(Object.values(await lugares(p)), [1, 1, 1, 1]);
});
await prueba("Jeopardy individual termina con XP y lugares por puntos", async () => {
  const p = await terminar("jeopardy", [fila(A, 1, 900, 25), fila(B, 2, 500, 25), fila(C, 3, 100, 25), fila(D, 4, 0, 25)]);
  igual((await xpDe(p))[A]?.motivo, "partida:jeopardy");
  igual((await lugares(p))[A], 1);
});
await prueba("Jeopardy por equipos desiguales: gana el de más puntos de equipo (promedio), no el de más personas", async () => {
  // Equipo a: Ana sola con 500. Equipo b: Beto, Cata y Dani con 300 cada quien (su equipo hizo 300). Con la suma ganaba b (900).
  const cfg = { modalidad: "equipos", jugadores: [{ id: A, equipo: "a" }, { id: B, equipo: "b" }, { id: C, equipo: "b" }, { id: D, equipo: "b" }] };
  const p = await terminar("jeopardy", [fila(A, 1, 500, 25), fila(B, 2, 300, 25), fila(C, 2, 300, 25), fila(D, 2, 300, 25)], cfg);
  const l = await lugares(p);
  igual([l[A], l[B], l[C], l[D]], [1, 2, 2, 2]);
});
await prueba("los ids de antes, 'tablero' y los topes de 16 siguen en terminar_partida_sala", async () => {
  const d = await cuerpo();
  for (const j of ["bienvenida", "impostor", "fisico", "mj-bala", "aldeanos", "trivia", "verdadera", "mejor-respuesta", "tablero", "regalos", "jeopardy"])
    cierto(d.includes(`'${j}'`), `falta ${j}`);
  cierto(d.includes("not between 2 and 16 then"), "faltan los topes de 16");
});
await prueba("guardar_resultados conserva el promedio de los demás y los lugares hasta 16", async () => {
  const d = (await uno(`select pg_get_functiondef('${GUARDAR}'::regprocedure) d`)).d;
  cierto(d.includes("'trivia', 'verdadera', 'mejor-respuesta', 'jeopardy']"), "lista de promedio");
  cierto(d.includes("privado.entero(x -> 'lugar', 1, 16)") && d.includes("least(r.ulugar, 16)"), "topes de 16");
});
await prueba("permisos y SECURITY DEFINER no cambian", async () => { await admin(); igual(await acl(), aclAntes); });
await prueba("anon no puede llamarla", async () => {
  await anon();
  try { await db.query(`select public.terminar_partida_sala($1, 'jeopardy', 4, '[]')`, [id(0x9999)]); throw new Error("no falló"); }
  catch (e) { cierto(/permission denied|permiso/i.test(e.message), "otro error: " + e.message); }
  finally { await admin(); }
});
await prueba("correrla otra vez se detiene sin tocar nada (la guarda de md5)", async () => {
  const antes = await cuerpo();
  try { await db.exec(mig073); throw new Error("no se detuvo"); } catch (e) { cierto(e.message.includes("073"), "otro error: " + e.message); }
  igual(await cuerpo(), antes);
});
await prueba("la reversión deja terminar_partida_sala como la 071 (md5) y guardar_resultados sin el Jeopardy", async () => {
  await admin();
  await db.exec(readFileSync(join(MIG, "..", "pendientes", "073_navidad_xp_REVERTIR.sql"), "utf8").replace("1169bc1dd63b423750314ca5ae5e2589", md5Term));
  igual(await md5De(FIRMA), md5Term);
  const d = (await uno(`select pg_get_functiondef('${GUARDAR}'::regprocedure) d`)).d;
  cierto(!d.includes("'jeopardy'"), "sigue el jeopardy");
  igual(await acl(), aclAntes);
});
console.log(`${ok} bien, ${mal} mal`);
process.exitCode = mal ? 1 : 0;
