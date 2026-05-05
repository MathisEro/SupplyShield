# SupplyShield — Architecture du MVP

## Vue d'ensemble

SupplyShield est un SaaS B2B de gestion des risques logistiques destiné aux PME. Le MVP couvre trois fonctionnalités principales :

1. **Annuaire des fournisseurs** — inventaire structuré des fournisseurs avec leurs métadonnées logistiques.
2. **Score de risque** — calcul automatique d'un score de risque géographique et de dépendance par fournisseur et par catégorie.
3. **Simulateur d'impact** — projection de l'impact financier et opérationnel en cas de retard ou de défaillance d'un fournisseur.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Frontend / BFF | Next.js 15 (App Router) |
| Styles | Tailwind CSS v4 |
| Backend / Auth / DB | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| ORM / Validation | Zod (validation) + Supabase JS client |
| Déploiement | Vercel (frontend) + Supabase Cloud (backend) |

---

## Modèles de données (PostgreSQL / Supabase)

### Conventions générales

- Toutes les tables ont `id uuid DEFAULT gen_random_uuid() PRIMARY KEY`.
- `created_at timestamptz DEFAULT now()` et `updated_at timestamptz DEFAULT now()` sur chaque table.
- Row Level Security (RLS) activée sur toutes les tables. Chaque ligne appartient à une `organization`.
- Les timestamps sont toujours stockés en UTC.

---

### Table `organizations`

Représente une entreprise cliente (tenant).

```sql
CREATE TABLE organizations (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name        text NOT NULL,
  slug        text UNIQUE NOT NULL,          -- identifiant URL-safe
  plan        text NOT NULL DEFAULT 'free',  -- 'free' | 'pro' | 'enterprise'
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);
```

---

### Table `profiles`

Étend `auth.users` de Supabase avec des données applicatives.

```sql
CREATE TABLE profiles (
  id              uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role            text NOT NULL DEFAULT 'member',  -- 'owner' | 'admin' | 'member'
  full_name       text,
  avatar_url      text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
```

---

### Table `suppliers`

Cœur de l'annuaire. Un fournisseur appartient à une organisation.

```sql
CREATE TABLE suppliers (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  legal_name      text,
  country_code    char(2) NOT NULL,           -- ISO 3166-1 alpha-2 (ex: 'CN', 'DE')
  region          text,                       -- région / province libre
  city            text,
  website         text,
  contact_email   text,
  contact_phone   text,
  category        text NOT NULL,              -- ex: 'électronique', 'textile', 'matières premières'
  criticality     text NOT NULL DEFAULT 'medium', -- 'low' | 'medium' | 'high' | 'critical'
  status          text NOT NULL DEFAULT 'active',  -- 'active' | 'inactive' | 'under_review'
  notes           text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_suppliers_org ON suppliers(organization_id);
CREATE INDEX idx_suppliers_country ON suppliers(country_code);
CREATE INDEX idx_suppliers_category ON suppliers(category);
```

---

### Table `supplier_contracts`

Informations contractuelles et logistiques liées à un fournisseur.

```sql
CREATE TABLE supplier_contracts (
  id                  uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id         uuid NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  organization_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  annual_spend_eur    numeric(14, 2),          -- montant annuel en euros
  currency            char(3) DEFAULT 'EUR',   -- ISO 4217
  lead_time_days      integer,                 -- délai de livraison standard (jours)
  payment_terms_days  integer,                 -- délai de paiement (jours)
  contract_start      date,
  contract_end        date,
  incoterm            text,                    -- ex: 'FOB', 'CIF', 'DAP'
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);
```

---

### Table `risk_scores`

Score de risque calculé (ou recalculé) pour chaque fournisseur. Historisé (un enregistrement par calcul).

```sql
CREATE TABLE risk_scores (
  id                    uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id           uuid NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  organization_id       uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  computed_at           timestamptz DEFAULT now(),

  -- Dimensions du score (0–100, 100 = risque maximal)
  geo_risk_score        smallint NOT NULL CHECK (geo_risk_score BETWEEN 0 AND 100),
  dependency_score      smallint NOT NULL CHECK (dependency_score BETWEEN 0 AND 100),
  concentration_score   smallint NOT NULL CHECK (concentration_score BETWEEN 0 AND 100),
  financial_risk_score  smallint NOT NULL CHECK (financial_risk_score BETWEEN 0 AND 100),

  -- Score global pondéré
  overall_score         smallint NOT NULL CHECK (overall_score BETWEEN 0 AND 100),

  -- Détail de la pondération appliquée
  weights               jsonb NOT NULL DEFAULT '{}',

  -- Snapshot des données ayant servi au calcul (pour audit)
  input_snapshot        jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_risk_scores_supplier ON risk_scores(supplier_id, computed_at DESC);
```

**Formule du score global (MVP) :**

```
overall_score = ROUND(
  geo_risk_score        * 0.35 +
  dependency_score      * 0.30 +
  concentration_score   * 0.20 +
  financial_risk_score  * 0.15
)
```

**Détail de chaque dimension :**

| Dimension | Signification | Facteurs d'entrée |
|---|---|---|
| `geo_risk_score` | Risque lié au pays/région d'origine | Indice de stabilité politique, risque de catastrophe naturelle, qualité infrastructures portuaires |
| `dependency_score` | Dépendance envers ce fournisseur unique | Part du fournisseur dans le spend total de la catégorie, existence d'alternatives |
| `concentration_score` | Concentration géographique de la catégorie | Nombre de fournisseurs de la même catégorie dans le même pays |
| `financial_risk_score` | Risque financier du fournisseur | Lead time, criticality déclarée, montant annuel |

---

### Table `geo_risk_reference`

Table de référence statique des indices de risque par pays. Alimentée manuellement ou via un script d'import.

```sql
CREATE TABLE geo_risk_reference (
  country_code          char(2) PRIMARY KEY,   -- ISO 3166-1 alpha-2
  country_name          text NOT NULL,
  political_stability   smallint NOT NULL CHECK (political_stability BETWEEN 0 AND 100),
  natural_disaster_risk smallint NOT NULL CHECK (natural_disaster_risk BETWEEN 0 AND 100),
  infrastructure_score  smallint NOT NULL CHECK (infrastructure_score BETWEEN 0 AND 100),
  composite_geo_score   smallint NOT NULL,     -- calculé à l'import
  source                text,                  -- ex: 'World Bank 2024'
  last_updated          date
);
```

---

### Table `impact_simulations`

Chaque simulation d'impact sauvegardée par l'utilisateur.

```sql
CREATE TABLE impact_simulations (
  id                    uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id       uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by            uuid NOT NULL REFERENCES profiles(id),
  name                  text NOT NULL,           -- nom donné à la simulation

  -- Paramètres d'entrée
  supplier_id           uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  delay_days            integer NOT NULL,         -- durée du retard simulé (jours)
  affected_categories   text[] NOT NULL DEFAULT '{}',

  -- Résultats calculés
  revenue_at_risk_eur   numeric(14, 2),
  stockout_probability  numeric(5, 2),           -- % 0–100
  mitigation_cost_eur   numeric(14, 2),
  recovery_time_days    integer,

  -- Scénarios alternatifs (JSON libre pour le MVP)
  scenarios             jsonb NOT NULL DEFAULT '[]',

  created_at            timestamptz DEFAULT now()
);

CREATE INDEX idx_simulations_org ON impact_simulations(organization_id, created_at DESC);
```

---

## Architecture applicative (Next.js App Router)

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Shell principal avec sidebar
│   │   ├── page.tsx                # Dashboard (vue synthèse risques)
│   │   ├── suppliers/
│   │   │   ├── page.tsx            # Liste des fournisseurs
│   │   │   ├── new/
│   │   │   │   └── page.tsx        # Formulaire d'ajout
│   │   │   └── [id]/
│   │   │       ├── page.tsx        # Fiche fournisseur
│   │   │       └── edit/
│   │   │           └── page.tsx
│   │   ├── risk/
│   │   │   └── page.tsx            # Tableau de bord des scores de risque
│   │   └── simulator/
│   │       └── page.tsx            # Simulateur d'impact
│   └── api/
│       ├── suppliers/
│       │   └── route.ts
│       ├── risk/
│       │   └── compute/
│       │       └── route.ts        # Endpoint de calcul du score
│       └── simulator/
│           └── route.ts
├── components/
│   ├── ui/                         # Composants génériques (Button, Input, Badge, Card…)
│   ├── suppliers/                  # Composants métier fournisseurs
│   ├── risk/                       # Composants métier risque
│   └── simulator/                  # Composants métier simulateur
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Client browser (createBrowserClient)
│   │   └── server.ts               # Client server (createServerClient)
│   ├── risk/
│   │   └── calculator.ts           # Logique de calcul des scores
│   └── simulator/
│       └── engine.ts               # Logique de simulation d'impact
└── types/
    └── database.ts                 # Types générés depuis le schéma Supabase
```

---

## Sécurité — Row Level Security (RLS)

Toutes les tables appliquent des politiques RLS basées sur `organization_id`.

**Politique type (lecture) :**
```sql
CREATE POLICY "org_isolation_select"
ON suppliers FOR SELECT
USING (
  organization_id = (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
);
```

**Politique type (écriture) :**
```sql
CREATE POLICY "org_isolation_insert"
ON suppliers FOR INSERT
WITH CHECK (
  organization_id = (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  )
);
```

Les mêmes politiques s'appliquent sur `supplier_contracts`, `risk_scores`, `impact_simulations`.

La table `geo_risk_reference` est en lecture seule pour tous les utilisateurs authentifiés.

---

## Flux fonctionnels principaux

### 1. Ajout d'un fournisseur

```
Client → POST /api/suppliers
  → Validation Zod du payload
  → Insertion dans suppliers (RLS garantit l'isolation)
  → Déclenchement du calcul de score (appel à /api/risk/compute)
  → Réponse avec le fournisseur créé + son risk_score initial
```

### 2. Calcul du score de risque

```
/api/risk/compute?supplier_id=<id>
  → Lecture du fournisseur + contrat + geo_risk_reference
  → Calcul des 4 dimensions par calculator.ts
  → Application de la pondération → overall_score
  → INSERT dans risk_scores (snapshot JSON des inputs)
  → Retourne le score
```

### 3. Simulation d'impact

```
Client → Formulaire simulateur (supplier, delay_days, catégories)
  → Appel POST /api/simulator
  → engine.ts : calcul revenue_at_risk, stockout_probability, recovery_time
  → INSERT dans impact_simulations
  → Affichage des résultats + comparaison scénarios
```

**Formules MVP du simulateur :**

```
revenue_at_risk_eur     = annual_spend * (delay_days / 365) * (dependency_score / 100)
stockout_probability    = MIN(100, (delay_days / lead_time_days) * 80)
mitigation_cost_eur     = revenue_at_risk * 0.15   (coût estimé sourcing alternatif)
recovery_time_days      = delay_days * 1.3          (facteur de résilience empirique MVP)
```

---

## Roadmap post-MVP (hors scope V1)

- Intégration d'API tierces pour enrichir `geo_risk_reference` (ex: World Bank API, GDACS).
- Alertes automatiques (Supabase Realtime + emails) si un score dépasse un seuil.
- Import CSV en masse de fournisseurs.
- Module de cartographie des risques (heatmap mondiale).
- Facturation (Stripe) et gestion des plans tarifaires.
