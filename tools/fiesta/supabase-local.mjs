// Copia de Supabase en la laptop para el Modo Fiesta con cuentas, XP y tienda (Elías, 27 nov).
// Se corre UNA vez con internet, con Docker abierto. Copia la base de producción (cuentas, perfiles, figuras, XP,
// monedas, colección, tienda) a un Supabase local en Docker. Lo que pase en la fiesta se queda en la laptop.
//
//   npm run fiesta:supabase        (pide la contraseña de la base; no se ve ni se guarda)
//   Opcional: $env:ALV_DB_URL con la cadena completa del Session pooler; $env:ALV_POOLER para otro host de pooler.
//
// La conexión se lee de la variable ALV_DB_URL y no se guarda en ningún archivo. La copia (con datos personales de
// las cuentas) queda en fiesta-supabase/ (fuera del repo, en .gitignore). Para borrarla: npm run fiesta:supabase -- --borrar
//
// Sin argumentos: arranca la copia (si ya existe) o la crea. --rehacer: borra la copia local y la vuelve a llenar.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TRABAJO = join(RAIZ, "fiesta-supabase");
const SB = join(TRABAJO, "supabase");
const COPIA = join(TRABAJO, "copia");
const PROYECTO = "alv-fiesta";
const CONTENEDOR = `supabase_db_${PROYECTO}`;
const args = process.argv.slice(2);
const win = process.platform === "win32";

// Proyecto de producción (ALV Games, us-east-1) y su Session pooler. Otro: pasa la cadena completa en ALV_DB_URL.
const PROYECTO_NUBE = "ngwxxptydgbhkyznjngt";
const POOLER = process.env.ALV_POOLER || "aws-1-us-east-1.pooler.supabase.com";
function pedirOculto(pregunta) {
  return new Promise(ok => {
    process.stdout.write(pregunta);
    const entrada = process.stdin; let texto = "";
    if (!entrada.isTTY) { entrada.once("data", d => ok(String(d).trim())); return; }
    entrada.setRawMode(true); entrada.resume(); entrada.setEncoding("utf8");
    const alTeclear = c => {
      if (c === "\r" || c === "\n" || c === "\u0004") { entrada.setRawMode(false); entrada.pause(); entrada.off("data", alTeclear); process.stdout.write("\n"); ok(texto); }
      else if (c === "\u0003") { process.stdout.write("\n"); process.exit(1); }
      else if (c === "\u0008" || c === "\u007f") texto = texto.slice(0, -1);
      else texto += c;
    };
    entrada.on("data", alTeclear);
  });
}

// La consola solo para npx (en Windows es npx.cmd). docker va directo: por la consola, textos con espacios y comillas
// («SET session_replication_role = replica», «NOTIFY pgrst, 'reload schema'») llegaban partidos a psql.
const conConsola = cmd => win && cmd === "npx";
const correr = (cmd, a, opc = {}) => execFileSync(cmd, a, { stdio: "inherit", shell: conConsola(cmd), cwd: RAIZ, ...opc });
const leer = (cmd, a) => execFileSync(cmd, a, { encoding: "utf8", shell: conConsola(cmd), cwd: RAIZ, stdio: ["ignore", "pipe", "inherit"] });
const supabase = (...a) => correr("npx", ["--yes", "supabase@latest", ...a, "--workdir", TRABAJO]);

if (args.includes("--borrar")) {
  try { supabase("stop", "--no-backup"); } catch { /* ya estaba detenido */ }
  rmSync(TRABAJO, { recursive: true, force: true });
  console.log("Copia local borrada.");
  process.exit(0);
}

try { leer("docker", ["info", "--format", "{{.ServerVersion}}"]); } catch {
  console.error("Docker no responde. Abre Docker Desktop y vuelve a correr esto.");
  process.exit(1);
}

// 1. Carpeta de trabajo: la configuración y las funciones del repo, SIN migraciones (la base llega completa de producción).
const nueva = !existsSync(join(COPIA, "datos.sql")) || args.includes("--rehacer");
if (!existsSync(SB)) {
  mkdirSync(SB, { recursive: true });
  const conf = readFileSync(join(RAIZ, "supabase", "config.toml"), "utf8").replace(/^project_id\s*=.*$/m, `project_id = "${PROYECTO}"`);
  writeFileSync(join(SB, "config.toml"), conf);
  // partida-prueba no: es solo de pruebas e importa ../../../src, que desde esta carpeta no existe (supabase start falla).
  if (existsSync(join(RAIZ, "supabase", "functions"))) cpSync(join(RAIZ, "supabase", "functions"), join(SB, "functions"), { recursive: true,
    filter: o => !/[\\/]partida-prueba([\\/]|$)/.test(o) });
}
// La copia se carga si se acaba de bajar o si nunca se cargó (una corrida anterior pudo bajarla y fallar al arrancar).
const CARGADA = join(TRABAJO, "copia-cargada.txt");
const cargar = nueva || !existsSync(CARGADA);

// 2. Copia de producción (solo con internet).
if (nueva) {
  let url = process.env.ALV_DB_URL ?? "";
  if (url.includes("TU_CONTRASEÑA") || url.includes("[YOUR-PASSWORD]")) url = "";
  if (!/^postgres(ql)?:\/\//.test(url)) {
    // Sin cadena: se pide solo la contraseña de la base (no se ve al escribir y no se guarda) y se arma la del Session pooler.
    const clave = await pedirOculto("Contraseña de la base de datos de Supabase (no se ve al escribir): ");
    if (!clave) { console.error("Sin contraseña no se puede copiar la base."); process.exit(1); }
    url = `postgresql://postgres.${PROYECTO_NUBE}:${encodeURIComponent(clave)}@${POOLER}:5432/postgres`;
  }
  mkdirSync(COPIA, { recursive: true });
  console.log("1/4 Copiando roles, estructura y datos de producción…");
  supabase("db", "dump", "--db-url", url, "-f", join(COPIA, "roles.sql"), "--role-only");
  supabase("db", "dump", "--db-url", url, "-f", join(COPIA, "esquema.sql"));
  supabase("db", "dump", "--db-url", url, "-f", join(COPIA, "datos.sql"), "--use-copy", "--data-only");
}

// La copia de datos tiene que estar completa: cada «COPY … FROM stdin;» cerrado con «\.». Una bajada cortada
// (28 nov: terminó a media tabla «aperturas», sin figuras, XP ni monedas) no se carga.
{
  const lineas = readFileSync(join(COPIA, "datos.sql"), "utf8").split(/\r?\n/);
  let abierta = null;
  for (const l of lineas) { if (abierta === null) { if (/^COPY .* FROM stdin;$/.test(l)) abierta = l; } else if (l === "\\.") abierta = null; }
  if (abierta !== null || !lineas.some(l => /^COPY "public"\."figuras_jugador"/.test(l))) {
    console.error("La copia de datos está incompleta (la bajada se cortó). Vuelve a bajarla:  npm run fiesta:supabase -- --rehacer");
    process.exit(1);
  }
}

// 3. Arranca el Supabase local (la primera vez baja las imágenes de Docker: varios GB).
console.log("2/4 Arrancando Supabase en Docker…");
if (cargar) { try { supabase("stop", "--no-backup"); } catch { /* no estaba */ } }
supabase("start");

// 4. Carga la copia en la base local.
if (cargar) {
  console.log("3/4 Cargando la copia en la base local…");
  for (const f of ["roles.sql", "esquema.sql", "datos.sql"]) correr("docker", ["cp", join(COPIA, f), `${CONTENEDOR}:/tmp/${f}`]);
  const psql = (...a) => correr("docker", ["exec", CONTENEDOR, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=0", ...a]);
  psql("-f", "/tmp/roles.sql");
  // Sin parar en errores: la copia local puede no tener alguna tabla interna de auth o storage que producción sí tiene
  // (otra versión); esa tabla se salta y lo demás se carga. Los errores se ven en pantalla.
  psql("-f", "/tmp/esquema.sql");
  // El respaldo no trae lo que vive en el esquema auth: sin este disparador (001_base.sql) las cuentas nuevas se quedan
  // sin perfil y el registro falla con «sin perfil» al guardar la fecha de nacimiento.
  psql("-c", "drop trigger if exists al_crear_usuario on auth.users",
    "-c", "create trigger al_crear_usuario after insert on auth.users for each row execute function public.crear_perfil()");
  psql("-c", "SET session_replication_role = replica", "-f", "/tmp/datos.sql");
  // En la fiesta todos los personajes están desbloqueados para todas las cuentas, también las nuevas (Elías, 28 nov).
  for (const f of ["todos-personajes.sql", "arreglos.sql"]) {
    correr("docker", ["cp", join(RAIZ, "tools", "fiesta", f), `${CONTENEDOR}:/tmp/${f}`]);
    psql("-f", `/tmp/${f}`);
  }
  // Que el API vea las tablas y funciones nuevas.
  psql("-c", "NOTIFY pgrst, 'reload schema'");
  writeFileSync(CARGADA, new Date().toISOString());
}

// 5. Llave publicable del Supabase local para armar la app.
console.log("4/4 Leyendo la llave local…");
const estado = leer("npx", ["--yes", "supabase@latest", "status", "-o", "env", "--workdir", TRABAJO]);
const llave = /PUBLISHABLE_KEY="?(sb_publishable_[^"\s]+)/.exec(estado)?.[1];
if (!llave) { console.error("No encontré la llave publicable del Supabase local (actualiza el CLI de Supabase)."); process.exit(1); }
writeFileSync(join(TRABAJO, "llave-publicable.txt"), llave);
const n = leer("docker", ["exec", CONTENEDOR, "psql", "-U", "postgres", "-d", "postgres", "-tAc", "select count(*) from auth.users"]).trim();
console.log(`\nListo. Cuentas copiadas: ${n}. Supabase local en el puerto 54321.`);
console.log("Ahora arma la app con la copia:  npm run fiesta:armar\n");
