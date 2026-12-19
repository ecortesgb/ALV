// Prueba LOCAL de la 071 (ALV Tablero da XP, monedas y resultados) en PGlite. No toca la base remota.
// Uso: en una carpeta temporal FUERA del proyecto: npm i @electric-sql/pglite@0.2.17
//      y desde esa carpeta: node <repo>/supabase/pruebas/071_local_pglite.mjs <repo>/supabase/migrations
//      Con «--sin-071» corre contra lo vivo antes de la 071 (066 + topes de la 070): fallan los casos del tablero.
// La 071 se guarda con el md5 del cuerpo vivo en producción; aquí PGlite escribe la función con otro formato, así que
// la prueba cambia ese md5 por el de su propio cuerpo (lo demás del archivo corre tal cual).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const req = createRequire(join(process.cwd(), "x.js"));
const { PGlite } = await import(pathToFileURL(req.resolve("@electric-sql/pglite")).href);
const MIG = process.argv[2];
const SIN = process.argv.includes("--sin-071");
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
// Lo vivo antes de la 071: resultados (040, 061, 068) y terminar_partida_sala de la 066 con los topes de 16 de la 070.
await db.exec(readFileSync(join(MIG, "040_resultados_partida.sql"), "utf8"));
await db.exec("grant usage on schema privado to authenticated;"); // en Supabase ya existe
await db.exec(readFileSync(join(MIG, "061_resultados_safeupdate.sql"), "utf8"));
await db.exec(readFileSync(join(MIG, "068_resultados_promedio_equipos.sql"), "utf8"));
await db.exec(readFileSync(join(MIG, "066_mejor_respuesta_xp.sql"), "utf8")
  .replace("not between 2 and 8 then", "not between 2 and 16 then").replace("jsonb_array_length(p_resultados) > 8 then", "jsonb_array_length(p_resultados) > 16 then"));
// Permisos como en producción: solo usuarios con sesión.
await db.exec(`revoke execute on function ${FIRMA} from public; grant execute on function ${FIRMA} to authenticated;`);
const cuerpo = async () => (await uno(`select pg_get_functiondef('${FIRMA}'::regprocedure) d`)).d;
const md5Vivo = (await uno(`select md5(pg_get_functiondef('${FIRMA}'::regprocedure)) m`)).m;
const acl = async () => (await uno("select proacl::text a, prosecdef s from pg_proc where proname = 'terminar_partida_sala'"));
const aclAntes = await acl();
const textoMig = readFileSync(join(MIG, "071_tablero_xp.sql"), "utf8");
const md5Prod = (textoMig.match(/md5\(d\) <> '([0-9a-f]{32})'/) || [])[1];
cierto(md5Prod, "la 071 no trae la guarda de md5");
const mig071 = textoMig.replace(md5Prod, md5Vivo);
if (!SIN) { console.log("Aplicando 071"); await db.exec(mig071); } else console.log("Sin la 071");

let np = 0;
/** Crea una partida, la termina como Ana (anfitriona) y devuelve su id. res: [{ jugador, rondas, retos, lugar, puntos }]. */
async function terminar(juego, res, jugadores = res.length) {
  const p = id(0x1000 + ++np);
  await admin();
  await db.query("insert into public.partidas values ($1, $2, $3, null)", [p, EV, juego]);
  await db.query("insert into public.acciones (id, partida, jugador, tipo, datos) values ($1, $2, $3, 'control', $4)",
    [`arranque-${p}`, p, A, { que: "arranque", rondas: res[0]?.rondas ?? 8, cfg: {} }]);
  await como(A);
  await db.query(`select public.terminar_partida_sala($1, $2, $3, $4)`, [p, juego, jugadores, JSON.stringify(res)]);
  await admin();
  return p;
}
const xpDe = async p => Object.fromEntries((await filas("select jugador, xp, motivo from public.movimientos_xp where partida = $1", [p])).map(r => [r.jugador, r]));
const resultadosDe = async p => (await filas("select jugador, lugar from public.resultados_partida where partida = $1 order by lugar", [p]));
const fila = (jugador, lugar, retos, rondas = 8, puntos = 0) => ({ jugador, rondas, retos, lugar, puntos });

console.log("Pruebas:");
await prueba("tablero termina: XP con motivo partida:tablero, monedas y resultados de los 4", async () => {
  const p = await terminar("tablero", [fila(A, 1, 2, 8, 3), fila(B, 2, 1, 8, 2), fila(C, 3, 0, 8, 1), fila(D, 4, 0, 8, 0)]);
  const xp = await xpDe(p);
  igual(Object.keys(xp).length, 4, "filas de XP"); igual(xp[A].motivo, "partida:tablero");
  igual((await resultadosDe(p)).map(r => r.jugador), [A, B, C, D]);
});
await prueba("tablero: 5 sociales en 8 rondas con 4 jugadores sí cuentan (antes se tiraba la fila)", async () => {
  const p = await terminar("tablero", [fila(A, 1, 5), fila(B, 2, 0), fila(C, 3, 0), fila(D, 4, 0)]);
  igual((await xpDe(p))[A]?.xp, 20 + 8 + 25);
});
await prueba("tablero: más sociales que rondas se descarta (solo esa fila)", async () => {
  const p = await terminar("tablero", [fila(A, 1, 9), fila(B, 2, 0), fila(C, 3, 0), fila(D, 4, 0)]);
  const xp = await xpDe(p);
  igual(!!xp[A], false); igual(Object.keys(xp).length, 3);
});
await prueba("los demás juegos conservan su tope de retos (trivia: 3 en 8 rondas con 4 se descarta)", async () => {
  const p = await terminar("trivia", [fila(A, 1, 3), fila(B, 2, 2), fila(C, 3, 0), fila(D, 4, 0)]);
  const xp = await xpDe(p);
  igual(!!xp[A], false); igual(xp[B]?.motivo, "partida:trivia");
});
await prueba("los ids de antes y los topes de 16 siguen en la función", async () => {
  const d = await cuerpo();
  for (const j of ["bienvenida", "verdad-reto", "conoces", "mimica", "prohibida", "impostor", "reto-lugar", "lista", "reloj", "yo-nunca",
    "mas-probable", "que-prefieres", "ruleta", "dados-hot", "fisico", "mj-bala", "mj-desenfunda", "mj-martillazo", "mj-alto-total",
    "mj-paracaidas", "mj-plataforma", "aldeanos", "trivia", "verdadera", "mejor-respuesta"]) cierto(d.includes(`'${j}'`), `falta ${j}`);
  cierto(d.includes("not between 2 and 16 then") && d.includes("jsonb_array_length(p_resultados) > 16 then"), "faltan los topes de 16");
});
await prueba("permisos y SECURITY DEFINER no cambian", async () => { await admin(); igual(await acl(), aclAntes); });
await prueba("anon no puede llamarla", async () => {
  await anon();
  try { await db.query(`select public.terminar_partida_sala($1, 'tablero', 4, '[]')`, [id(0x9999)]); throw new Error("no falló"); }
  catch (e) { cierto(/permission denied|permiso/i.test(e.message), "otro error: " + e.message); }
  finally { await admin(); }
});
await prueba("correrla otra vez se detiene sin tocar nada (la guarda de md5)", async () => {
  const antes = await cuerpo();
  try { await db.exec(mig071); throw new Error("no se detuvo"); } catch (e) { cierto(e.message.includes("071"), "otro error: " + e.message); }
  igual(await cuerpo(), antes);
});
await prueba("la reversión deja la función como estaba antes de la 071", async () => {
  await admin();
  await db.exec(readFileSync(join(MIG, "..", "pendientes", "071_tablero_xp_REVERTIR.sql"), "utf8"));
  igual((await uno(`select md5(pg_get_functiondef('${FIRMA}'::regprocedure)) m`)).m, md5Vivo);
  igual(await acl(), aclAntes);
});
console.log(`${ok} bien, ${mal} mal`);
process.exitCode = mal ? 1 : 0;
