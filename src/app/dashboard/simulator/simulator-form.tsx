'use client'

import { useActionState, useState } from 'react'
import { runSimulation, type SimulationState } from './actions'

export type SupplierOption = {
  id: string
  name: string
  category: string
  criticality: string
  lead_time_days: number | null
  annual_spend_eur: number | null
}

const CRIT_BADGE: Record<string, { label: string; cls: string }> = {
  low:      { label: 'Faible',   cls: 'bg-green-50  text-green-700  border-green-200'  },
  medium:   { label: 'Moyen',    cls: 'bg-amber-50  text-amber-700  border-amber-200'  },
  high:     { label: 'Élevé',    cls: 'bg-red-50    text-red-700    border-red-200'    },
  critical: { label: 'Critique', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
}

const fmtEur = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

const initialState: SimulationState = { error: null, result: null }

export function SimulatorForm({ suppliers }: { suppliers: SupplierOption[] }) {
  const [state, action, pending] = useActionState(runSimulation, initialState)
  const [selectedId, setSelectedId] = useState<string>('')

  const selected = suppliers.find((s) => s.id === selectedId) ?? null
  const crit = selected ? (CRIT_BADGE[selected.criticality] ?? CRIT_BADGE.medium) : null

  const hasSpend = selected?.annual_spend_eur != null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* ── Formulaire (3/5) ─────────────────────────────────────────────── */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-slate-50">
          <h2 className="text-sm font-semibold text-slate-900">Paramètres de simulation</h2>
          <p className="mt-1 text-xs text-slate-500">
            Sélectionnez un fournisseur et un scénario de retard pour estimer l'impact opérationnel.
          </p>
        </div>

        <form action={action} className="px-6 py-5 space-y-5">
          {/* Nom de la simulation */}
          <div>
            <label htmlFor="sim-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nom de la simulation
            </label>
            <input
              id="sim-name"
              name="name"
              type="text"
              required
              maxLength={100}
              placeholder="Ex : Rupture fournisseur textile – Q3 2026"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-colors"
            />
          </div>

          {/* Sélection du fournisseur */}
          <div>
            <label htmlFor="supplier_id" className="block text-xs font-medium text-slate-700 mb-1.5">
              Fournisseur
            </label>
            {suppliers.length === 0 ? (
              <p className="text-sm text-slate-400 italic">Aucun fournisseur actif disponible.</p>
            ) : (
              <select
                id="supplier_id"
                name="supplier_id"
                required
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-colors"
              >
                <option value="" disabled>Sélectionner un fournisseur…</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Fiche résumée du fournisseur sélectionné */}
          {selected && (
            <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">{selected.name}</span>
                {crit && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${crit.cls}`}>
                    {crit.label}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                <span>
                  Délai livraison :{' '}
                  <strong className="text-slate-700">
                    {selected.lead_time_days != null ? `${selected.lead_time_days} j` : 'N/R'}
                  </strong>
                </span>
                <span>
                  Dépense annuelle :{' '}
                  <strong className="text-slate-700">
                    {selected.annual_spend_eur != null
                      ? fmtEur.format(selected.annual_spend_eur)
                      : 'N/R'}
                  </strong>
                </span>
              </div>
              {!hasSpend && (
                <p className="text-xs text-amber-600 flex items-start gap-1.5">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 mt-0.5 shrink-0">
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                  Le chiffre d'affaires à risque sera nul sans dépense annuelle renseignée dans le contrat.
                </p>
              )}
            </div>
          )}

          {/* Durée du retard */}
          <div>
            <label htmlFor="delay_days" className="block text-xs font-medium text-slate-700 mb-1.5">
              Durée du retard simulé (jours)
            </label>
            <input
              id="delay_days"
              name="delay_days"
              type="number"
              required
              min={1}
              max={365}
              defaultValue={30}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-colors"
            />
            <p className="mt-1 text-xs text-slate-400">Entre 1 et 365 jours</p>
          </div>

          {/* Erreur */}
          {state.error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-red-500 shrink-0">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-sm text-red-700">{state.error}</p>
            </div>
          )}

          {/* Bouton */}
          <button
            type="submit"
            disabled={pending || suppliers.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
          >
            {pending ? (
              <>
                <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Calcul en cours…
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
                Lancer la simulation
              </>
            )}
          </button>
        </form>
      </div>

      {/* ── Résultats (2/5) ──────────────────────────────────────────────── */}
      <div className="lg:col-span-2">
        {state.result ? (
          <ResultPanel result={state.result} />
        ) : (
          <EmptyResultPanel />
        )}
      </div>
    </div>
  )
}

// ─── Panneau résultat ─────────────────────────────────────────────────────────

function EmptyResultPanel() {
  return (
    <div className="h-full min-h-64 bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center px-6 py-10">
      <div className="size-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-slate-400">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
        </svg>
      </div>
      <p className="text-sm font-medium text-slate-700">Aucun résultat</p>
      <p className="mt-1 text-xs text-slate-400 max-w-48">
        Renseignez les paramètres et lancez la simulation pour voir l'impact estimé.
      </p>
    </div>
  )
}

function ResultPanel({ result }: { result: NonNullable<SimulationState['result']> }) {
  const fmtEurLocal = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  })

  const severity =
    result.stockout_probability >= 70
      ? { label: 'Impact critique', cls: 'bg-red-50 border-red-200 text-red-700' }
      : result.stockout_probability >= 40
      ? { label: 'Impact modéré', cls: 'bg-amber-50 border-amber-200 text-amber-700' }
      : { label: 'Impact faible', cls: 'bg-green-50 border-green-200 text-green-700' }

  return (
    <div className="space-y-4">
      {/* En-tête résultat */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Simulation sauvegardée</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate max-w-48">
              {result.supplier_name}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{result.supplier_category} · retard de {result.delay_days} j</p>
          </div>
          <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border ${severity.cls}`}>
            {severity.label}
          </span>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-2 gap-3">
        <MetricCard
          label="CA à risque"
          value={result.annual_spend_eur != null ? fmtEurLocal.format(result.revenue_at_risk_eur) : '—'}
          sub={result.annual_spend_eur == null ? 'budget non renseigné' : undefined}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-red-500">
              <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          }
          accent="red"
        />
        <MetricCard
          label="Risque rupture"
          value={`${result.stockout_probability.toFixed(1)} %`}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-amber-500">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          }
          accent="amber"
        />
        <MetricCard
          label="Coût mitigation"
          value={result.annual_spend_eur != null ? fmtEurLocal.format(result.mitigation_cost_eur) : '—'}
          sub={result.annual_spend_eur == null ? 'budget non renseigné' : '15 % du CA à risque'}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-sky-500">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          }
          accent="sky"
        />
        <MetricCard
          label="Temps de récup."
          value={`${result.recovery_time_days} j`}
          sub="délai × 1,3"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-slate-500">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          }
          accent="slate"
        />
      </div>
    </div>
  )
}

type Accent = 'red' | 'amber' | 'sky' | 'slate'

const ACCENT_CLS: Record<Accent, string> = {
  red:   'bg-red-50',
  amber: 'bg-amber-50',
  sky:   'bg-sky-50',
  slate: 'bg-slate-50',
}

function MetricCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ReactNode
  accent: Accent
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-4">
      <div className={`size-7 rounded-lg ${ACCENT_CLS[accent]} flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-xs text-slate-500 font-medium">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums leading-tight">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  )
}
