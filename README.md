# MemoCulture

Application web PWA de revision culturelle personnelle, orientee desktop-first.

## Refactorisation actuelle

- Interface desktop-first:
  - shell `max-w-6xl`
  - sidebar fixe desktop
  - topbar legere avec menu profil
  - navigation mobile secondaire
- Ajout de question simplifie:
  - champs obligatoires: question, reponse
  - options avancees repliables (categorie, niveau, sous-categorie, tags)
  - `Ctrl+Entree` pour soumettre
- Page **Savoir** reconstruite:
  - cartes modernes avec animation flip 3D (question/reponse)
  - recherche, filtres, tri, pagination
  - details (categorie/niveau/date) pilotables par preference utilisateur
  - bouton "Ajouter une question" en haut a droite
- Administration:
  - admin unique: `r.marcelli31@gmail.com`
  - edition/suppression disponibles uniquement pour cet email
  - modal de modification + confirmation de suppression
- Explore:
  - questions externes Open Trivia DB
  - traduction automatique vers le francais avant affichage
  - bouton "Verifier sur Internet" (Google, nouvel onglet)
  - actions: reveler reponse, enregistrer, ignorer
- Daily refondu:
  - une question aleatoire par jour
  - saisie de reponse obligatoire
  - comparaison intelligente (insensible a la casse/espaces/accents)
  - feedback visuel succes/erreur (sans boutons vert/rouge)
- Toasts modernises:
  - slide-in
  - style SaaS sobre
  - disparition automatique

## Stack

- Next.js 14 App Router + TypeScript strict
- Prisma + PostgreSQL
- NextAuth credentials + JWT
- TailwindCSS + composants UI maison style shadcn
- Zustand + Zod
- Framer Motion
- next-pwa
- Vitest + Testing Library

## Architecture

```txt
/app
  /(app)                      # pages privees
  /api                        # routes serveur
/features
  /knowledge                  # formulaire + savoir
  /explore                    # questions externes
  /daily /quiz /auth /stats
/domain/services              # logique metier pure
/lib                          # auth, prisma, services externes, utilitaires
```

## Environnement

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="..."
```

## Installation

```bash
npm install
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

## Qualite

```bash
npm run lint
npm run test
npm run test:coverage
npm run test:e2e
```

## Rapport de tests

- Audit complet et plan de couverture: `docs/testing-audit-report.md`

## Endpoints cles

- `GET|POST /api/knowledge`
- `PATCH|DELETE /api/knowledge/:id` (admin)
- `GET /api/explore/questions`
- `POST /api/explore/save`
- `GET /api/daily`
- `POST /api/daily/answer`
- `POST /api/quiz/start`
- `POST /api/quiz/submit`
