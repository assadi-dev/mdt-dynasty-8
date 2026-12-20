# Stack

- **Next.js 16 (App Router)**, React 19, TypeScript strict, **pnpm**. `proxy.ts` à la
  racine remplace `middleware.ts`. Lire le guide concerné dans
  `node_modules/next/dist/docs/` avant d'écrire du code Next.
- **shadcn/ui v4 sur Base UI** (`@base-ui/react`, style `base-nova`, pas Radix) +
  **Tailwind v4** (config CSS dans `app/globals.css`, pas de `tailwind.config.ts`).
  `cn` vient du paquet `cn` (remplace clsx + tailwind-merge). Ajouter un composant :
  `pnpm dlx shadcn@latest add <composant>`.
- **Better Auth 1.7** (email + mot de passe, sans inscription publique) — voir
  `.claude/rules/auth-rbac.md` ; agent `auth-expert`. Serveur d'autorisation OAuth 2.1 des assistants IA :
  `@better-auth/mcp`, `@better-auth/cimd`, `@better-auth/oauth-provider`.
- **MCP** (`@modelcontextprotocol/server` v2) : le serveur qu'utilisent Claude et ChatGPT, `POST /api/mcp`
  (`features/mcp/`) — cf. `decisions/serveur-mcp.md`.
- **Drizzle ORM 0.45 + node-postgres** sur PostgreSQL 17 (image pgvector). Client `db`
  exporté par `@/db` (= `database/drizzle/index.ts`), schémas importables via
  `@/db/schemas` (= `database/drizzle/schemas/`).
- **TanStack Query v5** (`getQueryClient()` dans `lib/query-client.ts`, utilisable côté
  serveur pour prefetch + `HydrationBoundary`) et **TanStack Table v9** (API différente
  de la v8 : vérifier la doc).
- **nuqs** pour l'état d'URL. `NuqsAdapter`, `QueryClientProvider`, devtools, thème et
  `ModalProvider` (la fenêtre unique de l'app) sont regroupés dans `components/providers.tsx`,
  monté par `app/layout.tsx`.
- **Uppy 6** pour les uploads (`@uppy/core`, `@uppy/react`, `@uppy/dashboard`,
  `@uppy/aws-s3`, `@uppy/xhr-upload` pour l'envoi par le serveur (`POST /api/v1/upload`)), envoi direct
  vers S3 par URL pré-signée. Doc : https://uppy.io/docs/.
- **react-advanced-cropper 0.20** pour le recadrage d'**une** photo (décorateur en 3:4, employé et « Mon profil » en 1:1) :
  `usePhotoCropper` (`hooks/`), `PhotoCropperField` (`components/shared/PhotoCropper/`), `uploadPictureApi`
  (`lib/upload-picture.ts`) — cf. `decisions/recadrage-photo.md`.
- **TipTap 3** (`@tiptap/react`, `starter-kit`, `markdown`) pour le texte riche : `RichTextEditor` (valeur en **Markdown**, sélecteur de style : six titres, Normal, Petit ; bouton « Effacer le contenu »)
  et `RichTextContent` (rendu par `react-markdown`) dans `components/shared/RichText/` ; la description d'un bien est un document TipTap
  (`jsonb`) converti en Markdown par `lib/tiptap.ts`, sans limite de longueur — cf. `decisions/texte-riche.md`.
- **react-pdf 11** (PDF.js 6) pour lire un PDF dans l'app : `PdfViewer` (`clients/[id]/components/viewer/`), chargé par `next/dynamic` sans rendu
  serveur ; son worker vient de `pdfjs-dist`, **dépendance directe à la version exacte de celle de `react-pdf`** (6.3.289 ; sans elle, le build de production échoue) — cf. `decisions/documents-des-clients.md`.
- **Leaflet 1.9 + react-leaflet 5** pour la carte de Los Santos : composant unique
  `GtaMap` (`components/shared/Map/`), repères en coordonnées du jeu — cf. `decisions/carte.md`.
- **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) côté serveur pour
  signer les uploads et gérer les objets. MinIO en local, compatible S3 en prod.
- **fast-average-color** : la couleur dominante d'une photo, lue dans le navigateur (fiche des réalisations d'un
  décorateur sans image). Même origine seulement (canevas).
- **Zod 4** pour les DTO des features et la validation de l'environnement (`core/env.ts`).
- **React Hook Form 7** + `@hookform/resolvers/zod` pour les formulaires : le resolver
  reprend le **même schéma** que le DTO de la feature (`features/<x>/dto/schema.ts`),
  une seule source de vérité client/serveur.
- Tests : **Vitest** + Testing Library (jsdom) et **Playwright** (chromium + mobile).
