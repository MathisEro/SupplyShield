import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

type Module = {
  title: string
  description: string
  href: string
  status: 'available' | 'coming-soon'
  icon: React.ReactNode
  cta: string
  badge?: string
}

const modules: Module[] = [
  {
    title: 'Annuaire fournisseurs',
    description:
      'Centralisez et qualifiez tous vos fournisseurs. Ajoutez leurs informations contractuelles et logistiques.',
    href: '/dashboard/suppliers',
    status: 'available',
    cta: 'Voir les fournisseurs',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <line x1="9" y1="12" x2="15" y2="12" />
        <line x1="9" y1="16" x2="15" y2="16" />
      </svg>
    ),
  },
  {
    title: 'Scores de risque',
    description:
      'Analysez le risque géographique et la dépendance de chaque fournisseur avec un score pondéré automatique.',
    href: '/dashboard/risk',
    status: 'available',
    cta: 'Voir les scores',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  {
    title: "Simulateur d'impact",
    description:
      "Projetez l'impact financier et opérationnel d'un retard ou d'une défaillance fournisseur.",
    href: '/dashboard/simulator',
    status: 'available',
    cta: 'Lancer une simulation',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
]

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ??
    'là'

  return (
    <main className="flex-1 overflow-y-auto">
      {/* En-tête de page */}
      <header className="bg-white border-b border-slate-100 px-8 h-16 flex items-center shrink-0">
        <h1 className="text-base font-semibold text-slate-900">Tableau de bord</h1>
      </header>

      <div className="p-8 space-y-8 max-w-5xl">
        {/* Message de bienvenue */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-7 text-white relative overflow-hidden">
          <div className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-sky-500/10" />
          <div className="pointer-events-none absolute -bottom-8 right-32 size-32 rounded-full bg-sky-500/10" />
          <p className="text-sky-400 text-sm font-medium mb-1">Bienvenue</p>
          <h2 className="text-2xl font-bold tracking-tight relative">
            Bonjour, {firstName} 👋
          </h2>
          <p className="mt-2 text-slate-400 text-sm relative max-w-md">
            Votre espace SupplyShield est prêt. Commencez par ajouter vos fournisseurs
            pour activer l'analyse de risque.
          </p>
          <div className="mt-5 relative">
            <Link
              href="/dashboard/suppliers"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium transition-colors"
            >
              Ajouter un fournisseur
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Statistiques rapides */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Fournisseurs actifs', value: '—', hint: 'Aucun encore' },
            { label: 'Score de risque moyen', value: '—', hint: 'Données insuffisantes' },
            { label: 'Simulations réalisées', value: '0', hint: 'Ce mois-ci' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm"
            >
              <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-400">{stat.hint}</p>
            </div>
          ))}
        </div>

        {/* Modules */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Modules</h3>
          <div className="grid gap-4">
            {modules.map((mod) => (
              <div
                key={mod.title}
                className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 flex items-start gap-5"
              >
                <div className="size-10 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                  {mod.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-sm font-semibold text-slate-900">{mod.title}</h4>
                    {mod.status === 'coming-soon' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-100 text-amber-600 text-xs font-medium">
                        En développement
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
                <Link
                  href={mod.href}
                  className="shrink-0 px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 text-sm font-medium transition-colors"
                >
                  {mod.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
