-- =============================================================================
-- SupplyShield — Trigger d'initialisation utilisateur
-- À chaque nouvel utilisateur Supabase Auth, crée automatiquement :
--   1. une organisation (plan free)
--   2. un profil lié à cette organisation (rôle owner)
-- Sans ce trigger, get_user_organization_id() retourne NULL et tout le RLS échoue.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id uuid;
  base_slug  text;
  final_slug text;
  counter    integer := 0;
BEGIN
  -- Slug basé sur la partie locale de l'e-mail, caractères non alphanumériques → tirets
  base_slug := regexp_replace(
    lower(split_part(NEW.email, '@', 1)),
    '[^a-z0-9]+', '-', 'g'
  );
  base_slug := trim(both '-' from base_slug);

  -- Unicité du slug par incrémentation
  final_slug := base_slug;
  WHILE EXISTS (SELECT 1 FROM public.organizations WHERE slug = final_slug) LOOP
    counter    := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;

  -- Création de l'organisation
  INSERT INTO public.organizations (name, slug, plan)
  VALUES (
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      split_part(NEW.email, '@', 1)
    ),
    final_slug,
    'free'
  )
  RETURNING id INTO new_org_id;

  -- Création du profil
  INSERT INTO public.profiles (id, organization_id, role, full_name)
  VALUES (
    NEW.id,
    new_org_id,
    'owner',
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), '')
  );

  RETURN NEW;
END;
$$;

-- Trigger déclenché à chaque inscription
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
