'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type SupplierActionResult = { error: string | null; success: boolean }

const SupplierSchema = z.object({
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères.'),
  category: z.string().min(1, 'La catégorie est requise.'),
  country_code: z.string().length(2, 'Sélectionnez un pays.'),
  criticality: z.enum(['low', 'medium', 'high', 'critical'], {
    error: 'Sélectionnez une criticité.',
  }),
  lead_time_days: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : val),
    z.coerce.number().int().positive('Le délai doit être un entier positif.').optional()
  ),
})

export async function createSupplier(
  _: SupplierActionResult,
  formData: FormData
): Promise<SupplierActionResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Non authentifié.', success: false }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return {
      error: "Aucune organisation trouvée. Déconnectez-vous et reconnectez-vous avec un nouveau compte.",
      success: false,
    }
  }

  const parsed = SupplierSchema.safeParse({
    name: formData.get('name'),
    category: formData.get('category'),
    country_code: formData.get('country_code'),
    criticality: formData.get('criticality'),
    lead_time_days: formData.get('lead_time_days'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, success: false }
  }

  const { lead_time_days, ...supplierFields } = parsed.data

  const { data: supplier, error: insertError } = await supabase
    .from('suppliers')
    .insert({ ...supplierFields, organization_id: profile.organization_id })
    .select('id')
    .single()

  if (insertError) {
    return { error: insertError.message, success: false }
  }

  if (typeof lead_time_days === 'number') {
    await supabase.from('supplier_contracts').insert({
      supplier_id: supplier.id,
      organization_id: profile.organization_id,
      lead_time_days,
    })
  }

  revalidatePath('/dashboard/suppliers')
  return { error: null, success: true }
}
