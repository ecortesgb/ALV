-- Prueba REMOTA de la 072, para correr en producción ANTES de aplicarla, dentro de una transacción que se deshace.
-- Uso (con el «aplícala» de Elías): pegar aquí, entre «begin;» y la primera revisión, el texto completo de
-- supabase/migrations/072_aros_nivel.sql, y correr todo junto. Al final, «rollback» deja la base como estaba.
begin;
-- <<< aquí va el texto de 072_aros_nivel.sql >>>

-- Revisiones (deben dar lo indicado):
select public.nivel_por_xp(10000000) = 100 as tope_100,                 -- true
       public.nivel_por_xp(106919) = 99 as nivel_99,                    -- true
       (select count(*) from privado.aros_tienda) = 6 as seis_sagas,     -- true
       position('072: un aro de saga' in pg_get_functiondef('public.abrir_sobre_alv(text,integer,uuid)'::regprocedure)) > 0 as sobre_con_aros, -- true
       has_function_privilege('anon', 'public.niveles_sala(uuid)', 'execute') as anon_niveles,   -- false
       has_function_privilege('authenticated', 'public.niveles_sala(uuid)', 'execute') as auth_niveles, -- true
       (select prosecdef from pg_proc where oid = 'public.comprar_aro(text,integer,uuid)'::regprocedure) as definer; -- true
rollback;
