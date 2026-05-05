-- =============================================================================
-- SupplyShield — Migration initiale
-- Crée les tables, index, fonctions, triggers et politiques RLS du MVP.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- gen_random_uuid() sur PG < 13

-- ---------------------------------------------------------------------------
-- Fonction utilitaire : mise à jour automatique de updated_at
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- TABLE : organizations
-- Tenant de base. Chaque client est une organisation.
-- =============================================================================

CREATE TABLE public.organizations (
  id          uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  name        text        NOT NULL,
  slug        text        UNIQUE NOT NULL,
  plan        text        NOT NULL DEFAULT 'free'
                          CHECK (plan IN ('free', 'pro', 'enterprise')),
  created_at  timestamptz DEFAULT now() NOT NULL,
  updated_at  timestamptz DEFAULT now() NOT NULL
);

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- TABLE : profiles
-- Extension de auth.users. Créé automatiquement à l'inscription via trigger.
-- =============================================================================

CREATE TABLE public.profiles (
  id              uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  role            text        NOT NULL DEFAULT 'member'
                              CHECK (role IN ('owner', 'admin', 'member')),
  full_name       text,
  avatar_url      text,
  created_at      timestamptz DEFAULT now() NOT NULL,
  updated_at      timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX idx_profiles_org ON public.profiles(organization_id);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- Fonction d'aide RLS : retourne l'organization_id de l'utilisateur courant
-- Définie ici, après profiles, car LANGUAGE sql valide les tables référencées
-- à la création. SECURITY DEFINER évite une sous-requête dans chaque politique.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid();
$$;

-- =============================================================================
-- TABLE : suppliers
-- Annuaire des fournisseurs. Unité centrale du MVP.
-- =============================================================================

CREATE TABLE public.suppliers (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name            text        NOT NULL,
  legal_name      text,
  country_code    char(2)     NOT NULL,
  region          text,
  city            text,
  website         text,
  contact_email   text,
  contact_phone   text,
  category        text        NOT NULL,
  criticality     text        NOT NULL DEFAULT 'medium'
                              CHECK (criticality IN ('low', 'medium', 'high', 'critical')),
  status          text        NOT NULL DEFAULT 'active'
                              CHECK (status IN ('active', 'inactive', 'under_review')),
  notes           text,
  created_at      timestamptz DEFAULT now() NOT NULL,
  updated_at      timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX idx_suppliers_org      ON public.suppliers(organization_id);
CREATE INDEX idx_suppliers_country  ON public.suppliers(country_code);
CREATE INDEX idx_suppliers_category ON public.suppliers(category);
CREATE INDEX idx_suppliers_status   ON public.suppliers(status);

CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- TABLE : supplier_contracts
-- Données contractuelles et logistiques d'un fournisseur.
-- =============================================================================

CREATE TABLE public.supplier_contracts (
  id                  uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id         uuid        NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  organization_id     uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  annual_spend_eur    numeric(14, 2),
  currency            char(3)     NOT NULL DEFAULT 'EUR',
  lead_time_days      integer     CHECK (lead_time_days > 0),
  payment_terms_days  integer     CHECK (payment_terms_days >= 0),
  contract_start      date,
  contract_end        date,
  incoterm            text,
  created_at          timestamptz DEFAULT now() NOT NULL,
  updated_at          timestamptz DEFAULT now() NOT NULL,

  CONSTRAINT chk_contract_dates CHECK (
    contract_end IS NULL OR contract_start IS NULL OR contract_end >= contract_start
  )
);

CREATE INDEX idx_contracts_supplier ON public.supplier_contracts(supplier_id);
CREATE INDEX idx_contracts_org      ON public.supplier_contracts(organization_id);

CREATE TRIGGER trg_contracts_updated_at
  BEFORE UPDATE ON public.supplier_contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- TABLE : geo_risk_reference
-- Référentiel statique des indices de risque par pays.
-- Alimenté via script d'import. Lecture seule pour les utilisateurs.
-- =============================================================================

CREATE TABLE public.geo_risk_reference (
  country_code          char(2)     PRIMARY KEY,
  country_name          text        NOT NULL,
  political_stability   smallint    NOT NULL CHECK (political_stability   BETWEEN 0 AND 100),
  natural_disaster_risk smallint    NOT NULL CHECK (natural_disaster_risk BETWEEN 0 AND 100),
  infrastructure_score  smallint    NOT NULL CHECK (infrastructure_score  BETWEEN 0 AND 100),
  -- Score composite = ROUND(political_stability*0.4 + natural_disaster_risk*0.35 + (100-infrastructure_score)*0.25)
  composite_geo_score   smallint    NOT NULL CHECK (composite_geo_score   BETWEEN 0 AND 100),
  source                text,
  last_updated          date
);

-- ---------------------------------------------------------------------------
-- Données initiales geo_risk_reference (sources : World Bank / GDACS 2024)
-- Score composite : instabilité politique 40%, risque naturel 35%, infra 25%
-- Note : infrastructure_score est inversé (100 = très bonne infra = moins de risque)
-- ---------------------------------------------------------------------------

INSERT INTO public.geo_risk_reference
  (country_code, country_name, political_stability, natural_disaster_risk, infrastructure_score, composite_geo_score, source, last_updated)
VALUES
  -- Europe occidentale — risque faible
  ('DE', 'Allemagne',        10, 15, 90, ROUND(10*0.4 + 15*0.35 + (100-90)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('FR', 'France',           18, 20, 85, ROUND(18*0.4 + 20*0.35 + (100-85)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('IT', 'Italie',           25, 35, 78, ROUND(25*0.4 + 35*0.35 + (100-78)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('ES', 'Espagne',          22, 25, 82, ROUND(22*0.4 + 25*0.35 + (100-82)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('NL', 'Pays-Bas',         10, 20, 92, ROUND(10*0.4 + 20*0.35 + (100-92)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('PL', 'Pologne',          30, 18, 72, ROUND(30*0.4 + 18*0.35 + (100-72)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  -- Asie — risque variable
  ('CN', 'Chine',            45, 50, 75, ROUND(45*0.4 + 50*0.35 + (100-75)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('JP', 'Japon',            15, 70, 92, ROUND(15*0.4 + 70*0.35 + (100-92)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('IN', 'Inde',             40, 45, 60, ROUND(40*0.4 + 45*0.35 + (100-60)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('KR', 'Corée du Sud',     30, 30, 88, ROUND(30*0.4 + 30*0.35 + (100-88)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('VN', 'Vietnam',          35, 55, 58, ROUND(35*0.4 + 55*0.35 + (100-58)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('TH', 'Thaïlande',        40, 50, 65, ROUND(40*0.4 + 50*0.35 + (100-65)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('TW', 'Taïwan',           40, 60, 85, ROUND(40*0.4 + 60*0.35 + (100-85)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  -- Moyen-Orient
  ('TR', 'Turquie',          55, 40, 68, ROUND(55*0.4 + 40*0.35 + (100-68)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('SA', 'Arabie Saoudite',  38, 20, 80, ROUND(38*0.4 + 20*0.35 + (100-80)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  -- Afrique
  ('MA', 'Maroc',            38, 25, 60, ROUND(38*0.4 + 25*0.35 + (100-60)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('NG', 'Nigeria',          72, 35, 38, ROUND(72*0.4 + 35*0.35 + (100-38)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('ZA', 'Afrique du Sud',   48, 30, 62, ROUND(48*0.4 + 30*0.35 + (100-62)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  -- Amérique
  ('US', 'États-Unis',       30, 35, 90, ROUND(30*0.4 + 35*0.35 + (100-90)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('MX', 'Mexique',          55, 45, 62, ROUND(55*0.4 + 45*0.35 + (100-62)*0.25)::smallint, 'World Bank 2024', '2024-01-01'),
  ('BR', 'Brésil',           45, 40, 60, ROUND(45*0.4 + 40*0.35 + (100-60)*0.25)::smallint, 'World Bank 2024', '2024-01-01');

-- =============================================================================
-- TABLE : risk_scores
-- Scores de risque calculés pour chaque fournisseur. Historisés.
-- =============================================================================

CREATE TABLE public.risk_scores (
  id                    uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id           uuid        NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  organization_id       uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  computed_at           timestamptz DEFAULT now() NOT NULL,

  -- Dimensions (0 = aucun risque, 100 = risque maximal)
  geo_risk_score        smallint    NOT NULL CHECK (geo_risk_score        BETWEEN 0 AND 100),
  dependency_score      smallint    NOT NULL CHECK (dependency_score      BETWEEN 0 AND 100),
  concentration_score   smallint    NOT NULL CHECK (concentration_score   BETWEEN 0 AND 100),
  financial_risk_score  smallint    NOT NULL CHECK (financial_risk_score  BETWEEN 0 AND 100),

  -- Score global pondéré : geo*0.35 + dep*0.30 + conc*0.20 + fin*0.15
  overall_score         smallint    NOT NULL CHECK (overall_score         BETWEEN 0 AND 100),

  -- Pondérations appliquées (permet de changer les poids par org à terme)
  weights               jsonb       NOT NULL DEFAULT '{"geo":0.35,"dependency":0.30,"concentration":0.20,"financial":0.15}',

  -- Snapshot des données sources pour audit
  input_snapshot        jsonb       NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_risk_scores_supplier    ON public.risk_scores(supplier_id, computed_at DESC);
CREATE INDEX idx_risk_scores_org         ON public.risk_scores(organization_id);
CREATE INDEX idx_risk_scores_overall     ON public.risk_scores(overall_score DESC);

-- =============================================================================
-- TABLE : impact_simulations
-- Résultats des simulations d'impact de retard ou de défaillance fournisseur.
-- =============================================================================

CREATE TABLE public.impact_simulations (
  id                    uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id       uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by            uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name                  text        NOT NULL,

  -- Paramètres d'entrée
  supplier_id           uuid        REFERENCES public.suppliers(id) ON DELETE SET NULL,
  delay_days            integer     NOT NULL CHECK (delay_days > 0),
  affected_categories   text[]      NOT NULL DEFAULT '{}',

  -- Résultats calculés
  revenue_at_risk_eur   numeric(14, 2),
  stockout_probability  numeric(5, 2)  CHECK (stockout_probability BETWEEN 0 AND 100),
  mitigation_cost_eur   numeric(14, 2),
  recovery_time_days    integer,

  -- Scénarios alternatifs comparatifs (JSON libre pour le MVP)
  scenarios             jsonb       NOT NULL DEFAULT '[]',

  created_at            timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX idx_simulations_org     ON public.impact_simulations(organization_id, created_at DESC);
CREATE INDEX idx_simulations_creator ON public.impact_simulations(created_by);

-- =============================================================================
-- ROW LEVEL SECURITY
-- Chaque table est isolée par organization_id.
-- La fonction get_user_organization_id() est utilisée pour la performance.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- organizations : lecture seule de sa propre organisation
-- ---------------------------------------------------------------------------

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "organizations_select_own"
  ON public.organizations FOR SELECT
  USING (id = get_user_organization_id());

-- ---------------------------------------------------------------------------
-- profiles : accès limité aux membres de la même organisation
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_same_org"
  ON public.profiles FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ---------------------------------------------------------------------------
-- suppliers
-- ---------------------------------------------------------------------------

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "suppliers_select"
  ON public.suppliers FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "suppliers_insert"
  ON public.suppliers FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "suppliers_update"
  ON public.suppliers FOR UPDATE
  USING (organization_id = get_user_organization_id())
  WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "suppliers_delete"
  ON public.suppliers FOR DELETE
  USING (organization_id = get_user_organization_id());

-- ---------------------------------------------------------------------------
-- supplier_contracts
-- ---------------------------------------------------------------------------

ALTER TABLE public.supplier_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contracts_select"
  ON public.supplier_contracts FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "contracts_insert"
  ON public.supplier_contracts FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "contracts_update"
  ON public.supplier_contracts FOR UPDATE
  USING (organization_id = get_user_organization_id())
  WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "contracts_delete"
  ON public.supplier_contracts FOR DELETE
  USING (organization_id = get_user_organization_id());

-- ---------------------------------------------------------------------------
-- geo_risk_reference : lecture publique pour tout utilisateur authentifié
-- ---------------------------------------------------------------------------

ALTER TABLE public.geo_risk_reference ENABLE ROW LEVEL SECURITY;

CREATE POLICY "geo_risk_select_authenticated"
  ON public.geo_risk_reference FOR SELECT
  TO authenticated
  USING (true);

-- ---------------------------------------------------------------------------
-- risk_scores
-- ---------------------------------------------------------------------------

ALTER TABLE public.risk_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "risk_scores_select"
  ON public.risk_scores FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "risk_scores_insert"
  ON public.risk_scores FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

-- Les scores ne se modifient pas : on insère une nouvelle version historisée.
-- Pas de politique UPDATE ni DELETE volontairement.

-- ---------------------------------------------------------------------------
-- impact_simulations
-- ---------------------------------------------------------------------------

ALTER TABLE public.impact_simulations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "simulations_select"
  ON public.impact_simulations FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "simulations_insert"
  ON public.impact_simulations FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY "simulations_delete"
  ON public.impact_simulations FOR DELETE
  USING (organization_id = get_user_organization_id());

-- =============================================================================
-- FIN DE LA MIGRATION
-- =============================================================================
