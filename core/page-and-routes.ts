import { AppPageRouteRecord } from "@/core/interfaces/routes-path"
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

// Longueur maximale de `description`.
export const PAGE_DESCRIPTION_MAX_LENGTH = 50

// Longueur de `seo.description` (cf. `decisions/referencement.md`) : en dessous elle dit trop peu, au-delà les moteurs de
// recherche la coupent.
export const SEO_DESCRIPTION_MIN_LENGTH = 120
export const SEO_DESCRIPTION_MAX_LENGTH = 160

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
    seo: {
      title: "Agence immobilière GTA RP Flashback WL",
      description:
        "Dynasty 8, l'agence immobilière de Los Santos sur le serveur GTA RP Flashback WL : biens à louer ou à vendre et décorateurs d'intérieur.",
    },
    icon: LayoutDashboard,
  },
  // Le catalogue complet des biens, public (`/properties`) : à ne pas confondre avec `manageProperties`, la gestion
  // des biens du back-office (`/dashboard/properties`).
  catalogProperties: {
    label: "Catalogue des biens",
    path: "/properties",
    description: "Tous les biens de l'agence Dynasty 8",
    seo: {
      title: "Biens à louer et à vendre · GTA RP Flashback WL",
      description:
        "Les biens de l'agence Dynasty 8 à Los Santos, sur le serveur GTA RP Flashback WL : appartements, maisons, bureaux, entrepôts et garages.",
    },
    icon: Home,
  },
  // Les décorateurs de l'agence, côté public (`/decorators`) : à ne pas confondre avec `manageDecorators`, leur gestion
  // dans le back-office (`/dashboard/decorators`).
  catalogDecorators: {
    label: "Nos décorateurs",
    path: "/decorators",
    description: "Les décorateurs d'intérieur de l'agence",
    seo: {
      title: "Décorateurs d'intérieur · GTA RP Flashback WL",
      description:
        "Les décorateurs d'intérieur de l'agence Dynasty 8, sur le serveur GTA RP Flashback WL : leur style de décoration et leurs coordonnées.",
    },
    icon: Users,
  },
  // La fiche publique d'un bien (`/properties/[id]`) : à ne pas confondre avec `propertiesEditor`, la modification
  // d'un bien dans le back-office.
  catalogProperty: (id: string) => ({
    label: "Fiche du bien",
    path: `/properties/${id}`,
    description: "La fiche détaillée d'un bien de l'agence",
    icon: Home,
  }),
  signIn: {
    label: "Connexion",
    path: "/connexion",
    description: "Connexion",
  },
  // L'écran où un employé autorise un assistant IA (Claude, ChatGPT…) à lire les données de l'agence en son
  // nom : atteint par la redirection du serveur d'autorisation MCP, jamais par un lien de l'app.
  consent: {
    label: "Autorisation",
    path: "/autorisation",
    description: "Autoriser l'accès de l'assistant à votre compte",
  },
  dashboard: {
    label: "Tableau de bord",
    path: "/dashboard",
    description: "Tableau de bord",
    icon: LayoutDashboard,
  },
  clients: {
    label: "Clients",
    path: "/dashboard/clients",
    description: "Gestion des clients",
    icon: Users,
  },
  client: (id: string) => ({
    path: `/dashboard/clients/${id}`,
    label: `Fiche client`,
    description: `Fiche client de `,
    icon: User,
  }),
  links: {
    label: "Liens utiles",
    path: "/dashboard/liens-utiles",
    description: "Vos liens et ceux partagés par la direction",
    icon: Bookmark,
  },
  // Le navigateur intégré : la page du lien s'y affiche. La topbar prend le titre du lien.
  link: (id: string) => ({
    path: `/dashboard/liens-utiles/${id}`,
    label: "Lien utile",
    description: "Un lien ouvert dans le navigateur intégré",
    icon: Bookmark,
  }),
  availableProperties: {
    label: "Biens disponibles",
    path: "/dashboard/available-properties",
    description: "Gestion des biens en vente et à la location",
    icon: Building2,
  },

  trombinoscope: {
    label: "Trombinoscope",
    path: "/dashboard/trombinoscope",
    description: "L'équipe de l'agence en un coup d'œil",
    icon: Users,
  },
  propertiesEditor: {
    label: "Éditeur de bien",
    path: "/dashboard/properties/editor",
    description: "Éditeur de bien",
    icon: Home,
  },
  propertyEditor: (id: string) => ({
    path: `/dashboard/properties/editor/${id}`,
    label: "Modifier le bien",
    description: "Modifier un bien de l'agence",
    icon: Home,
  }),
  manageProperties: {
    label: "Biens",
    path: "/dashboard/properties",
    description: "Gestion des biens",
    icon: Home,
  },
  managePropertyExceptions: {
    label: "Biens d'exception",
    path: "/dashboard/manage-property-exceptions",
    description: "Gestion des biens d'exception",
  },
  manageDecorators: {
    label: "Décorateurs",
    path: "/dashboard/decorators",
    description: "Gestion des décorateurs",
  },
  manageCatalog: {
    label: "Galerie",
    path: "/dashboard/manage-catalog",
    description: "Galerie de l'accueil : catégories et biens",
  },

  transactions: {
    label: "Locations - Ventes",
    path: "/dashboard/sales-locations",
    description: "Locations et ventes de biens aux clients",
  },
  employees: {
    label: "Employés",
    path: "/dashboard/employees",
    description: "Employés",
  },
  marginAndTaxes: {
    label: "Marges, taxes et secteurs",
    path: "/dashboard/margin-and-taxes",
    description: "Marges et taxes appliquées aux transactions",
  },
  propertyTypesAndCategories: {
    label: "Types et catégories",
    path: "/dashboard/property-types-and-categories",
    description: "Types et catégories de biens de l'agence",
  },
  accounts: {
    label: "Comptes",
    path: "/admin/accounts",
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
    path: "/admin/audit-logs",
    description: "Journal d'audit",
  },
  profile: {
    label: "Mon profil",
    path: "/profil",
    description: "Vos informations et la sécurité du compte",
  },
} satisfies AppPageRouteRecord
