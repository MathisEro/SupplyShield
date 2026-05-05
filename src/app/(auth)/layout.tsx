import type { ReactNode } from 'react'

const ShieldIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="white"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
  >
    <path d="M12 2 4 6v6c0 5.25 3.58 10.15 8 11 4.42-.85 8-5.75 8-11V6l-8-4Z" />
  </svg>
)

const features = [
  {
    title: 'Annuaire fournisseurs',
    description: 'Centralisez et qualifiez tous vos fournisseurs en un seul endroit.',
  },
  {
    title: 'Score de risque automatique',
    description: 'Analyse géographique et dépendance calculées en temps réel.',
  },
  {
    title: "Simulateur d'impact",
    description: "Projetez l'impact financier d'un retard ou d'une défaillance.",
  },
]

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[3fr_2fr]">
      {/* Panneau gauche — identité de marque */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 relative overflow-hidden">
        {/* Cercles décoratifs */}
        <div className="pointer-events-none absolute -top-32 -left-32 size-[520px] rounded-full bg-sky-500/5" />
        <div className="pointer-events-none absolute -bottom-40 -right-20 size-[420px] rounded-full bg-sky-500/5" />

        {/* Logo */}
        <div className="flex items-center gap-3 relative">
          <div className="size-9 rounded-lg bg-sky-500 flex items-center justify-center shrink-0">
            <ShieldIcon />
          </div>
          <span className="text-white text-lg font-semibold tracking-tight">
            SupplyShield
          </span>
        </div>

        {/* Corps */}
        <div className="space-y-10 relative">
          <div>
            <h1 className="text-4xl font-bold text-white leading-[1.15]">
              Maîtrisez vos
              <br />
              <span className="text-sky-400">risques logistiques.</span>
            </h1>
            <p className="mt-5 text-slate-400 text-base leading-relaxed max-w-sm">
              La plateforme B2B qui transforme votre gestion des fournisseurs
              en avantage compétitif.
            </p>
          </div>

          <div className="space-y-5">
            {features.map((f) => (
              <div key={f.title} className="flex gap-4 items-start">
                <div className="mt-0.5 size-6 rounded-full bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <div className="size-2 rounded-full bg-sky-400" />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{f.title}</p>
                  <p className="text-slate-500 text-sm mt-0.5 leading-relaxed">
                    {f.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pied de page */}
        <p className="text-slate-600 text-xs relative">
          © 2026 SupplyShield · Tous droits réservés
        </p>
      </div>

      {/* Panneau droit — formulaire */}
      <div className="flex items-center justify-center min-h-screen bg-white px-8 py-12">
        {children}
      </div>
    </div>
  )
}
