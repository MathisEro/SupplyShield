import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import {
  computeRiskScores,
  riskLevel,
  type SupplierRiskInput,
  type RiskBreakdown,
} from '@/lib/risk/calculator'

// ─── Constantes UI ───────────────────────────────────────────────────────────

const CRIT_BADGE = {
  low:      { label: 'Faible',   cls: 'bg-green-50  text-green-700  border-green-200'  },
  medium:   { label: 'Moyen',    cls: 'bg-amber-50  text-amber-700  border-amber-200'  },
  high:     { label: 'Élevé',    cls: 'bg-red-50    text-red-700    border-red-200'    },
  critical: { label: 'Critique', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
} as const

const RISK_COLORS = {
  high:   { bar: 'bg-red-500',   text: 'text-red-600',   soft: 'text-red-500',   bg: 'bg-red-50',   border: 'border-red-200',   ring: 'ring-red-400'   },
  medium: { bar: 'bg-amber-500', text: 'text-amber-600', soft: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-200', ring: 'ring-amber-400' },
  low:    { bar: 'bg-green-500', text: 'text-green-600', soft: 'text-green-500', bg: 'bg-green-50', border: 'border-green-200', ring: 'ring-green-400' },
} as const

const RISK_LABEL = {
  high:   'Risque élevé',
  medium: 'Risque modéré',
  low:    'Risque faible',
} as const

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toFlagEmoji = (code: string) =>
  [...code.toUpperCase()]
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + 127397))
    .join('')

// ─── Sous-composants Server ───────────────────────────────────────────────────

function ProgressBar({ value, label }: { value: number; label: string }) {
  const level = riskLevel(value)
  const { bar } = RISK_COLORS[level]
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs text-slate-500">{label}</span>
        <span className="text-xs font-semibold text-slate-700 tabular-nums">{value}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        {/* width dynamique : seul cas d'usage justifiant un style inline selon CLAUDE.md */}
        <div
          className={`h-full rounded-full ${bar}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

function ScoreDimensions({ score }: { score: RiskBreakdown }) {
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-3 pt-4 border-t border-slate-50">
      <ProgressBar value={score.geo}           label="Risque géographique"  />
      <ProgressBar value={score.dependency}    label="Dépendance"           />
      <ProgressBar value={score.concentration} label="Concentration géo."   />
      <ProgressBar value={score.financial}     label="Risque financier"     />
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function RiskPage() {
  const supabase = await createClient()

  const [{ data: rawSuppliers }, { data: rawGeo }] = await Promise.all([
    supabase
      .from('suppliers')
      .select('id, name, category, country_code, criticality, supplier_contracts(lead_time_days)')
      .eq('status', 'active'),
    supabase
      .from('geo_risk_reference')
      .select('country_code, country_name, composite_geo_score'),
  ])

  // Carte code pays → données géo
  const geoMap = Object.fromEntries(
    (rawGeo ?? []).map((g) => [
      g.country_code,
      { score: g.composite_geo_score, name: g.country_name },
    ])
  )

  // Transformation vers le type du calculateur
  const supplierInputs: SupplierRiskInput[] = (rawSuppliers ?? []).map((s) => ({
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

  const results = computeRiskScores(supplierInputs, geoMap)

  // ── KPI ────────────────────────────────────────────────────────────────────

  const avgRisk =
    results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + r.score.overall, 0) / results.length)
      : null

  const highRiskCount = results.filter((r) => r.score.overall >= 67).length

  type CountryGroup = { name: string; count: number; totalGeo: number }
  const countryGroups = results.reduce(
    (acc, r) => {
      const existing = acc[r.country_code]
      acc[r.country_code] = {
        name: r.country_name,
        count: (existing?.count ?? 0) + 1,
        totalGeo: (existing?.totalGeo ?? 0) + r.score.geo,
      }
      return acc
    },
    {} as Record<string, CountryGroup>
  )

  const topCountry =
    Object.entries(countryGroups)
      .map(([code, d]) => ({
        code,
        name: d.name,
        avgGeo: Math.round(d.totalGeo / d.count),
        supplierCount: d.count,
      }))
      .sort((a, b) => b.avgGeo - a.avgGeo)[0] ?? null

  const avgLevel = avgRisk != null ? riskLevel(avgRisk) : null
  const avgColors = avgLevel ? RISK_COLORS[avgLevel] : null

  return (
    <main className="flex-1 overflow-y-auto">
      {/* En-tête */}
      <header className="bg-white border-b border-slate-100 px-8 h-16 flex items-center justify-between shrink-0">
        <h1 className="text-base font-semibold text-slate-900">Scores de risque</h1>
        <p className="text-xs text-slate-400">
          Formule pondérée : Géo 35 % · Dépen. 30 % · Conc. 20 % · Fin. 15 %
        </p>
      </header>

      <div className="p-8 space-y-8 max-w-5xl">

        {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-4">

          {/* Carte 1 : Risque global */}
          <div
            className={`rounded-2xl p-6 border ${
              avgColors
                ? `${avgColors.bg} ${avgColors.border}`
                : 'bg-slate-50 border-slate-100'
            }`}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className={`size-7 rounded-lg flex items-center justify-center ${avgColors ? avgColors.bg : 'bg-slate-100'}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`size-4 ${avgColors ? avgColors.soft : 'text-slate-400'}`}>
                  <path d="M12 2 4 6v6c0 5.25 3.58 10.15 8 11 4.42-.85 8-5.75 8-11V6l-8-4Z"/>
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Risque global moyen
              </p>
            </div>

            {avgRisk != null && avgColors && avgLevel ? (
              <>
                <p className={`text-5xl font-bold tabular-nums ${avgColors.text}`}>
                  {avgRisk}
                  <span className="text-xl font-normal text-slate-400 ml-1">/100</span>
                </p>
                <p className={`mt-3 text-xs font-medium ${avgColors.text}`}>
                  {RISK_LABEL[avgLevel]}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {results.length} fournisseur{results.length > 1 ? 's' : ''} analysé{results.length > 1 ? 's' : ''}
                </p>
              </>
            ) : (
              <>
                <p className="text-5xl font-bold text-slate-200">—</p>
                <p className="mt-3 text-xs text-slate-400">Aucun fournisseur analysé</p>
              </>
            )}
          </div>

          {/* Carte 2 : Fournisseurs à risque élevé */}
          <div className="rounded-2xl p-6 border bg-white border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="size-7 rounded-lg bg-red-50 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-red-500">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Score ≥ 67
              </p>
            </div>
            <p className={`text-5xl font-bold tabular-nums ${highRiskCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>
              {highRiskCount}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              {results.length > 0
                ? `fournisseur${highRiskCount > 1 ? 's' : ''} à risque élevé sur ${results.length}`
                : 'Aucun fournisseur actif'}
            </p>
          </div>

          {/* Carte 3 : Pays le plus exposé */}
          <div className="rounded-2xl p-6 border bg-white border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="size-7 rounded-lg bg-sky-50 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-sky-500">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Pays le plus exposé
              </p>
            </div>

            {topCountry ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-4xl leading-none">{toFlagEmoji(topCountry.code)}</span>
                  <div>
                    <p className="text-base font-bold text-slate-900">{topCountry.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Score géo {topCountry.avgGeo}/100
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  {topCountry.supplierCount} fournisseur{topCountry.supplierCount > 1 ? 's' : ''} dans ce pays
                </p>
              </>
            ) : (
              <>
                <p className="text-5xl font-bold text-slate-200">—</p>
                <p className="mt-3 text-xs text-slate-400">Aucune donnée géographique</p>
              </>
            )}
          </div>
        </div>

        {/* ── Watchlist ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Fournisseurs sous haute surveillance
          </h2>

          {/* État vide */}
          {results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-slate-100">
              <div className="size-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-8 text-slate-400">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Aucun fournisseur à analyser
              </h3>
              <p className="mt-1.5 text-sm text-slate-500 max-w-xs">
                Ajoutez des fournisseurs pour générer votre tableau de bord des risques.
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

          {/* Cartes fournisseurs */}
          {results.length > 0 && (
            <div className="space-y-3">
              {results.map((r, index) => {
                const level = riskLevel(r.score.overall)
                const colors = RISK_COLORS[level]
                const crit = CRIT_BADGE[r.criticality]

                return (
                  <div
                    key={r.id}
                    className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                  >
                    {/* Barre de couleur supérieure */}
                    <div className={`h-1 w-full ${colors.bar}`} style={{ opacity: Math.max(0.4, r.score.overall / 100) }} />

                    <div className="px-6 py-5">
                      {/* En-tête de la carte */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          {/* Rang + drapeau */}
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <span className="text-xs font-bold text-slate-300 tabular-nums">#{index + 1}</span>
                            <span className="text-3xl leading-none">{toFlagEmoji(r.country_code)}</span>
                          </div>

                          {/* Infos */}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 text-sm leading-snug truncate">
                              {r.name}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {r.category} · {r.country_name}
                              {r.lead_time_days != null && (
                                <> · <span className="tabular-nums">{r.lead_time_days} j</span> délai</>
                              )}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${crit.cls}`}>
                                {crit.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${colors.bg} ${colors.border} ${colors.text}`}>
                                {RISK_LABEL[level]}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Score global */}
                        <div className="shrink-0 flex flex-col items-center">
                          <div
                            className={`size-16 rounded-2xl border-2 ${colors.border} ${colors.bg} flex flex-col items-center justify-center`}
                          >
                            <span className={`text-2xl font-bold tabular-nums leading-none ${colors.text}`}>
                              {r.score.overall}
                            </span>
                            <span className="text-xs text-slate-400 mt-0.5">/100</span>
                          </div>
                        </div>
                      </div>

                      {/* Barres de progression par dimension */}
                      <ScoreDimensions score={r.score} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
