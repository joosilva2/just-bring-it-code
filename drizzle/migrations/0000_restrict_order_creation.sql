DROP POLICY IF EXISTS "Service can insert orders" ON public.orders;

REVOKE INSERT ON public.orders FROM anon;