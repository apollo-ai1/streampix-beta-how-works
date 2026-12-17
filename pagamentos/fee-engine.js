// Motor Único de Cálculo de Taxas PIX — StreamPix + Mercado Pago API (Checkout Transparente)
// Compartilhado entre Backend (Cloudflare Worker / Node local) e Frontend (ESM).
//
// Regra oficial:
// - Mercado Pago API PIX (Checkout Transparente Brasil): 0,99% por transação aprovada (sem taxa fixa, sem IOF)
// - Taxa StreamPix (escalonada por faixa de valor):
//     • Valor baixo (< R$ 100,00):  +0,20%  (total efetivo: 1,19%)
//     • Valor alto  (>= R$ 100,00): +0,05%  (total efetivo: 1,04%)

export const DEFAULT_PIX_FEE_POLICY = Object.freeze({
  mpPixFeePercent: 0.0099,
  platformFeeLowPercent: 0.0020,
  platformFeeHighPercent: 0.0005,
  highValueThresholdCents: 10000,
  iofPercent: 0
});

function toNonNegativeNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function resolveFeePolicy(config = {}) {
  const src = config && typeof config === "object" ? config : {};
  return {
    mpPixFeePercent: toNonNegativeNumber(
      src["payments.mp_pix_fee_percent"] ?? src.mpPixFeePercent,
      DEFAULT_PIX_FEE_POLICY.mpPixFeePercent
    ),
    platformFeeLowPercent: toNonNegativeNumber(
      src["payments.platform_fee_low_percent"] ?? src.platformFeeLowPercent,
      DEFAULT_PIX_FEE_POLICY.platformFeeLowPercent
    ),
    platformFeeHighPercent: toNonNegativeNumber(
      src["payments.platform_fee_high_percent"] ?? src.platformFeeHighPercent,
      DEFAULT_PIX_FEE_POLICY.platformFeeHighPercent
    ),
    highValueThresholdCents: Math.max(
      100,
      Math.round(
        toNonNegativeNumber(
          src["payments.high_value_threshold_cents"] ?? src.highValueThresholdCents,
          DEFAULT_PIX_FEE_POLICY.highValueThresholdCents
        )
      )
    ),
    iofPercent: toNonNegativeNumber(
      src["payments.iof_percent"] ?? src.iofPercent,
      DEFAULT_PIX_FEE_POLICY.iofPercent
    )
  };
}

export function formatPercentBR(decimalRatio) {
  const pct = Number(decimalRatio || 0) * 100;
  return `${pct.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function calculatePixBreakdown(amountReais, rawPolicy = DEFAULT_PIX_FEE_POLICY) {
  const policy = resolveFeePolicy(rawPolicy);
  const grossCents = Math.max(0, Math.round(Number(amountReais || 0) * 100));
  const isHighValue = grossCents >= policy.highValueThresholdCents;
  const tier = isHighValue ? "high" : "low";

  const mpFeePercent = policy.mpPixFeePercent;
  const platformFeePercent = isHighValue
    ? policy.platformFeeHighPercent
    : policy.platformFeeLowPercent;
  const iofPercent = policy.iofPercent;
  const totalFeePercent = Number((mpFeePercent + platformFeePercent + iofPercent).toFixed(6));

  const mpFeeCents = grossCents > 0 ? Math.round(grossCents * mpFeePercent) : 0;
  const platformFeeCents = grossCents > 0 ? Math.round(grossCents * platformFeePercent) : 0;
  const iofCents = grossCents > 0 && iofPercent > 0 ? Math.round(grossCents * iofPercent) : 0;
  const feeCents = mpFeeCents + platformFeeCents;
  const totalDeductedCents = feeCents + iofCents;
  const netCents = Math.max(0, grossCents - totalDeductedCents);

  return {
    grossCents,
    mpFeeCents,
    platformFeeCents,
    feeCents,
    iofCents,
    totalDeductedCents,
    netCents,
    tier,
    isHighValue,
    highValueThresholdCents: policy.highValueThresholdCents,
    mpFeePercent,
    platformFeePercent,
    iofPercent,
    totalFeePercent
  };
}
