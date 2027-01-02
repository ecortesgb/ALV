// La 096 lleva a mano los precios de la carta suelta: esta prueba revisa que sean iguales a content/.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { PRECIO_CARTA } from "./tienda";

const sql = readFileSync(new URL("../../supabase/migrations/096_comprar_carta.sql", import.meta.url), "utf8");
it("la 096 cobra lo mismo que enseña la tienda", () => {
  const { comun, rara, epica, legendaria } = PRECIO_CARTA;
  expect(sql).toContain(`when 'comun' then ${comun} when 'rara' then ${rara} when 'epica' then ${epica} else ${legendaria} end`);
});
