import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import {
  amountInCents,
  fetchNexusPagPayment,
  matchesNexusPagOrder,
  normalizeNexusPagStatus,
  verifyNexusPagSignature,
} from "../_shared/nexuspag.ts";

const WebhookSchema = z.object({
  event: z.literal("payment.confirmed"),
  transaction_id: z.string().min(1).max(128),
  external_id: z.string().min(1).max(128),
  status: z.literal("paid"),
  amount: z.number().positive(),
  paid_at: z.string().optional(),
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  try {
    const rawBody = await req.text();
    const webhookSecret = Deno.env.get("NEXUSPAG_WEBHOOK_SECRET");
    if (webhookSecret) {
      const validSignature = await verifyNexusPagSignature(
        rawBody,
        req.headers.get("x-webhook-signature"),
        webhookSecret,
      );
      if (!validSignature) return json({ error: "Assinatura do webhook inválida" }, 401);
    }

    if (req.headers.get("x-webhook-event") !== "payment.confirmed") {
      return json({ error: "Evento do webhook inválido" }, 400);
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "JSON inválido" }, 400);
    }
    const parsed = WebhookSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.flatten().fieldErrors }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);
    const event = parsed.data;

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("external_ref", event.external_id)
      .eq("gateway", "nexuspag")
      .maybeSingle();
    if (orderError) throw orderError;
    if (!order || order.gateway_transaction_id !== event.transaction_id ||
        amountInCents(event.amount) !== order.amount) {
      return json({ error: "Pedido não corresponde ao aviso recebido" }, 404);
    }
    if (order.status === "paid") return json({ success: true, duplicate: true });

    // Confirm directly with NexusPag before trusting any webhook field.
    const payment = await fetchNexusPagPayment(event.transaction_id);
    if (!matchesNexusPagOrder(payment, order) || normalizeNexusPagStatus(payment.status) !== "paid") {
      return json({ error: "Pagamento ainda não confirmado pela NexusPag" }, 409);
    }

    // Reuse the existing paid-order tracking flow only after provider verification.
    const forwarded = await fetch(`${supabaseUrl}/functions/v1/payment-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        transactionId: payment.id,
        externalRef: payment.external_id,
        status: "paid",
        amount: order.amount,
        paidAt: payment.paid_at || event.paid_at || null,
      }),
    });
    if (!forwarded.ok) {
      throw new Error(`Falha ao concluir o pedido após confirmação da NexusPag [${forwarded.status}]`);
    }

    return json({ success: true });
  } catch (error) {
    console.error("NexusPag webhook error:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: error instanceof Error ? error.message : "Erro ao processar webhook" }, 500);
  }
});
