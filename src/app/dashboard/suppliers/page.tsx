import { createClient } from '@/lib/supabase/server'
import { SupplierModal } from './supplier-modal'

// ─── Types ───────────────────────────────────────────────────────────────────

type Country = { country_code: string; country_name: string }

type Supplier = {
  id: string
  name: string
  category: string
  country_code: string
  criticality: 'low' | 'medium' | 'high' | 'critical'
  status: 'active' | 'inactive' | 'under_review'
  created_at: string
  supplier_contracts: Array<{ lead_time_days: number | null }>
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toFlagEmoji = (code: string) =>
  [...code.toUpperCase()]
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + 127397))
    .join('')

const CRITICALITY_BADGE: Record<
  Supplier['criticality'],
  { label: string; cls: string }
> = {
  low:      { label: 'Faible',   cls: 'bg-green-50  text-green-700  border-green-200'  },
  medium:   { label: 'Moyen',    cls: 'bg-amber-50  text-amber-700  border-amber-200'  },
  high:     { label: 'Élevé',    cls: 'bg-red-50    text-red-700    border-red-200'    },
  critical: { label: 'Critique', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
}

const STATUS_BADGE: Record<
  Supplier['status'],
  { label: string; cls: string }
> = {
  active:       { label: 'Actif',       cls: 'bg-green-50 text-green-700 border-green-200' },
  inactive:     { label: 'Inactif',     cls: 'bg-slate-50 text-slate-500 border-slate-200' },
  under_review: { label: 'En révision', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))

// ─── Composant ───────────────────────────────────────────────────────────────

export default async function SuppliersPage() {
  const supabase = await createClient()

  // Pays pour le formulaire modal
  const { data: rawCountries } = await supabase
    .from('geo_risk_reference')
    .select('country_code, country_name')
    .order('country_name')

  const countries: Country[] = rawCountries ?? []

  // Profil de l'utilisateur (vérification org)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single()
    : { data: null }

  // Liste des fournisseurs (RLS filtre par org automatiquement)
  const { data: rawSuppliers } = await supabase
    .from('suppliers')
    .select(
      'id, name, category, country_code, criticality, status, created_at, supplier_contracts(lead_time_days)'
    )
    .order('created_at', { ascending: false })
    .limit(100)

  const suppliers = (rawSuppliers ?? []) as Supplier[]

  // Map code pays → nom
  const countryMap = Object.fromEntries(
    countries.map((c) => [c.country_code, c.country_name])
  )

  return (
    <main className="flex-1 overflow-y-auto">
      {/* En-tête */}
      <header className="bg-white border-b border-slate-100 px-8 h-16 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-semibold text-slate-900">Fournisseurs</h1>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium tabular-nums">
            {suppliers.length}
          </span>
        </div>
        <SupplierModal countries={countries} />
      </header>

      <div className="p-8">
        {/* Alerte si pas d'organisation */}
        {!profile && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
            <svg className="size-5 shrink-0 mt-px" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <p className="text-sm">
              <strong className="font-semibold">Compte sans organisation.</strong>{' '}
              Ce compte a été créé avant l&apos;activation du provisionnement automatique.
              Déconnectez-vous et créez un nouveau compte pour tester la fonctionnalité complète.
            </p>
          </div>
        )}

        {/* État vide */}
        {suppliers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="size-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-8 text-slate-400">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                <line x1="9" y1="12" x2="15" y2="12" />
                <line x1="9" y1="16" x2="15" y2="16" />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Aucun fournisseur pour l&apos;instant
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 max-w-xs">
              Ajoutez votre premier fournisseur pour commencer à analyser vos risques logistiques.
            </p>
          </div>
        )}

        {/* Tableau */}
        {suppliers.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[22%]">
                    Fournisseur
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[18%]">
                    Catégorie
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[18%]">
                    Pays
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[14%]">
                    Criticité
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[12%]">
                    Délai
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[10%]">
                    Statut
                  </th>
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-[14%]">
                    Ajouté le
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {suppliers.map((s) => {
                  const crit = CRITICALITY_BADGE[s.criticality]
                  const stat = STATUS_BADGE[s.status]
                  const leadTime = s.supplier_contracts?.[0]?.lead_time_days
                  const countryName = countryMap[s.country_code] ?? s.country_code

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors group">
                      {/* Nom */}
                      <td className="px-5 py-4">
                        <span className="font-medium text-slate-900 group-hover:text-sky-600 transition-colors">
                          {s.name}
                        </span>
                      </td>

                      {/* Catégorie */}
                      <td className="px-5 py-4 text-slate-500">{s.category}</td>

                      {/* Pays */}
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-2 text-slate-700">
                          <span className="text-base leading-none" aria-hidden="true">
                            {toFlagEmoji(s.country_code)}
                          </span>
                          <span className="truncate">{countryName}</span>
                        </span>
                      </td>

                      {/* Criticité */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${crit.cls}`}>
                          {crit.label}
                        </span>
                      </td>

                      {/* Délai de livraison */}
                      <td className="px-5 py-4 text-slate-600">
                        {leadTime != null ? (
                          <span className="tabular-nums">{leadTime} j</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Statut */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${stat.cls}`}>
                          {stat.label}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4 text-slate-400 text-xs">
                        {formatDate(s.created_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
