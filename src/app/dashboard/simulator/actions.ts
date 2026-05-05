'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { computeRiskScores, type SupplierRiskInput } from '@/lib/risk/calculator'
import { computeImpact } from '@/lib/simulator/engine'

const schema = z.object({
  supplier_id: z.string().uuid('Sélectionnez un fournisseur valide.'),
  delay_days: z.coerce
    .number()
    .int()
    .min(1, 'Délai minimum : 1 jour.')
    .max(365, 'Délai maximum : 365 jours.'),
  name: z
    .string()
    .min(1, 'Donnez un nom à cette simulation.')
    .max(100, 'Nom trop long (100 caractères max).'),
})

export type SimulationState = {
  error: string | null
  result: {
    simulation_id: string
    supplier_name: string
    supplier_category: string
    delay_days: number
    dependency_score: number
    annual_spend_eur: number | null
    revenue_at_risk_eur: number
    stockout_probability: number
    mitigation_cost_eur: number
    recovery_time_days: number
  } | null
}

export async function runSimulation(
  _prev: SimulationState,
  formData: FormData
): Promise<SimulationState> {
  const parsed = schema.safeParse({
    supplier_id: formData.get('supplier_id'),
    delay_days: formData.get('delay_days'),
    name: formData.get('name'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, result: null }
  }

  const { supplier_id, delay_days, name } = parsed.data
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, organization_id')
    .single()

  if (!profile) return { error: 'Profil introuvable.', result: null }

  const { data: supplier } = await supabase
    .from('suppliers')
    .select('id, name, category, country_code, criticality, supplier_contracts(lead_time_days, annual_spend_eur)')
    .eq('id', supplier_id)
    .single()

  if (!supplier) return { error: 'Fournisseur introuvable.', result: null }

  const { data: allSuppliers } = await supabase
    .from('suppliers')
    .select('id, name, category, country_code, criticality, supplier_contracts(lead_time_days)')
    .eq('status', 'active')

  const { data: geoData } = await supabase
    .from('geo_risk_reference')
    .select('country_code, country_name, composite_geo_score')

  const geoMap = Object.fromEntries(
    (geoData ?? []).map((g) => [
      g.country_code,
      { score: g.composite_geo_score, name: g.country_name },
    ])
  )

  const supplierInputs: SupplierRiskInput[] = (allSuppliers ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    country_code: s.country_code,
    criticality: s.criticality as SupplierRiskInput['criticality'],
    lead_time_days:
      Array.isArray(s.supplier_contracts) && s.supplier_contracts.length > 0
        ? (s.supplier_contracts[0] as { lead_time_days: number | null }).lead_time_days
        : null,
  }))

  const riskResults = computeRiskScores(supplierInputs, geoMap)
  const supplierRisk = riskResults.find((r) => r.id === supplier_id)
  const dependency_score = supplierRisk?.score.dependency ?? 45

  const contract =
    Array.isArray(supplier.supplier_contracts) && supplier.supplier_contracts.length > 0
      ? (supplier.supplier_contracts[0] as {
          lead_time_days: number | null
          annual_spend_eur: number | null
        })
      : null

  const impact = computeImpact({
    delay_days,
    annual_spend_eur: contract?.annual_spend_eur ?? null,
    lead_time_days: contract?.lead_time_days ?? null,
    dependency_score,
  })

  const { data: saved, error: saveError } = await supabase
    .from('impact_simulations')
    .insert({
      organization_id: profile.organization_id,
      created_by: profile.id,
      supplier_id,
      name,
      delay_days,
      affected_categories: [supplier.category],
      revenue_at_risk_eur: impact.revenue_at_risk_eur,
      stockout_probability: impact.stockout_probability,
      mitigation_cost_eur: impact.mitigation_cost_eur,
      recovery_time_days: impact.recovery_time_days,
    })
    .select('id')
    .single()

  if (saveError || !saved) {
    return { error: 'Erreur lors de la sauvegarde de la simulation.', result: null }
  }

  return {
    error: null,
    result: {
      simulation_id: saved.id,
      supplier_name: supplier.name,
      supplier_category: supplier.category,
      delay_days,
      dependency_score,
      annual_spend_eur: contract?.annual_spend_eur ?? null,
      ...impact,
    },
  }
}
