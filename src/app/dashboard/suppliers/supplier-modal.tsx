'use client'

import { useActionState, useEffect, useState } from 'react'
import { createSupplier, type SupplierActionResult } from './actions'

type Country = { country_code: string; country_name: string }

type Props = { countries: Country[] }

const CRITICALITIES = [
  { value: 'low', label: 'Faible', cls: 'bg-green-50 border-green-200 text-green-700 peer-checked:bg-green-100 peer-checked:border-green-500' },
  { value: 'medium', label: 'Moyen', cls: 'bg-amber-50 border-amber-200 text-amber-700 peer-checked:bg-amber-100 peer-checked:border-amber-500' },
  { value: 'high', label: 'Élevé', cls: 'bg-red-50 border-red-200 text-red-700 peer-checked:bg-red-100 peer-checked:border-red-500' },
  { value: 'critical', label: 'Critique', cls: 'bg-purple-50 border-purple-200 text-purple-700 peer-checked:bg-purple-100 peer-checked:border-purple-500' },
] as const

const INITIAL: SupplierActionResult = { error: null, success: false }

const inputCls =
  'w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-[border-color,box-shadow]'

function SupplierForm({
  countries,
  onClose,
}: {
  countries: Country[]
  onClose: () => void
}) {
  const [state, formAction, pending] = useActionState(createSupplier, INITIAL)

  useEffect(() => {
    if (state.success) onClose()
  }, [state.success, onClose])

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-red-50 border border-red-100 text-red-700">
          <svg className="size-4 shrink-0 mt-px" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p className="text-sm">{state.error}</p>
        </div>
      )}

      {/* Nom */}
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
          Nom du fournisseur <span className="text-red-500">*</span>
        </label>
        <input id="name" name="name" type="text" required placeholder="Ex : Shenzhen Electronics Co." className={inputCls} />
      </div>

      {/* Catégorie */}
      <div className="space-y-1.5">
        <label htmlFor="category" className="block text-sm font-medium text-slate-700">
          Catégorie <span className="text-red-500">*</span>
        </label>
        <input id="category" name="category" type="text" required placeholder="Ex : Électronique, Textile, Matières premières…" className={inputCls} />
      </div>

      {/* Pays */}
      <div className="space-y-1.5">
        <label htmlFor="country_code" className="block text-sm font-medium text-slate-700">
          Pays <span className="text-red-500">*</span>
        </label>
        <select id="country_code" name="country_code" required defaultValue="" className={inputCls}>
          <option value="" disabled>Sélectionner un pays…</option>
          {countries.map((c) => (
            <option key={c.country_code} value={c.country_code}>
              {c.country_name}
            </option>
          ))}
        </select>
      </div>

      {/* Criticité */}
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-slate-700">
          Criticité <span className="text-red-500">*</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          {CRITICALITIES.map((crit) => (
            <label key={crit.value} className="relative cursor-pointer">
              <input
                type="radio"
                name="criticality"
                value={crit.value}
                defaultChecked={crit.value === 'medium'}
                className="peer sr-only"
              />
              <div className={`px-3 py-2 rounded-lg border text-sm font-medium text-center transition-all select-none ${crit.cls}`}>
                {crit.label}
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Délai de livraison */}
      <div className="space-y-1.5">
        <label htmlFor="lead_time_days" className="block text-sm font-medium text-slate-700">
          Délai de livraison
          <span className="ml-1.5 text-xs font-normal text-slate-400">(jours, optionnel)</span>
        </label>
        <input
          id="lead_time_days"
          name="lead_time_days"
          type="number"
          min="1"
          step="1"
          placeholder="Ex : 14"
          className={inputCls}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending ? (
            <>
              <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Enregistrement…
            </>
          ) : (
            'Ajouter le fournisseur'
          )}
        </button>
      </div>
    </form>
  )
}

export const SupplierModal = ({ countries }: Props) => {
  const [isOpen, setIsOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const open = () => {
    setFormKey((k) => k + 1)
    setIsOpen(true)
  }
  const close = () => setIsOpen(false)

  return (
    <>
      {/* Bouton déclencheur */}
      <button
        onClick={open}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white text-sm font-medium transition-colors"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="size-4">
          <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Ajouter un fournisseur
      </button>

      {/* Overlay + panneau */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />

          {/* Panneau */}
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
            {/* En-tête */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Nouveau fournisseur
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Renseignez les informations principales
                </p>
              </div>
              <button
                onClick={close}
                className="size-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Corps scrollable */}
            <div className="overflow-y-auto px-6 py-5">
              <SupplierForm key={formKey} countries={countries} onClose={close} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
