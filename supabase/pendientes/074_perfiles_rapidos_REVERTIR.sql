-- Reversión de la 074 (perfiles rápidos). Las cuentas `perfil_…` ya creadas siguen existiendo y entrando con su nombre;
-- solo deja de poder crearse una nueva.
drop function if exists public.crear_perfil_rapido(text);
