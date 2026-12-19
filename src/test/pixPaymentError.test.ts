import { describe, expect, it } from "vitest";
import { getPixPaymentError } from "@/lib/pixPaymentError";

describe("PIX payment errors", () => {
  it("reads validation errors from non-2xx response bodies", async () => {
    const context = new Response(JSON.stringify({ error: "Dados de endereço incompletos" }), { status: 400 });
    expect(await getPixPaymentError({ message: "Edge Function returned a non-2xx status code", context }))
      .toBe("Complete o endereço de envio antes de gerar o PIX.");
    expect(context.bodyUsed).toBe(false);
  });

  it("explains provider unavailability without exposing technical details", async () => {
    const context = new Response(JSON.stringify({ error: 'Duttyfy API error [400]: Bad Request' }), { status: 500 });
    expect(await getPixPaymentError({ context }))
      .toBe("Não foi possível gerar o PIX porque a plataforma de pagamento está indisponível no momento. Tente novamente em alguns minutos.");
  });

  it("handles non-JSON errors and missing response bodies", async () => {
    expect(await getPixPaymentError({ context: new Response("<html>Error</html>") }))
      .not.toContain("Edge Function");
    expect(await getPixPaymentError(null, { error: "API key not configured for gateway: paradise" }))
      .toBe("O pagamento PIX ainda não está configurado. Entre em contato com a loja.");
  });

  it("explains connection failures", async () => {
    expect(await getPixPaymentError({ message: "Failed to send a request to the Edge Function" }))
      .toBe("Não foi possível conectar ao serviço de pagamento. Verifique sua conexão e tente novamente.");
  });
});