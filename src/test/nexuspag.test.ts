import { describe, expect, it, vi } from "vitest";
import {
  amountInCents,
  buildNexusPagPix,
  createNexusPagPayment,
  matchesNexusPagOrder,
  NEXUSPAG_GATEWAY_URL,
  normalizeNexusPagStatus,
  toNexusPagCheckoutResponse,
  verifyNexusPagSignature,
} from "../../supabase/functions/_shared/nexuspag";

const input = {
  externalRef: "ORDER-integration-test",
  amount: 6420,
  productId: "armario-homeflex",
  productTitle: "Armário HomeFlex",
  webhookUrl: "https://example.com/functions/v1/nexuspag-webhook",
  customer: { name: "Maria Teste", document: { number: "52998224725" } },
};

const payment = {
  id: "9c29870c-9f69-4bb6-90d3-2dce9453bb45",
  txid: "1919700995",
  external_id: input.externalRef,
  amount: 64.2,
  status: "pending",
  pix_copia_cola: "00020126580014BR.GOV.BCB.PIX0136example",
  qr_code_base64: "data:image/png;base64,example",
};

const credentials = { gatewayToken: "test-gateway-value", connectionKey: "test-connection-value" };

describe("NexusPag PIX integration", () => {
  it("converts R$ 64,20 from cents to the documented amount in reais", () => {
    const payload = buildNexusPagPix(input);
    expect(payload.amount).toBe(64.2);
    expect(payload.external_id).toBe(input.externalRef);
    expect(payload.webhook_url).toBe(input.webhookUrl);
    expect(payload.reuse_pending).toBe(false);
  });

  it("rejects invalid amounts before contacting NexusPag", () => {
    expect(() => buildNexusPagPix({ ...input, amount: 64.2 })).toThrow();
    expect(() => buildNexusPagPix({ ...input, amount: -6420 })).toThrow();
  });

  it("marks only the documented paid status as paid", () => {
    expect(normalizeNexusPagStatus("paid")).toBe("paid");
    for (const status of ["pending", "approved", "completed", "expired", "cancelled"]) {
      expect(normalizeNexusPagStatus(status)).not.toBe("paid");
    }
  });

  it("requires provider transaction, external reference and amount to match", () => {
    const order = { external_ref: input.externalRef, gateway_transaction_id: payment.id, amount: 6420 };
    expect(matchesNexusPagOrder(payment, order)).toBe(true);
    expect(matchesNexusPagOrder({ ...payment, id: "another-id" }, order)).toBe(false);
    expect(matchesNexusPagOrder({ ...payment, external_id: "another-order" }, order)).toBe(false);
    expect(matchesNexusPagOrder({ ...payment, amount: 50 }, order)).toBe(false);
  });

  it("uses the protected connector route and maps the PIX response", async () => {
    const mock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, transaction: payment }), { status: 201 }));
    vi.stubGlobal("fetch", mock);
    try {
      const created = await createNexusPagPayment(input, credentials);
      expect(mock.mock.calls[0][0]).toBe(`${NEXUSPAG_GATEWAY_URL}/api/pix/create`);
      expect(mock.mock.calls[0][1].headers.Authorization).toBe("Bearer test-gateway-value");
      expect(mock.mock.calls[0][1].headers["X-Connection-Api-Key"]).toBe("test-connection-value");
      expect(toNexusPagCheckoutResponse(created, input.externalRef)).toMatchObject({
        transactionId: payment.id,
        pixCode: payment.pix_copia_cola,
        amount: 6420,
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("validates a fresh HMAC signature and rejects an altered body", async () => {
    const rawBody = JSON.stringify({ event: "payment.confirmed" });
    const secret = "test-webhook-secret";
    const timestamp = 1_800_000_000;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${rawBody}`));
    const hex = Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const signature = `t=${timestamp},v1=${hex}`;

    expect(await verifyNexusPagSignature(rawBody, signature, secret, timestamp)).toBe(true);
    expect(await verifyNexusPagSignature(`${rawBody} `, signature, secret, timestamp)).toBe(false);
    expect(await verifyNexusPagSignature(rawBody, signature, secret, timestamp + 301)).toBe(false);
  });

  it("converts provider decimal amounts without floating-point drift", () => {
    expect(amountInCents(64.2)).toBe(6420);
    expect(amountInCents(0.29)).toBe(29);
  });
});
