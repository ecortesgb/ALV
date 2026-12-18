-- Reversión de la 069 (calificar cartas desde cada celular). Borra los votos guardados.
drop function if exists public.votos_cartas();
drop function if exists public.votar_carta(text, integer);
drop table if exists public.votos_carta;
