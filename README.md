# MemoCulture

MemoCulture est une application web PWA mobile-first de mémo de culture générale avec répétition espacée, Daily Question, quiz personnalisés, stats, streak et badges.

## Stack

- Next.js 14 (App Router) + TypeScript strict
- Prisma ORM + PostgreSQL
- NextAuth (credentials + JWT)
- TailwindCSS + composants style shadcn/ui
- Zustand (state management)
- Zod (validation)
- Framer Motion (micro-animations)
- next-pwa (offline + installable)
- Vitest + Testing Library

## Fonctionnalités

- Authentification email / mot de passe (hash bcrypt)
- Ajout de connaissance (question, réponse, date, catégorie, difficulté, tags)
- Liste globale filtrable (recherche full-text, tri, pagination, vue carte/liste)
- Daily Question (priorité aux questions mal maîtrisées)
- Révision intelligente (`nextReviewDate <= aujourd’hui`)
- Quiz personnalisé (catégorie, difficulté, nombre de questions)
- Dashboard statistiques:
  - total de connaissances
  - taux de réussite global
  - catégorie la plus forte / la plus faible
  - évolution quiz
  - heatmap d’activité
- Système de streak quotidien et badges
- Import / export JSON
- Animation Lottie de réussite
- Debounce recherche
- Optimistic update (daily grading)

## Architecture

```txt
/app                  # Routes App Router + API handlers
/features             # UI/logic par feature (auth, knowledge, quiz, ...)
/domain               # Logique métier pure (spaced repetition, score, filtres)
/lib                  # Intégrations infra (prisma, auth, fetcher, gamification)
/prisma               # schema + seed
/components           # composants partagés (UI, layout, providers)
/hooks                # hooks utilitaires
/store                # Zustand stores
/utils                # helpers transverses
```

## Installation locale

1. Copier le fichier d’environnement:

```bash
cp .env.example .env
```

2. Mettre votre URL PostgreSQL dans `.env`.
3. Installer puis initialiser:

```bash
npm install
npm run db:push
npm run db:seed
```

4. Lancer:

```bash
npm run dev
```

Alternatives scripts:

- PowerShell: `./scripts/install.ps1`
- Bash: `./scripts/install.sh`

## Authentification

- NextAuth credentials uniquement
- Session JWT
- Middleware de protection des routes privées
- Inscription via `POST /api/auth/register`

## PWA

- Manifest: `app/manifest.ts`
- Service worker via `next-pwa` dans `next.config.mjs`
- Fallback offline: `/offline`
- Installable sur mobile (mode standalone)

## Tests

Lancer tous les tests:

```bash
npm run test
```

Couverts:

- Spaced repetition
- Calcul de score quiz
- Filtres connaissance
- Composant DailyCard (révélation réponse)

## Déploiement Vercel

1. Créer un projet Vercel relié au dépôt.
2. Variables d’environnement à configurer:
   - `DATABASE_URL`
   - `NEXTAUTH_URL` (URL prod)
   - `NEXTAUTH_SECRET`
3. Build command:

```bash
npm run build
```

4. Installer la base PostgreSQL (Neon/Supabase/Railway...), puis:

```bash
npm run db:push
npm run db:seed
```

## Endpoints principaux

- `POST /api/auth/register`
- `GET|POST /api/knowledge`
- `GET /api/daily`
- `POST /api/daily/answer`
- `POST /api/quiz/start`
- `POST /api/quiz/submit`
- `GET /api/review`
- `GET /api/stats`
- `GET /api/export`
- `POST /api/import`

## Notes pédagogiques

- Les règles métier (répétition espacée, score, streak) sont isolées dans `/domain/services`.
- Les API handlers orchestrent validation Zod + accès Prisma.
- Les pages lourdes restent Server Components, et les interactions riches sont client-side par feature.
