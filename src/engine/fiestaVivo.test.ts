import { describe,it,expect } from "vitest";
import { COPA_NAVIDENA,RETOS_FIESTA } from "../content/fiestaVivo";
import { crearFiesta as crear,iniciarFiesta,avanzarReloj,pausarFiesta,terminarRonda,registrarRonda,rankingFiesta,segundosFiesta,sortearFiesta } from "./fiestaVivo";
const crearFiesta=(nombres:string[],retos:string[])=>crear(nombres,retos,RETOS_FIESTA);
describe("Fiesta en Vivo",()=>{
 it("20 retos únicos, familiares y ocho en la copa",()=>{expect(RETOS_FIESTA).toHaveLength(20);expect(new Set(RETOS_FIESTA.map(r=>r.id)).size).toBe(20);expect(COPA_NAVIDENA).toHaveLength(8);expect(RETOS_FIESTA.every(r=>!r.trago&&r.seguridad&&r.pasos.length===2)).toBe(true);});
 it("valida jugadores y retos",()=>{expect(()=>crearFiesta(["Ana","ana"],["pong"])).toThrow();expect(()=>crearFiesta(["Ana"],["pong"])).toThrow();expect(()=>crearFiesta(Array.from({length:15},(_,i)=>String(i)),["pong"])).toThrow();expect(()=>crearFiesta(["Ana","Luis"],["fake"])).toThrow();});
 it("cuenta regresiva, pausa y tiempo exacto aun si la pestaña estuvo oculta",()=>{let f=iniciarFiesta(crearFiesta(["Ana","Luis"],["pong"]),1000);expect(f.fase).toBe("cuenta");expect(segundosFiesta(f,1000)).toBe(3);f=avanzarReloj(f,4000);expect(f.fase).toBe("jugar");f=pausarFiesta(f,14000);expect(segundosFiesta(f,99999)).toBe(50);f=pausarFiesta(f,99000);expect(avanzarReloj(f,149000).fase).toBe("resultado");});
 it("califica por orden una sola vez, permite empate y completa copa",()=>{let f=crearFiesta(["Ana","Luis","Paz"],["pong","gato"]);f=terminarRonda(avanzarReloj(iniciarFiesta(f,0),3000));expect(registrarRonda(f,["1","1"])).toBe(f);f=registrarRonda(f,["2","1","3"]);expect(f.puntos).toEqual({"1":2,"2":3,"3":1});expect(registrarRonda(f,["1"])).toBe(f);f=terminarRonda(avanzarReloj(iniciarFiesta(f,0),3000));f=registrarRonda(f,[]);expect(f.fase).toBe("final");expect(rankingFiesta(f)[0]?.nombre).toBe("Luis");});
 it("sortea sin repetir ni cambiar la lista",()=>{const f=crearFiesta(["Ana","Luis","Paz"],["pong"]);const r=sortearFiesta(f.jugadores,()=>0);expect(r.map(j=>j.id)).toEqual(["2","3","1"]);expect(f.jugadores.map(j=>j.id)).toEqual(["1","2","3"]);});
});
