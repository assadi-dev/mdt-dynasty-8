import { CalendarDays, Home, LayoutDashboard, User, Users } from "lucide-react"
import type { AppPageRouteRecord } from "./interfaces/routes-path"

// Longueur maximale de `description`.
export const PAGE_DESCRIPTION_MAX_LENGTH = 50

// Registre des pages de l'app : titre (`label`), description, route (`path`), icône
// facultative. Toute page y est déclarée à sa création, et tout endroit qui désigne une
// page (metadata, lien, redirection, menu, fil d'Ariane) lit ce registre au lieu d'écrire
// le titre ou l'URL en dur — cf. `.claude/rules/convention-pages-routes.md`.
// `satisfies` (et non une annotation de type) garde les clés : `APP_PAGES.clients.label`.
export const APP_PAGES = {
  createAdmin: {
    label: "Création d'un admin",
    path: "/creer-admin",
    description: "Création d'un admin",
    icon: User,
  },
  catalog: {
    label: "Catalogue",
    path: "/",
    description: "Catalogue",
    icon: LayoutDashboard,
  },
  signIn: {
    label: "Connexion",
    path: "/connexion",
    description: "Connexion",
  },
  dashboard: {
    label: "Tableau de bord",
    path: "/dashboard",
    description: "Tableau de bord",
    icon: LayoutDashboard,
  },
  clients: {
    label: "Clients",
    path: "/clients",
    description: "Gestion des clients",
    icon: Users,
  },
  client: (id: string) => ({
    path: `/clients/${id}`,
    label: `Fiche client`,
    description: `Fiche client de `,
    icon: User,
  }),
  availability: {
    label: "Disponibilités",
    path: "/availability",
    description: "Disponibilités",
    icon: CalendarDays,
  },

  trombinoscope: {
    label: "Trombinoscope",
    path: "/trombinoscope",
    description: "Trombinoscope",
    icon: Users,
  },
  propertiesEditor: {
    label: "Éditeur de bien",
    path: "/properties/editor",
    description: "Éditeur de bien",
    icon: Home,
  },
  propertyEditor: (id: string) => ({
    path: `/properties/editor/${id}`,
    label: "Modifier le bien",
    description: "Modifier un bien de l'agence",
    icon: Home,
  }),
  properties: {
    label: "Biens",
    path: "/properties",
    description: "Biens",
    icon: Home,
  },
  featuredProperties: {
    label: "Biens d'exception",
    path: "/dashboard/biens-exception",
    description: "Biens d'exception",
  },
  gallery: {
    label: "Galerie",
    path: "/dashboard/galerie",
    description: "Galerie",
  },
  saleLocations: {
    label: "Locations - Ventes",
    path: "/sales-locations",
    description: "Locations - Ventes",
  },
  employees: {
    label: "Employés",
    path: "/dashboard/employes",
    description: "Employés",
  },
  accounting: {
    label: "Comptabilité",
    path: "/dashboard/comptabilite",
    description: "Comptabilité",
  },
  accounts: {
    label: "Comptes",
    path: "/dashboard/comptes",
    description: "Comptes",
  },
  roles: {
    label: "Rôles",
    path: "/dashboard/roles",
    description: "Rôles",
  },
  audit: {
    label: "Journal d'audit",
    path: "/dashboard/journal-audit",
    description: "Journal d'audit",
  },
  profile: {
    label: "Mon profil",
    path: "/profil",
    description: "Vos informations et la sécurité du compte",
  },
} satisfies AppPageRouteRecord
