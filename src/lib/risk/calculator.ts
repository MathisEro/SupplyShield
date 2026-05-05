// Moteur de calcul des scores de risque — fonction pure, sans dépendance framework.
// Formule pondérée : Géo 35% · Dépendance 30% · Concentration 20% · Financier 15%

export type Criticality = 'low' | 'medium' | 'high' | 'critical'

export type SupplierRiskInput = {
  id: string
  name: string
  category: string
  country_code: string
  criticality: Criticality
  lead_time_days: number | null
}

export type RiskBreakdown = {
  geo: number          // 0–100 : risque lié au pays d'origine
  dependency: number   // 0–100 : dépendance envers ce fournisseur
  concentration: number // 0–100 : concentration géographique de la catégorie
  financial: number    // 0–100 : risque financier/opérationnel
  overall: number      // 0–100 : score global pondéré
}

export type SupplierRiskResult = SupplierRiskInput & {
  country_name: string
  score: RiskBreakdown
}

// Proxy criticité → dépendance (en l'absence de données de spend réelles)
const CRITICALITY_DEPENDENCY: Record<Criticality, number> = {
  low: 20,
  medium: 45,
  high: 70,
  critical: 90,
}

// Base financière selon criticité
const CRITICALITY_FINANCIAL_BASE: Record<Criticality, number> = {
  low: 15,
  medium: 35,
  high: 60,
  critical: 85,
}

// Pénalité délai de livraison (délai long = dépendance logistique accrue)
function leadTimePenalty(days: number | null): number {
  if (days == null) return 10   // délai inconnu = incertitude modérée
  if (days > 60) return 20
  if (days > 30) return 10
  return 0
}

// Score de concentration : un seul fournisseur dans pays+catégorie = risque maximal
function computeConcentration(
  target: SupplierRiskInput,
  allSuppliers: SupplierRiskInput[]
): number {
  const n = allSuppliers.filter(
    (s) => s.country_code === target.country_code && s.category === target.category
  ).length

  if (n <= 1) return 80
  if (n === 2) return 50
  if (n <= 4) return 30
  return 15
}

export function computeRiskScores(
  suppliers: SupplierRiskInput[],
  geoMap: Record<string, { score: number; name: string }>
): SupplierRiskResult[] {
  return suppliers
    .map((s) => {
      const geoEntry = geoMap[s.country_code]
      const geo = geoEntry?.score ?? 50            // 50 = risque neutre si pays inconnu
      const countryName = geoEntry?.name ?? s.country_code

      const dependency = CRITICALITY_DEPENDENCY[s.criticality]
      const concentration = computeConcentration(s, suppliers)
      const financial = Math.min(
        100,
        CRITICALITY_FINANCIAL_BASE[s.criticality] + leadTimePenalty(s.lead_time_days)
      )

      const overall = Math.round(
        geo          * 0.35 +
        dependency   * 0.30 +
        concentration * 0.20 +
        financial    * 0.15
      )

      return {
        ...s,
        country_name: countryName,
        score: { geo, dependency, concentration, financial, overall },
      }
    })
    .sort((a, b) => b.score.overall - a.score.overall)
}

export function riskLevel(score: number): 'low' | 'medium' | 'high' {
  if (score >= 67) return 'high'
  if (score >= 34) return 'medium'
  return 'low'
}
