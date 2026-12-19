const unavailableMessage = "Não foi possível gerar o PIX porque a plataforma de pagamento está indisponível no momento. Tente novamente em alguns minutos.";

function readableMessage(message: unknown): string {
  if (typeof message !== "string") return unavailableMessage;
  if (message === "Dados do cliente incompletos") return "Confira seu nome, e-mail, telefone e CPF antes de gerar o PIX.";
  if (message === "Dados de endereço incompletos") return "Complete o endereço de envio antes de gerar o PIX.";
  if (/not configured|não configurad|não está conectada/i.test(message)) {
    return "O pagamento PIX ainda não está configurado. Entre em contato com a loja.";
  }
  if (/Failed to fetch|Failed to send|NetworkError/i.test(message)) {
    return "Não foi possível conectar ao serviço de pagamento. Verifique sua conexão e tente novamente.";
  }
  // Never show raw provider errors, URLs or credentials to shoppers.
  return unavailableMessage;
}

export async function getPixPaymentError(error: unknown, data?: { error?: unknown } | null): Promise<string> {
  const failure = error as { context?: Response; message?: string } | null;
  if (failure?.context && typeof failure.context.clone === "function") {
    try {
      const body = await failure.context.clone().json();
      return readableMessage(body?.error ?? body?.message);
    } catch {
      // A proxy may return HTML or an empty body instead of JSON.
    }
  }
  return readableMessage(data?.error ?? failure?.message);
}