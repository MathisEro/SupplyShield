'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { login } from '../actions'

const ShieldIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="white"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-4"
  >
    <path d="M12 2 4 6v6c0 5.25 3.58 10.15 8 11 4.42-.85 8-5.75 8-11V6l-8-4Z" />
  </svg>
)

const SpinnerIcon = () => (
  <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

const AlertIcon = () => (
  <svg className="size-4 shrink-0 mt-px" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
)

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, { error: null })

  return (
    <div className="w-full max-w-sm">
      {/* Logo — visible sur mobile uniquement */}
      <div className="lg:hidden mb-8 flex items-center gap-2.5">
        <div className="size-8 rounded-lg bg-sky-500 flex items-center justify-center">
          <ShieldIcon />
        </div>
        <span className="text-slate-900 font-semibold text-base">SupplyShield</span>
      </div>

      {/* En-tête */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Connexion
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Bienvenue. Accédez à votre espace SupplyShield.
        </p>
      </div>

      {/* Bandeau d'erreur */}
      {state.error && (
        <div className="mb-5 flex items-start gap-2.5 px-4 py-3 rounded-lg bg-red-50 border border-red-100 text-red-700">
          <AlertIcon />
          <p className="text-sm leading-snug">{state.error}</p>
        </div>
      )}

      {/* Formulaire */}
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Adresse e-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="vous@entreprise.com"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-[border-color,box-shadow]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Mot de passe
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-[border-color,box-shadow]"
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending ? (
            <>
              <SpinnerIcon />
              Connexion en cours…
            </>
          ) : (
            'Se connecter'
          )}
        </button>
      </form>

      {/* Lien inscription */}
      <p className="mt-7 text-center text-sm text-slate-500">
        Pas encore de compte ?{' '}
        <Link
          href="/register"
          className="text-sky-600 hover:text-sky-700 font-medium transition-colors"
        >
          Créer un compte
        </Link>
      </p>
    </div>
  )
}
