-- 096 — Comprar una carta suelta de personaje o de arte en la Tienda nueva.
-- ESCRITA Y PROBADA EN LOCAL, SIN APLICAR: espera el sí de Elías. Necesita la 083.
--   · Cuesta según su rareza: 80, 250, 900 o 3000 monedas (PRECIO_CARTA en src/content/tienda.ts; lo cuida cartas096.test.ts).
--   · Solo se vende la primera copia; las repetidas salen de los sobres. Las tácticas siguen con reponer_comodin.
--   · Un personaje de los que se venden queda también desbloqueado para usarlo.
-- Solo agrega una función: no cambia ni borra datos. Para deshacerla: drop function public.comprar_carta(text, text, int, uuid);
create function public.comprar_carta(p_tipo text, p_carta text, p_precio int, p_pedido uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_datos jsonb := jsonb_build_object('compra', p_carta, 'tipo', p_tipo, 'precio', p_precio);
  v_previo privado.pedidos_cartas;
  v_carta privado.catalogo_cartas;
  v_precio int;
  v_resultado jsonb;
begin
  if v_uid is null then raise exception 'sin sesión'; end if;
  if p_tipo is null or p_carta is null or p_precio is null or p_pedido is null then raise exception 'pedido inválido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('monedas:' || v_uid::text));
  select * into v_previo from privado.pedidos_cartas where jugador = v_uid and pedido = p_pedido;
  if found then
    if v_previo.datos <> v_datos then raise exception 'pedido inválido'; end if;
    return v_previo.resultado || jsonb_build_object('monedas', privado.monedas_de(v_uid));
  end if;
  if not public.puedo_ver_personajes() then raise exception 'sin acceso a los personajes'; end if;
  select * into v_carta from privado.catalogo_cartas c where c.tipo = p_tipo and c.id = p_carta and c.activo;
  if not found then raise exception 'carta no disponible'; end if;
  v_precio := case v_carta.rareza when 'comun' then 80 when 'rara' then 250 when 'epica' then 900 else 3000 end;
  if v_precio <> p_precio then raise exception 'el precio cambió'; end if;
  if exists (select 1 from privado.cartas_jugador j where j.jugador = v_uid and j.tipo = v_carta.tipo and j.carta = v_carta.id) then
    raise exception 'ya la tienes';
  end if;
  if privado.monedas_de(v_uid) < v_precio then raise exception 'saldo insuficiente'; end if;
  insert into public.movimientos_monedas (jugador, cantidad, motivo) values (v_uid, -v_precio, left('carta:' || v_carta.id, 60));
  insert into privado.cartas_jugador (jugador, tipo, carta) values (v_uid, v_carta.tipo, v_carta.id);
  if v_carta.tipo = 'personaje' then
    insert into privado.personajes_comprados (jugador, personaje, origen)
      select v_uid, t.id, 'compra' from privado.catalogo_tienda_personajes t where t.id = v_carta.id and t.activo
      on conflict do nothing;
  end if;
  v_resultado := jsonb_build_object('tipo', v_carta.tipo, 'id', v_carta.id, 'rareza', v_carta.rareza, 'cantidad', 1);
  insert into privado.pedidos_cartas (jugador, pedido, datos, resultado) values (v_uid, p_pedido, v_datos, v_resultado);
  return v_resultado || jsonb_build_object('monedas', privado.monedas_de(v_uid));
end $$;
revoke all on function public.comprar_carta(text, text, int, uuid) from public, anon;
grant execute on function public.comprar_carta(text, text, int, uuid) to authenticated;
