import type { LucideIcon } from "lucide-react"

// Une page de l'app. Titre, description et route sont obligatoires ; l'icône est
// facultative. La description tient en `PAGE_DESCRIPTION_MAX_LENGTH` caractères au plus
// (vérifié par `core/tests/page-and-routes.test.ts`).
export type AppPageRoute = {
  path: string
  label: string
  description: string
  icon?: LucideIcon | null
}

// Page à segment dynamique (`/clients/[id]`) : une fonction qui reçoit les segments.
export type AppPageRouteDefinition =
  AppPageRoute | ((...params: string[]) => AppPageRoute)

export type AppPageRouteRecord = Record<string, AppPageRouteDefinition>
