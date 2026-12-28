import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.25.76";
import { requestMangofy, matchesMangofyOrder, normalizeMangofyStatus } from "../_shared/mangofy.ts";

const schema = z.object({ payment_code: z.string().min(1).max(128), external_code: z.string().min(1).max(100), payment_amount: z.number().int().positive() });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Aviso de pagamento inválido" }, 400);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error } = await admin.from("orders").select("*").eq("external_ref", parsed.data.external_code).eq("gateway", "mangofy").maybeSingle();
    if (error) throw error;
    if (!order || !matchesMangofyOrder({ ...parsed.data, payment_status: "pending" }, order)) return json({ error: "Pedido não corresponde ao aviso" }, 404);
    // The documented postback has no signature. Never trust it: authenticate a provider lookup before any write.
    const payment = await requestMangofy(Deno.env.get("MANGOFY_API_KEY") || "", Deno.env.get("MANGOFY_STORE_CODE") || "", `/api/v1/payment/${encodeURIComponent(order.gateway_transaction_id)}`);
    if (!matchesMangofyOrder(payment, order)) return json({ error: "Pagamento não corresponde ao pedido" }, 409);
    const status = normalizeMangofyStatus(payment.payment_status);
    if (status === "pending" || status === order.status) return json({ success: true });
    const { error: updateError } = await admin.from("orders").update({ status, ...(status === "paid" ? { paid_at: payment.approved_at || new Date().toISOString() } : {}) }).eq("id", order.id).eq("status", order.status);
    if (updateError) throw updateError;
    // The status endpoint also retries the existing paid tracking flow.
    if (status === "paid") {
      await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/check-pix-status`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
        body: JSON.stringify({ externalRef: order.external_ref }),
      });
    }
    return json({ success: true });
  } catch (error) {
    console.error("Mangofy webhook:", error instanceof Error ? error.message : "Falha interna");
    return json({ error: "Não foi possível verificar o pagamento" }, 500);
  }
});