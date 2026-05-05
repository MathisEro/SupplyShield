import { createClient } from '@/lib/supabase/server'
import { SimulatorForm, type SupplierOption } from './simulator-form'
import Link from 'next/link'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtEur = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function SimulatorPage() {
  const supabase = await createClient()

  const [{ data: rawSuppliers }, { data: rawSims }] = await Promise.all([
    supabase
      .from('suppliers')
      .select('id, name, category, criticality, supplier_contracts(lead_time_days, annual_spend_eur)')
      .eq('status', 'active')
      .order('name'),
    supabase
      .from('impact_simulations')
      .select('id, name, delay_days, revenue_at_risk_eur, stockout_probability, created_at, supplier_id, suppliers(name, category)')
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  const suppliers: SupplierOption[] = (rawSuppliers ?? []).map((s) => {
    const contract =
      Array.isArray(s.supplier_contracts) && s.supplier_contracts.length > 0
        ? (s.supplier_contracts[0] as { lead_time_days: number | null; annual_spend_eur: number | null })
        : null
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      criticality: s.criticality,
      lead_time_days: contract?.lead_time_days ?? null,
      annual_spend_eur: contract?.annual_spend_eur ?? null,
    }
  })

  type SimRow = {
    id: string
    name: string
    delay_days: number
    revenue_at_risk_eur: number | null
    stockout_probability: number | null
    created_at: string
    suppliers: { name: string; category: string } | { name: string; category: string }[] | null
  }

  const simulations: SimRow[] = (rawSims ?? []) as SimRow[]

  return (
    <main className="flex-1 overflow-y-auto">
      {/* En-tête */}
      <header className="bg-white border-b border-slate-100 px-8 h-16 flex items-center justify-between shrink-0">
        <h1 className="text-base font-semibold text-slate-900">Simulateur d'impact</h1>
        <p className="text-xs text-slate-400">
          Projetez l'impact d'un retard ou d'une défaillance fournisseur
        </p>
      </header>

      <div className="p-8 space-y-8 max-w-5xl">

        {/* État vide : aucun fournisseur actif */}
        {suppliers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-slate-100">
            <div className="size-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-8 text-slate-400">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            </div>
            <h3 className="text-base font-semibold text-slate-900">Aucun fournisseur disponible</h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-xs">
              Ajoutez au moins un fournisseur actif pour pouvoir lancer une simulation d'impact.
            </p>
            <Link
              href="/dashboard/suppliers"
              className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="size-4">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Ajouter des fournisseurs
            </Link>
          </div>
        )}

        {/* Formulaire + résultats */}
        {suppliers.length > 0 && <SimulatorForm suppliers={suppliers} />}

        {/* ── Historique des simulations ────────────────────────────────── */}
        {simulations.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Simulations récentes</h2>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-50">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Nom</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Fournisseur</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500">Retard</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500">CA à risque</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500">Rupture</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {simulations.map((sim) => {
                    const supplierInfo = Array.isArray(sim.suppliers)
                      ? sim.suppliers[0]
                      : sim.suppliers

                    return (
                      <tr key={sim.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-slate-900 max-w-48 truncate">
                          {sim.name}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {supplierInfo?.name ?? '—'}
                          {supplierInfo?.category && (
                            <span className="ml-1.5 text-xs text-slate-400">({supplierInfo.category})</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                          {sim.delay_days} j
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums text-slate-900 font-medium">
                          {sim.revenue_at_risk_eur != null
                            ? fmtEur.format(sim.revenue_at_risk_eur)
                            : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums">
                          {sim.stockout_probability != null ? (
                            <span
                              className={
                                sim.stockout_probability >= 70
                                  ? 'text-red-600 font-semibold'
                                  : sim.stockout_probability >= 40
                                  ? 'text-amber-600'
                                  : 'text-green-600'
                              }
                            >
                              {sim.stockout_probability.toFixed(1)} %
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right text-slate-400 text-xs whitespace-nowrap">
                          {fmtDate(sim.created_at)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
