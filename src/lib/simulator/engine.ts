// Moteur de calcul de l'impact fournisseur — fonction pure, sans dépendance framework.
// Formules MVP définies dans architecture.md.

export type SimulatorInput = {
  delay_days: number
  annual_spend_eur: number | null
  lead_time_days: number | null
  dependency_score: number   // 0–100, issu du calculateur de risque
}

export type SimulatorResult = {
  revenue_at_risk_eur: number
  stockout_probability: number   // 0–100
  mitigation_cost_eur: number
  recovery_time_days: number
}

export function computeImpact(input: SimulatorInput): SimulatorResult {
  const { delay_days, annual_spend_eur, lead_time_days, dependency_score } = input
  const spend = annual_spend_eur ?? 0

  // revenue_at_risk = annual_spend × (delay / 365) × (dependency / 100)
  const revenue_at_risk_eur = spend * (delay_days / 365) * (dependency_score / 100)

  // stockout_probability = MIN(100, (delay / lead_time) × 80)
  const stockout_probability =
    lead_time_days != null && lead_time_days > 0
      ? Math.min(100, (delay_days / lead_time_days) * 80)
      : Math.min(100, delay_days * 1.5)

  return {
    revenue_at_risk_eur: Math.round(revenue_at_risk_eur * 100) / 100,
    stockout_probability: Math.round(stockout_probability * 10) / 10,
    mitigation_cost_eur: Math.round(revenue_at_risk_eur * 0.15 * 100) / 100,
    recovery_time_days: Math.ceil(delay_days * 1.3),
  }
}
