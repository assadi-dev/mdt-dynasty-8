import type { LucideIcon } from "lucide-react"

// Ce que lisent les moteurs de recherche et les cartes de partage d'une page publique : à part de `label` et
// `description`, courts, que l'interface affiche. La description tient entre `SEO_DESCRIPTION_MIN_LENGTH` et
// `SEO_DESCRIPTION_MAX_LENGTH` caractères.
export type AppPageSeo = {
  title: string
  description: string
}

// Une page de l'app. Titre, description et route sont obligatoires ; l'icône est
// facultative. La description tient en `PAGE_DESCRIPTION_MAX_LENGTH` caractères au plus
// (vérifié par `core/tests/page-and-routes.test.ts`).
export type AppPageRoute = {
  path: string
  label: string
  description: string
  icon?: LucideIcon | null
  seo?: AppPageSeo
}

// Page à segment dynamique (`/clients/[id]`) : une fonction qui reçoit les segments.
export type AppPageRouteDefinition =
  AppPageRoute | ((...params: string[]) => AppPageRoute)

export type AppPageRouteRecord = Record<string, AppPageRouteDefinition>
