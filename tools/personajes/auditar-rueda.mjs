import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
// Un decoder instalado puede pasarse como tercer argumento; no se descarga material.
const decoder = process.argv[3] ? (await import(pathToFileURL(path.resolve(process.argv[3])).href)).default : null;
if (decoder) await decoder.ready;
// Lee únicamente: el catálogo, los GLB y sus métricas permanecen fuera del repositorio.
const carpeta = process.argv[2];
if (!carpeta) { console.error('Uso: node tools/personajes/auditar-rueda.mjs <carpeta del catálogo>'); process.exit(1); }
const root = fileURLToPath(new URL('../../', import.meta.url));
const bundle = await build({ stdin: { contents: `export {leerFicha} from './src/personajes/ficha'; export {resolver, movimientosDeFicha, poderesDeFicha} from './src/personajes/plano'; export {conMovimientos} from './src/personajes/movimientos'; export {PERSONAJES_OCULTOS} from './src/personajes/cabezas'; export {armarRueda} from './src/pantallas/gestos/categorias'; export {SETS} from './src/personajes/sets';`, resolveDir: root }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const cat = new Map();
for (const dir of fs.readdirSync(carpeta, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const ficha = path.join(carpeta, dir.name, dir.name + '.json');
  if (!fs.existsSync(ficha)) continue;
  const leida = api.leerFicha(JSON.parse(fs.readFileSync(ficha, 'utf8'))); if(!leida.ok) continue; const f=leida.ficha;
  cat.set(f.id, { ficha: f, base: pathToFileURL(path.join(carpeta, dir.name) + path.sep).href });
}
const cache = new Map();
function glb(url) {
  if (cache.has(url)) return cache.get(url);
  let g = null;
  try {
    const b = fs.readFileSync(fileURLToPath(url)); let j, bin;
    for (let p = 12; p + 8 <= b.length;) { const n = b.readUInt32LE(p), t = b.readUInt32LE(p + 4); const datos = b.subarray(p + 8, p + 8 + n); if (t === 0x4e4f534a) j = JSON.parse(datos.toString('utf8')); if (t === 0x004e4942) bin = datos; p += 8 + n; }
    if (j && bin) { const vistas = j.bufferViews.map(v => {const ext=v.extensions?.EXT_meshopt_compression;if(!ext)return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);const out=new Uint8Array(ext.count*ext.byteStride);decoder.decodeGltfBuffer(out,ext.count,ext.byteStride,bin.subarray(ext.byteOffset,ext.byteOffset+ext.byteLength),ext.mode,ext.filter);return out;}); g = { j, bin, vistas, nodos: new Set((j.nodes ?? []).map(n => n.name)) }; }
  } catch { /* Recurso ausente o GLB inválido: se reporta sin exponer rutas. */ }
  cache.set(url, g); return g;
}
function datos(g, i) {
  const a = g.j.accessors[i], v = g.j.bufferViews[a.bufferView];
  const anchos = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, bytes = {5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
  const n = anchos[a.type], size = bytes[a.componentType], raw=g.vistas[a.bufferView], view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), salida = [];
  const leer = {5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let k=0;k<a.count;k++) for(let c=0;c<n;c++) salida.push(view[leer]((a.byteOffset??0)+k*(v.byteStride??n*size)+c*size,true));
  return { valores: salida, n };
}
function medir(url, nombre, destino) {
  const g = glb(url); if (!g) return { problema: 'sin recurso' };
  const a = (g.j.animations ?? []).find(a => a.name === nombre); if (!a) return { problema: 'sin clip' };
  let duracion = 0, amplitud = 0, utiles = 0; const firma = [];
  for (const c of a.channels) {
    const nodo = g.j.nodes[c.target.node]?.name;
    if (!destino?.nodos.has(nodo)) continue;
    const s = a.samplers[c.sampler], tiempos = datos(g,s.input).valores, d = datos(g,s.output);
    duracion = Math.max(duracion, ...tiempos); utiles++;
    for(let componente=0;componente<d.n;componente++) { let min=Infinity,max=-Infinity; for(let i=componente;i<d.valores.length;i+=d.n){min=Math.min(min,d.valores[i]);max=Math.max(max,d.valores[i]);} amplitud=Math.max(amplitud,max-min); }
    firma.push([nodo,c.target.path,tiempos,d.valores]);
  }
  firma.sort((a,b)=>String(a[0]+a[1]).localeCompare(String(b[0]+b[1])));
  return { duracion, amplitud, firma: createHash('sha256').update(JSON.stringify(firma)).digest('hex'), problema: !utiles ? 'sin huesos compatibles' : duracion<0.4 ? 'menos de 0.4 s' : amplitud<0.001 ? 'casi estático' : null };
}
const total = { personajes: 0, opciones: 0, sinRecurso: 0, duplicadas: 0, cortas: 0, estaticas: 0, sinHuesos: 0 };
for (const { ficha: f, base } of cat.values()) {
  if (api.PERSONAJES_OCULTOS.has(f.id)) continue;
  const figura = { version:3, familia:f.familia, origen:{tipo:'catalogo',personaje:f.id,version:'base',revision:1}, piezas:{}, momentos:{paquete:null,espera:'',victoria:'',derrota:'',punto:''}, extensiones:{} };
  let pl = api.resolver(f.id,figura,cat); if (!pl) continue;
  pl = api.conMovimientos(pl,figura,cat,null);
  const poderes = api.poderesDeFicha(f,base,cat), movs=api.movimientosDeFicha(f,cat);
  const sets=[];
  for(const m of movs){const sid=m.id.slice(0,m.id.indexOf('-')),def=api.SETS[sid];if(!def?.movs[m.id.slice(sid.length+1)]?.rueda)continue;let s=sets.find(s=>s.set===sid);if(!s)sets.push(s={set:sid,nombre:def.nombre,movs:[]});s.movs.push({...m,recurso:m.glb+'#'+m.clip});}
  const gestos = Object.fromEntries(['saludar','victoria','derrota','especial'].map(k=>{const l=k==='saludar'?'saludo':k,e=pl.clipsExt?.[l];return [k,e?e.glb+'#'+e.clip:pl.clips[l]?pl.glb+'#'+pl.clips[l]:null];}));
  const r=api.armarRueda(poderes.map(p=>({...p,tipo:p.efectos[0]?.tipo,recurso:p.glb+'#'+p.clip})),sets,gestos);
  const opciones=Object.entries(r.opciones).flatMap(([categoria,os])=>os.map(o=>({...o,categoria})));
  if(r.principal.includes('especial')&&!opciones.some(o=>o.cual==='especial'))opciones.push({cual:'especial',txt:'Especial',categoria:'especial'});
  const visto=new Map(), lineas=[]; total.personajes++;
  const destino=glb(pl.glb);
  for(const o of opciones){total.opciones++;const k=o.cual.startsWith('mov:')?movs.find(m=>m.id===o.cual.slice(4)):o.cual.startsWith('poder:')?poderes.find(m=>m.id===o.cual.slice(6)):null;
    const recurso=k?k.glb+'#'+k.clip:gestos[o.cual]; const p=recurso?.lastIndexOf('#'); const m=recurso?medir(recurso.slice(0,p),recurso.slice(p+1),destino):{problema:'sin recurso'}; const problemas=[];
    if(m.problema){problemas.push(m.problema);if(m.problema==='sin recurso'||m.problema==='sin clip')total.sinRecurso++;if(m.problema==='menos de 0.4 s')total.cortas++;if(m.problema==='casi estático')total.estaticas++;if(m.problema==='sin huesos compatibles')total.sinHuesos++;}
    if(m.firma){if(visto.has(m.firma)){problemas.push('mismo clip que '+visto.get(m.firma));total.duplicadas++;}else visto.set(m.firma,o.txt);}
    lineas.push(`  ${o.categoria}/${o.txt}: ${recurso?recurso.slice(p+1):'—'}${m.duracion!==undefined?' ('+m.duracion.toFixed(3)+' s)':''}${problemas.length?' — '+problemas.join('; '):' — bien'}`);
  }
  console.log(f.id+' ['+f.familia+']\n'+lineas.join('\n'));
}
console.log('RESUMEN '+JSON.stringify(total));
