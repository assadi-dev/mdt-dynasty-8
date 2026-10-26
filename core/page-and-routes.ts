import {
  Bookmark,
  Building2,
  CalendarDays,
  Home,
  LayoutDashboard,
  Shield,
  User,
  Users,
} from "lucide-react"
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
  links: {
    label: "Liens utiles",
    path: "/liens-utiles",
    description: "Vos liens et ceux partagés par la direction",
    icon: Bookmark,
  },
  // Le navigateur intégré : la page du lien s'y affiche. La topbar prend le titre du lien.
  link: (id: string) => ({
    path: `/liens-utiles/${id}`,
    label: "Lien utile",
    description: "Un lien ouvert dans le navigateur intégré",
    icon: Bookmark,
  }),
  availableProperties: {
    label: "Biens disponibles",
    path: "/available-properties",
    description: "Gestion des biens en vente et à la location",
    icon: Building2,
  },

  trombinoscope: {
    label: "Trombinoscope",
    path: "/trombinoscope",
    description: "L'équipe de l'agence en un coup d'œil",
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
    description: "Locations et ventes de biens aux clients",
  },
  employees: {
    label: "Employés",
    path: "/employes",
    description: "Employés",
  },
  charges: {
    label: "Charges",
    path: "/charges",
    description: "Marges et taxes appliquées aux transactions",
  },
  accounts: {
    label: "Comptes",
    path: "/admin/comptes",
    description: "Comptes",
  },
  roles: {
    label: "Rôles & permissions",
    path: "/admin/roles",
    description: "Les actions autorisées pour chaque rôle",
    icon: Shield,
  },
  audit: {
    label: "Journal d'audit",
    path: "/admin/journal-audit",
    description: "Journal d'audit",
  },
  profile: {
    label: "Mon profil",
    path: "/profil",
    description: "Vos informations et la sécurité du compte",
  },
} satisfies AppPageRouteRecord
