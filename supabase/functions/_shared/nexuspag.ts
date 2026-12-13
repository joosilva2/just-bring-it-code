export const NEXUSPAG_GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_nexuspag";

export type NexusPagCredentials = {
  gatewayToken: string;
  connectionKey: string;
};

type NexusPagPixInput = {
  externalRef: string;
  amount: number;
  productId: string;
  productTitle: string;
  webhookUrl: string;
  customer: {
    name: string;
    document: { number: string };
  };
};

export type NexusPagPayment = {
  id: string;
  txid?: string;
  external_id: string;
  amount: number;
  status: string;
  pix_copia_cola?: string;
  qr_code_base64?: string;
  paid_at?: string | null;
};

function readServerEnv(name: string) {
  const runtime = globalThis as typeof globalThis & {
    Deno?: { env: { get(key: string): string | undefined } };
  };
  return runtime.Deno?.env.get(name);
}

export function getNexusPagCredentials(): NexusPagCredentials {
  const gatewayToken = readServerEnv("LOVABLE_API_KEY") || "";
  const connectionKey = readServerEnv("UDC_NEXUSPAG_API_KEY") || "";
  if (!gatewayToken || !connectionKey) {
    throw new Error("NexusPag não está conectada ao projeto");
  }
  return { gatewayToken, connectionKey };
}

export function hasNexusPagCredentials() {
  return Boolean(readServerEnv("LOVABLE_API_KEY") && readServerEnv("UDC_NEXUSPAG_API_KEY"));
}

export function buildNexusPagPix(input: NexusPagPixInput) {
  if (!Number.isInteger(input.amount) || input.amount < 100) {
    throw new Error("Valor do PIX NexusPag inválido");
  }
  const document = input.customer?.document?.number?.replace(/\D/g, "") || "";
  if (!input.externalRef?.trim() || input.externalRef.length > 128 ||
      !input.productId?.trim() || !input.productTitle?.trim() ||
      !input.webhookUrl?.startsWith("https://") || !input.customer?.name?.trim() ||
      !/^\d{11}$|^\d{14}$/.test(document)) {
    throw new Error("Dados do pedido inválidos para a NexusPag");
  }

  return {
    amount: Number((input.amount / 100).toFixed(2)),
    description: input.productTitle.trim().slice(0, 120),
    external_id: input.externalRef,
    webhook_url: input.webhookUrl,
    expiration: 1800,
    reuse_pending: false,
    customer: {
      id: document,
      name: input.customer.name.trim().slice(0, 120),
      document,
    },
    product: {
      id: input.productId.trim().slice(0, 128),
      name: input.productTitle.trim().slice(0, 120),
    },
  };
}

export function normalizeNexusPagStatus(status: string): "paid" | "pending" | "cancelled" {
  const value = status.trim().toLowerCase();
  if (value === "paid") return "paid";
  if (value === "expired" || value === "cancelled") return "cancelled";
  return "pending";
}

export function amountInCents(amount: number) {
  return Math.round(amount * 100);
}

export function matchesNexusPagOrder(
  payment: Pick<NexusPagPayment, "id" | "external_id" | "amount">,
  order: { external_ref: string; gateway_transaction_id: string; amount: number },
) {
  return payment.id === order.gateway_transaction_id &&
    payment.external_id === order.external_ref &&
    amountInCents(payment.amount) === order.amount;
}

async function requestNexusPag(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; credentials?: NexusPagCredentials } = {},
): Promise<unknown> {
  const credentials = init.credentials || getNexusPagCredentials();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${NEXUSPAG_GATEWAY_URL}${path}`, {
      method: init.method || "GET",
      headers: {
        Authorization: `Bearer ${credentials.gatewayToken}`,
        "X-Connection-Api-Key": credentials.connectionKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = (await response.text()).slice(0, 2000);
      console.error(`NexusPag request failed [${response.status}]: ${errorBody}`);
      throw new Error(`NexusPag [${response.status}]: ${errorBody}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function parsePayment(value: unknown): NexusPagPayment {
  const payment = value as Partial<NexusPagPayment> | null;
  if (!payment || typeof payment.id !== "string" || typeof payment.external_id !== "string" ||
      typeof payment.amount !== "number" || !Number.isFinite(payment.amount) ||
      typeof payment.status !== "string") {
    throw new Error("NexusPag retornou dados de pagamento inválidos");
  }
  return payment as NexusPagPayment;
}

export async function createNexusPagPayment(
  input: NexusPagPixInput,
  credentials?: NexusPagCredentials,
) {
  const payload = buildNexusPagPix(input);
  const result = await requestNexusPag("/api/pix/create", {
    method: "POST",
    body: payload,
    credentials,
  }) as { success?: boolean; transaction?: unknown };

  if (result?.success !== true) {
    throw new Error("NexusPag não confirmou a criação da cobrança");
  }
  const payment = parsePayment(result.transaction);
  if (payment.external_id !== input.externalRef || amountInCents(payment.amount) !== input.amount ||
      typeof payment.pix_copia_cola !== "string" || !payment.pix_copia_cola) {
    throw new Error("NexusPag retornou uma cobrança que não corresponde ao pedido");
  }
  return payment;
}

export async function fetchNexusPagPayment(id: string, credentials?: NexusPagCredentials) {
  if (!id?.trim()) throw new Error("Transação NexusPag não informada");
  const result = await requestNexusPag(`/api/pix/${encodeURIComponent(id)}`, { credentials });
  return parsePayment(result);
}

export function toNexusPagCheckoutResponse(payment: NexusPagPayment, externalRef: string) {
  return {
    transactionId: payment.id,
    externalRef,
    pixCode: payment.pix_copia_cola || "",
    qrCodeBase64: payment.qr_code_base64 || null,
    amount: amountInCents(payment.amount),
  };
}

export async function verifyNexusPagSignature(
  rawBody: string,
  signature: string | null,
  secret: string,
  nowInSeconds = Math.floor(Date.now() / 1000),
) {
  const match = signature?.match(/^t=(\d+),v1=([a-f0-9]{64})$/i);
  if (!match || !secret) return false;
  const timestamp = Number(match[1]);
  if (!Number.isFinite(timestamp) || Math.abs(nowInSeconds - timestamp) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${match[1]}.${rawBody}`),
  );
  const expected = Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const received = match[2].toLowerCase();
  let difference = 0;
  for (let index = 0; index < expected.length; index++) {
    difference |= expected.charCodeAt(index) ^ received.charCodeAt(index);
  }
  return difference === 0;
}
