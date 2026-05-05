@AGENTS.md

# CLAUDE.md — Constitution du projet SupplyShield

Ce fichier est la source de vérité pour toutes les décisions de style, de sécurité et d'architecture prises pendant le développement de SupplyShield. Il s'applique à chaque fichier du projet, sans exception.

---

## 1. Stack et versions

| Outil | Version cible |
|---|---|
| Next.js | 16.x (App Router uniquement) |
| React | 19.x |
| Tailwind CSS | v4.x |
| Supabase JS | @supabase/ssr + @supabase/supabase-js v2 |
| TypeScript | 5.x strict |
| Zod | 3.x |
| Node.js | 20.9 LTS minimum |

L'App Router de Next.js est la seule convention utilisée. Les Pages Router, `getServerSideProps` et `getStaticProps` sont interdits.

---

## 2. Changements de rupture Next.js 16 — règles absolues

Ces points diffèrent de Next.js 15 et doivent être respectés dans chaque fichier.

### 2.1 APIs de requête asynchrones

`cookies()`, `headers()`, `draftMode()`, `params` et `searchParams` sont tous des Promises. Toujours les `await`.

```ts
// CORRECT
const cookieStore = await cookies()
const { id } = await params

// INTERDIT
const cookieStore = cookies()          // erreur silencieuse en prod
const { id } = params                  // valeur undefined
```

### 2.2 Proxy (ex-Middleware)

Le fichier `middleware.ts` n'existe plus. Utiliser `proxy.ts` à la racine de `src/`, avec le runtime Node.js.

```ts
// src/proxy.ts
export { auth as default } from '@/lib/auth'
```

### 2.3 APIs de cache

- `revalidatePath()` et `revalidateTag()` sont inchangés.
- `unstable_cacheTag` / `unstable_cacheLife` → `cacheTag` / `cacheLife` (préfixe `unstable_` supprimé).
- Utiliser `refresh()` (importé de `next/cache`) pour rafraîchir le router client après mutation, à la place de `router.refresh()`.

### 2.4 Images

- `images.domains` est déprécié → utiliser `images.remotePatterns` dans `next.config.ts`.
- Les IPs locales sont bloquées par défaut dans `<Image>`. Ne pas contourner en production.

### 2.5 ESLint

Le format Flat Config est obligatoire (fichier `eslint.config.mjs`, déjà généré). Ne pas créer de `.eslintrc.*`.

---

## 3. TypeScript

- `strict: true` dans `tsconfig.json`. Aucune exception.
- Interdiction de `any`. Utiliser `unknown` et affiner avec des type guards ou Zod.
- Tous les types issus du schéma Supabase sont générés avec `supabase gen types typescript` et placés dans `src/types/database.ts`. Ne jamais écrire ces types à la main.
- Les types partagés entre client et serveur sont définis dans `src/types/`.
- Préférer `type` à `interface` sauf pour les contrats d'extension explicite.

---

## 4. Structure des fichiers

```
src/
├── app/                 # Routes Next.js (App Router)
│   ├── (auth)/          # Groupe de routes non authentifiées
│   ├── (dashboard)/     # Groupe de routes authentifiées
│   └── api/             # Route Handlers (lecture uniquement, mutations via Server Functions)
├── components/
│   ├── ui/              # Composants génériques sans logique métier
│   └── <feature>/       # Composants propres à une feature
├── lib/
│   ├── supabase/
│   │   ├── client.ts    # createBrowserClient (usage 'use client' uniquement)
│   │   └── server.ts    # createServerClient (Server Components, Server Functions)
│   ├── risk/
│   │   └── calculator.ts
│   └── simulator/
│       └── engine.ts
└── types/
    └── database.ts      # Généré par Supabase CLI — ne pas modifier manuellement
```

- Un fichier = une responsabilité. Pas de fichiers "utils" fourre-tout.
- Les Server Components sont la valeur par défaut. Ajouter `'use client'` uniquement lorsque c'est strictement nécessaire (interactivité, hooks navigateur).
- Les Server Functions (`'use server'`) sont préférées aux Route Handlers pour les mutations.
- Les Route Handlers (`src/app/api/`) sont réservés aux lectures et aux webhooks.

---

## 5. Sécurité

### 5.1 Authentification et autorisation

- L'authentification est entièrement gérée par Supabase Auth.
- Le client serveur Supabase (`createServerClient` de `@supabase/ssr`) est obligatoire dans les Server Components et Server Functions.
- **Ne jamais utiliser le client browser dans un Server Component ou une Server Function.**
- La session est vérifiée côté serveur avant toute opération sur la base de données. Toute Server Function doit commencer par vérifier la session.
- La clé `service_role` de Supabase n'est utilisée que dans des contextes de confiance totale (scripts de seed, migrations). Elle n'est jamais exposée côté client ni dans les Server Functions accessibles aux utilisateurs.

### 5.2 Row Level Security

- RLS est activée sur toutes les tables sans exception.
- Chaque mutation passe par le client Supabase avec la session utilisateur — RLS n'est jamais bypassé depuis le code applicatif.
- Les politiques RLS sont définies dans les migrations SQL, pas dans le code applicatif.

### 5.3 Validation des entrées

- Toute donnée venant de l'extérieur (FormData, query params, payloads API, params de route) est validée avec un schéma Zod avant traitement.
- Ne jamais faire confiance aux `params` ou `searchParams` sans validation Zod préalable (ils sont des Promises en Next.js 16 : toujours les `await` puis les valider).

### 5.4 Variables d'environnement

- Les variables côté client sont préfixées `NEXT_PUBLIC_` et ne contiennent **jamais** de secret.
- Les clés secrètes restent dans `.env.local`, jamais dans le code ni dans le dépôt.
- `.env.local` est dans `.gitignore`.
- `.env.example` (sans valeurs réelles) documente toutes les variables requises.

### 5.5 Protection contre les injections

- Toutes les requêtes Supabase utilisent le client JS avec paramètres liés. Les requêtes SQL brutes sont interdites sauf dans les fichiers de migration.
- Pas de `dangerouslySetInnerHTML` sans assainissement explicite.
- Les redirections après Server Function n'interpolent jamais de données utilisateur dans l'URL sans validation Zod préalable.

---

## 6. Style et conventions de code

### 6.1 Nommage

| Élément | Convention |
|---|---|
| Composants React | PascalCase |
| Fichiers de composants | `kebab-case.tsx` |
| Fonctions, variables | camelCase |
| Constantes globales | UPPER_SNAKE_CASE |
| Types | PascalCase |
| Tables SQL | snake_case |
| Colonnes SQL | snake_case |

### 6.2 Composants React

- Les composants sont des fonctions fléchées exportées nommément. Pas de `export default function` anonyme.
- Les props sont typées avec `type Props = { ... }` défini localement dans le même fichier.
- Les composants `ui/` n'ont aucune dépendance envers Supabase ou la logique métier.
- Pas de logique métier dans les composants de présentation.

### 6.3 Tailwind CSS v4

- Classes utilitaires directement dans le JSX.
- Pas de CSS Modules sauf pour des animations complexes non couvertes par Tailwind.
- Les tokens de design métier (couleurs risk, couleurs brand) sont définis dans `globals.css` sous `@theme`.
- Pas de styles inline (`style={{}}`), sauf pour des valeurs dynamiques impossibles à exprimer autrement.

### 6.4 Commentaires

- Aucun commentaire par défaut. Commenter uniquement le POURQUOI non évident : contrainte cachée, invariant subtil, contournement d'un bug tiers.
- Jamais de commentaires décrivant ce que le code fait.

---

## 7. Base de données et migrations

- Les migrations SQL sont gérées via Supabase CLI (`supabase/migrations/`).
- Chaque migration a un nom descriptif : `YYYYMMDDHHMMSS_description.sql`.
- Une migration ne supprime jamais de colonne sans avoir vérifié qu'aucun code ne la référence.
- Les politiques RLS, les index et les triggers font partie des migrations, pas du code applicatif.

---

## 8. Gestion des erreurs

- Les Server Functions retournent un objet typé `{ data: T | null; error: string | null }` — pas de `throw` non intercepté exposé au client.
- Les Route Handlers retournent toujours un code HTTP approprié : `400` validation, `401` auth, `403` autorisation, `500` erreur inattendue.
- Les erreurs sont loggées côté serveur avec suffisamment de contexte pour le débogage. Rien de sensible n'est logué.
- Côté client, les erreurs sont affichées avec un message clair et non technique.

---

## 9. Performance

- Les Server Components utilisent `cache: 'no-store'` pour les données temps réel, et le cache Next.js pour les données statiques (ex : `geo_risk_reference`).
- Les listes longues (fournisseurs) sont paginées côté serveur avec `.range()` Supabase. Pas de `SELECT *` sans limite.
- Les images utilisent `<Image>` de `next/image` avec dimensions explicites.

---

## 10. Processus de développement

- Chaque nouvelle feature commence par la mise à jour ou la création de la migration SQL correspondante.
- `calculator.ts` et `engine.ts` sont des fonctions pures testables indépendamment du framework.
- Avant tout commit : `tsc --noEmit` passe, aucune erreur ESLint.
- Commande de dev : `npm run dev` (Turbopack activé par défaut en Next.js 16).
