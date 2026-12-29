ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS items jsonb;

COMMENT ON COLUMN public.orders.items IS 'Itens do carrinho: lista de variantes e quantidades do pedido.';