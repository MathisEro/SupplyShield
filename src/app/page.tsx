import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'SupplyShield — Protégez votre Supply Chain avant la prochaine crise',
  description:
    "La plateforme B2B qui identifie vos fournisseurs à risque, calcule leur score d'exposition et simule l'impact financier d'une rupture — automatiquement.",
}

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-white antialiased">
      <SiteNav />
      <Hero />
      <Problem />
      <Features />
      <SiteFooter />
    </div>
  )
}

// ─── Navigation ───────────────────────────────────────────────────────────────

function SiteNav() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-white/5">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-sky-500 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span className="text-white font-bold text-lg tracking-tight">SupplyShield</span>
        </div>

        {/* Auth links */}
        <nav className="flex items-center gap-2">
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg text-slate-300 hover:text-white text-sm font-medium transition-colors"
          >
            Se connecter
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition-colors"
          >
            Commencer gratuitement
          </Link>
        </nav>
      </div>
    </header>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section className="relative bg-slate-900 pt-16 overflow-hidden">
      {/* Halos décoratifs */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-sky-500/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 right-0 w-96 h-96 rounded-full bg-sky-600/5 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8 py-24 lg:py-32 grid lg:grid-cols-5 gap-16 items-center">
        {/* Colonne texte */}
        <div className="lg:col-span-3 space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-sky-500/30 bg-sky-500/10">
            <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-xs font-medium text-sky-400">Nouveau — Simulateur d'impact disponible</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-tight">
            Protégez votre Supply Chain{' '}
            <span className="text-sky-400">avant la prochaine crise</span>
          </h1>

          <p className="text-lg text-slate-400 leading-relaxed max-w-xl">
            SupplyShield identifie vos fournisseurs à risque, calcule leur score d'exposition
            et simule l'impact financier d'une rupture — automatiquement et sans Excel.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-base transition-colors shadow-lg shadow-sky-500/25"
            >
              Commencer l'essai gratuit
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/15 text-slate-300 hover:text-white hover:bg-white/5 font-medium text-base transition-colors"
            >
              Déjà un compte
            </Link>
          </div>

          {/* Badges de confiance */}
          <div className="flex flex-wrap items-center gap-5 pt-2">
            {[
              'Démarrage en 5 minutes',
              'Sans carte bancaire',
              'RGPD conforme',
            ].map((label) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-slate-500">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-sky-500">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Colonne mock UI */}
        <div className="lg:col-span-2">
          <MockRiskDashboard />
        </div>
      </div>
    </section>
  )
}

function MockRiskDashboard() {
  const suppliers = [
    { flag: '🇨🇳', name: 'Shenzhen Tech Supply', category: 'Électronique', score: 82, level: 'high' as const },
    { flag: '🇮🇳', name: 'Mumbai Textiles Ltd', category: 'Textile', score: 56, level: 'medium' as const },
    { flag: '🇩🇪', name: 'Münchener Präzision', category: 'Mécanique', score: 23, level: 'low' as const },
  ]

  const LEVEL = {
    high:   { bar: 'bg-red-500',   badge: 'bg-red-500/20 text-red-400',    label: 'Risque élevé'   },
    medium: { bar: 'bg-amber-500', badge: 'bg-amber-500/20 text-amber-400', label: 'Risque modéré'  },
    low:    { bar: 'bg-green-500', badge: 'bg-green-500/20 text-green-400', label: 'Risque faible'  },
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm shadow-2xl overflow-hidden">
      {/* Barre de titre fenêtre */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/3">
        <p className="text-xs font-semibold text-white/60 uppercase tracking-widest">Scores de risque</p>
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-red-400/70" />
          <span className="size-2.5 rounded-full bg-amber-400/70" />
          <span className="size-2.5 rounded-full bg-green-400/70" />
        </div>
      </div>

      <div className="p-4 space-y-3">
        {suppliers.map((s, i) => (
          <div key={i} className="rounded-xl border border-white/8 bg-white/5 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-xl leading-none shrink-0">{s.flag}</span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white/90 truncate">{s.name}</p>
                  <p className="text-xs text-white/40">{s.category}</p>
                </div>
              </div>
              <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${LEVEL[s.level].badge}`}>
                {s.score}/100
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${LEVEL[s.level].bar}`}
                style={{ width: `${s.score}%` }}
              />
            </div>
            <p className="text-xs text-white/40">{LEVEL[s.level].label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Le Problème ──────────────────────────────────────────────────────────────

function Problem() {
  const pains = [
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-amber-600">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ),
      title: 'Des dépendances invisibles',
      body: "Vous ignorez lequel de vos fournisseurs concentre 80 % de votre risque opérationnel. Sans score automatique, la criticité est une intuition, pas une mesure.",
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-red-600">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      ),
      title: 'Les crises ne préviennent pas',
      body: "Conflits géopolitiques, catastrophes naturelles, faillites soudaines : les PME découvrent la rupture en même temps que leurs clients. Il est alors trop tard.",
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-slate-600">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      ),
      title: 'Excel ne peut pas anticiper',
      body: "Les tableurs manuels ne calculent pas de score de risque, n'alertent pas et ne simulent pas de scénarios de crise. Ils décrivent le passé, pas l'avenir.",
    },
  ]

  return (
    <section className="bg-slate-50 py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* En-tête */}
        <div className="max-w-2xl mb-16">
          <p className="text-xs font-semibold text-sky-600 uppercase tracking-widest mb-3">
            Le problème
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Votre supply chain est plus fragile qu'il n'y paraît
          </h2>
          <p className="mt-4 text-lg text-slate-500 leading-relaxed">
            Les PME industrielles gèrent en moyenne 40 à 200 fournisseurs avec des outils conçus
            pour l'administratif, pas pour la résilience opérationnelle.
          </p>
        </div>

        {/* Cards */}
        <div className="grid sm:grid-cols-3 gap-6">
          {pains.map((p) => (
            <div
              key={p.title}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-7 space-y-4"
            >
              <div className="size-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                {p.icon}
              </div>
              <h3 className="text-base font-semibold text-slate-900">{p.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Fonctionnalités ──────────────────────────────────────────────────────────

function Features() {
  const modules = [
    {
      number: '01',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-sky-600">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          <line x1="9" y1="12" x2="15" y2="12" />
          <line x1="9" y1="16" x2="15" y2="16" />
        </svg>
      ),
      title: 'Annuaire fournisseurs',
      description:
        'Centralisez tous vos fournisseurs en un seul endroit avec leurs informations logistiques et contractuelles.',
      bullets: [
        'Nom, pays, catégorie, criticité déclarée',
        'Délais de livraison et incoterms',
        'Budget annuel et contacts opérationnels',
      ],
    },
    {
      number: '02',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-sky-600">
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
      title: 'Scores de risque',
      description:
        "Notre algorithme pondéré calcule automatiquement l'exposition de chaque fournisseur selon 4 dimensions.",
      bullets: [
        'Risque géographique et politique (35 %)',
        'Dépendance et concentration (50 %)',
        'Classement du plus exposé au plus sûr',
      ],
    },
    {
      number: '03',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-sky-600">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
      title: "Simulateur d'impact",
      description:
        "Projetez en quelques secondes le coût financier et opérationnel d'un retard ou d'une défaillance fournisseur.",
      bullets: [
        'Simulation de 1 à 365 jours de retard',
        "CA à risque, coût de mitigation estimé",
        'Historique de toutes vos simulations',
      ],
    },
  ]

  return (
    <section className="bg-white py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* En-tête */}
        <div className="max-w-2xl mb-16">
          <p className="text-xs font-semibold text-sky-600 uppercase tracking-widest mb-3">
            Fonctionnalités
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Tout ce dont vous avez besoin pour anticiper
          </h2>
          <p className="mt-4 text-lg text-slate-500 leading-relaxed">
            Trois modules complémentaires pour passer d'une gestion réactive à une
            gestion proactive de vos risques fournisseurs.
          </p>
        </div>

        {/* Cards */}
        <div className="grid sm:grid-cols-3 gap-6">
          {modules.map((m) => (
            <div
              key={m.title}
              className="rounded-2xl border border-slate-100 p-7 space-y-5 hover:border-sky-200 hover:shadow-md hover:shadow-sky-500/5 transition-all duration-200 group"
            >
              <div className="flex items-start justify-between">
                <div className="size-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center group-hover:bg-sky-100 transition-colors">
                  {m.icon}
                </div>
                <span className="text-3xl font-bold text-slate-100 tabular-nums group-hover:text-sky-100 transition-colors">
                  {m.number}
                </span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 mb-2">{m.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{m.description}</p>
              </div>
              <ul className="space-y-2">
                {m.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-slate-600">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-sky-500 shrink-0 mt-0.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* CTA centré */}
        <div className="mt-14 text-center">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-base transition-colors shadow-lg"
          >
            Démarrer gratuitement
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
          <p className="mt-3 text-sm text-slate-400">Sans carte bancaire · Annulable à tout moment</p>
        </div>
      </div>
    </section>
  )
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function SiteFooter() {
  return (
    <footer className="bg-slate-900 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-md bg-sky-500 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span className="text-white font-semibold text-sm tracking-tight">SupplyShield</span>
        </div>

        {/* Liens */}
        <div className="flex items-center gap-6">
          <Link href="/login" className="text-slate-500 hover:text-slate-300 text-sm transition-colors">
            Connexion
          </Link>
          <Link href="/register" className="text-slate-500 hover:text-slate-300 text-sm transition-colors">
            Inscription
          </Link>
        </div>

        {/* Copyright */}
        <p className="text-slate-600 text-xs">
          © {new Date().getFullYear()} SupplyShield. Tous droits réservés.
        </p>
      </div>
    </footer>
  )
}
