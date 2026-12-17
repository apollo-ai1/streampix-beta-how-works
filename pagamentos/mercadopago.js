// Integração Mercado Pago (PIX Transparente v1) — StreamPix
// Mantido isolado na pasta pagamentos/ para fácil troca das chaves de homologação/produção.

export const MERCADO_PAGO_CONFIG = {
  provider: "mercadopago",
  baseUrl: "https://api.mercadopago.com",
  // Public Key Mercado Pago (chave pública segura para frontend)
  publicKey: "CHANGE_ME_MERCADOPAGO_TOKEN",
  // IMPORTANTE: Nunca armazenar Access Token privado neste arquivo estático.
  // Passe via variável de ambiente/Cloudflare Secret (MERCADOPAGO_ACCESS_TOKEN) apenas no servidor.
  collectorEmail: "admin@example.com"
};

async function mpRequest(path, { method = "GET", body, idempotencyKey, accessToken } = {}) {
  if (!accessToken) {
    throw new Error("MERCADOPAGO_ACCESS_TOKEN deve ser fornecido apenas no ambiente servidor.");
  }
  const headers = {
    "authorization": `Bearer ${accessToken}`,
    "content-type": "application/json",
    "accept": "application/json"
  };
  if (idempotencyKey) headers["x-idempotency-key"] = idempotencyKey;

  const response = await fetch(`${MERCADO_PAGO_CONFIG.baseUrl}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.cause?.[0]?.description || data?.message || `Mercado Pago respondeu com status ${response.status}`;
    throw new Error(msg);
  }
  return data;
}

/**
 * Gera um pagamento PIX transparente no Mercado Pago (QR Code Base64 + Copia e Cola + Ticket URL).
 */
export async function createMercadoPagoPix({
  amount,
  description = "Depósito via PIX - StreamPix",
  externalReference = "SPX-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
  payerEmail = null,
  payerFirstName = "Criador",
  payerLastName = "StreamPix",
  accessToken
} = {}) {
  const normalizedEmail = String(payerEmail || "").trim().toLowerCase();
  const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) && normalizedEmail !== MERCADO_PAGO_CONFIG.collectorEmail
    ? normalizedEmail
    : `pagador.${externalReference.toLowerCase()}@streampix.investechsoftwares.com`;

  const data = await mpRequest("/v1/payments", {
    method: "POST",
    accessToken,
    idempotencyKey: crypto.randomUUID(),
    body: {
      transaction_amount: Number(Number(amount).toFixed(2)),
      description: String(description).slice(0, 120),
      payment_method_id: "pix",
      external_reference: externalReference,
      payer: {
        email: safeEmail,
        first_name: String(payerFirstName || "Criador").slice(0, 40),
        last_name: String(payerLastName || "StreamPix").slice(0, 40)
      }
    }
  });

  const tx = data?.point_of_interaction?.transaction_data || {};
  return {
    provider: "mercadopago",
    paymentId: String(data.id),
    externalRef: externalReference,
    status: data.status,
    statusDetail: data.status_detail || null,
    encodedImage: tx.qr_code_base64 || null,
    payload: tx.qr_code || null,
    ticketUrl: tx.ticket_url || null,
    expirationDate: data.date_of_expiration || null
  };
}

/**
 * Consulta o status em tempo real de um pagamento PIX pelo ID do Mercado Pago.
 */
export async function getMercadoPagoPayment(paymentId, accessToken) {
  return mpRequest(`/v1/payments/${encodeURIComponent(paymentId)}`, { method: "GET", accessToken });
}

/**
 * Busca pagamento PIX pela referência externa (fallback quando não há paymentId).
 */
export async function searchMercadoPagoByRef(externalReference, accessToken) {
  return mpRequest(`/v1/payments/search?external_reference=${encodeURIComponent(externalReference)}&sort=date_created&criteria=desc&limit=5`, {
    method: "GET",
    accessToken
  });
}
