import {
  Bookmark,
  Briefcase,
  Building2,
  LayoutGrid,
  Shield,
  Users,
} from "lucide-react"

import type { BreadcrumbItem } from "@/components/shared/Breadcrumb/breadcrumb"

import type {
  NavGroup,
  NavItem,
  NavLink,
  NavSection,
  PageHeader,
  Permission,
} from "../types/navigation"
import { DASHBOARD_ROUTES, DASHBOARD_SECTIONS } from "@/lib/routes"
import { APP_PAGES } from "@/core/page-and-routes"

// État replié/déplié de la sidebar desktop, relu par le layout pour éviter un saut au
// chargement.
export const SIDEBAR_STATE_COOKIE = "dynasty8_sidebar"
const SIDEBAR_STATE_MAX_AGE = 60 * 60 * 24 * 365

const DEFAULT_TITLE = APP_PAGES.dashboard.label
// Niveau parent de « Mon profil » (maquette : Compte › Mon profil).
const PROFILE_GROUP_LABEL = "Compte"

// Menu de la maquette (gdau6). Les sous-items d'Agence Immobilière ne sont pas dessinés
// dans la maquette : ils reprennent la liste des pages de `docs/etat-du-repo.md`.
export const NAV_SECTIONS: NavSection[] = [
  [
    {
      label: DASHBOARD_SECTIONS.dashboard,
      icon: APP_PAGES.dashboard.icon ?? LayoutGrid,
      href: APP_PAGES.dashboard.path,
    },
    {
      label: APP_PAGES.links.label,
      icon: APP_PAGES.links.icon ?? Bookmark,
      href: APP_PAGES.links.path,
      permission: "link:read",
    },
    {
      label: DASHBOARD_SECTIONS.agenceImmobiliere,
      icon: Building2,
      children: [
        {
          label: APP_PAGES.transactions.label,
          href: APP_PAGES.transactions.path,
          permission: "transaction:read",
        },
        {
          label: APP_PAGES.availableProperties.label,
          href: APP_PAGES.availableProperties.path,
          permission: "available-properties:read",
        },
        {
          label: APP_PAGES.clients.label,
          href: APP_PAGES.clients.path,
          permission: "client:read",
        },
      ],
    },

    {
      label: APP_PAGES.trombinoscope.label,
      icon: APP_PAGES.trombinoscope.icon ?? Users,
      href: APP_PAGES.trombinoscope.path,
    },
  ],
  [
    {
      label: DASHBOARD_SECTIONS.gestionEntreprise,
      icon: Briefcase,
      children: [
        {
          label: APP_PAGES.manageProperties.label,
          href: APP_PAGES.manageProperties.path,
          permission: "manage-property:read",
        },

        {
          label: APP_PAGES.managePropertyExceptions.label,
          href: APP_PAGES.managePropertyExceptions.path,
          permission: "manage-property-exceptions:read",
        },
        {
          label: APP_PAGES.manageCatalog.label,
          href: APP_PAGES.manageCatalog.path,
          permission: "manage-catalog:read",
        },
        {
          label: APP_PAGES.employees.label,
          href: APP_PAGES.employees.path,
          permission: "employee:read",
        },
        {
          label: APP_PAGES.manageDecorators.label,
          href: APP_PAGES.manageDecorators.path,
          permission: "decorator:read",
        },

        {
          label: APP_PAGES.propertyTypesAndCategories.label,
          href: APP_PAGES.propertyTypesAndCategories.path,
          permission: "manage-property-types-and-categories:read",
        },
        {
          label: APP_PAGES.marginAndTaxes.label,
          href: APP_PAGES.marginAndTaxes.path,
          permission: "charges:read",
        },
      ],
    },
    {
      label: DASHBOARD_SECTIONS.administration,
      icon: Shield,
      children: [
        {
          label: APP_PAGES.accounts.label,
          href: APP_PAGES.accounts.path,
          permission: "account:read",
        },
        {
          label: APP_PAGES.roles.label,
          href: APP_PAGES.roles.path,
          permission: "role:read",
        },
        {
          label: APP_PAGES.audit.label,
          href: APP_PAGES.audit.path,
          permission: "audit-log:read-all",
        },
      ],
    },
  ],
]

export const PROFILE_LINK: NavLink = {
  label: APP_PAGES.profile.label,
  href: APP_PAGES.profile.path,
}

export function isNavGroup(item: NavItem): item is NavGroup {
  return "children" in item
}

// `/dashboard` n'est actif que sur lui-même, sinon toutes les pages l'activeraient.
export function isActiveHref(pathname: string, href: string) {
  if (href === DASHBOARD_ROUTES.home) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

// Retire les liens dont la permission manque, puis les groupes et sections devenus vides.
export function filterNavSections(
  sections: NavSection[],
  permissions: readonly Permission[]
): NavSection[] {
  const allowed = (link: NavLink) =>
    !link.permission || permissions.includes(link.permission)

  return sections
    .map((section) =>
      section.flatMap<NavItem>((item) => {
        if (!isNavGroup(item)) return allowed(item) ? [item] : []
        const children = item.children.filter(allowed)
        return children.length > 0 ? [{ ...item, children }] : []
      })
    )
    .filter((section) => section.length > 0)
}

// Libellé du groupe qui contient la page courante, à déplier d'office.
export function findActiveGroup(sections: NavSection[], pathname: string) {
  const group = sections
    .flat()
    .find(
      (item) =>
        isNavGroup(item) &&
        item.children.some((child) => isActiveHref(pathname, child.href))
    )
  return group?.label ?? null
}

// Fil d'Ariane de la route seule, du haut niveau à la page. Un groupe de menu précède ses pages
// (il n'a pas de lien : il n'a pas de page), une page de premier niveau (Trombinoscope…) est
// rattachée au Tableau de bord, comme dans la maquette.
function routeBreadcrumb(pathname: string): BreadcrumbItem[] {
  if (isActiveHref(pathname, PROFILE_LINK.href)) {
    return [{ label: PROFILE_GROUP_LABEL }, { label: PROFILE_LINK.label }]
  }

  for (const item of NAV_SECTIONS.flat()) {
    if (isNavGroup(item)) {
      const page = item.children.find((child) =>
        isActiveHref(pathname, child.href)
      )
      if (page) return [{ label: item.label }, { label: page.label }]
    } else if (
      item.href !== DASHBOARD_ROUTES.home &&
      isActiveHref(pathname, item.href)
    ) {
      return [
        { label: DEFAULT_TITLE, href: DASHBOARD_ROUTES.home },
        { label: item.label },
      ]
    }
  }

  return [{ label: DEFAULT_TITLE }]
}

// Fil d'Ariane de la page courante. Avec un `header` (le titre vient d'une donnée chargée), la
// page de la route devient le niveau parent, cliquable si `parentHref` est fourni, et le titre
// du `header` est le niveau courant : « Agence Immobilière › Clients › Malick Drake ».
export function getBreadcrumb(
  pathname: string,
  header?: PageHeader | null
): BreadcrumbItem[] {
  const trail = routeBreadcrumb(pathname)
  if (!header) return trail
  const parent = trail.at(-1)
  if (!parent) return [{ label: header.title }]
  return [
    ...trail.slice(0, -1),
    { label: parent.label, href: header.parentHref ?? parent.href },
    { label: header.title },
  ]
}

// Le titre de la page : celui du `header` s'il y en a un, sinon le dernier niveau du fil d'Ariane.
export function getPageTitle(pathname: string, header?: PageHeader | null) {
  return (
    header?.title ?? routeBreadcrumb(pathname).at(-1)?.label ?? DEFAULT_TITLE
  )
}

export function persistSidebarState(open: boolean) {
  document.cookie = `${SIDEBAR_STATE_COOKIE}=${open}; path=/; max-age=${SIDEBAR_STATE_MAX_AGE}; samesite=lax`
}
