import {
  Briefcase,
  Building2,
  CalendarDays,
  LayoutGrid,
  Shield,
  Users,
} from "lucide-react"

import { DASHBOARD_ROUTES } from "@/lib/routes"

import type {
  NavGroup,
  NavItem,
  NavLink,
  NavSection,
  Permission,
} from "../types/navigation"

// État replié/déplié de la sidebar desktop, relu par le layout pour éviter un saut au
// chargement.
export const SIDEBAR_STATE_COOKIE = "dynasty8_sidebar"
const SIDEBAR_STATE_MAX_AGE = 60 * 60 * 24 * 365

const DEFAULT_TITLE = "Tableau de bord"

// Menu de la maquette (gdau6). Les sous-items d'Agence Immobilière ne sont pas dessinés
// dans la maquette : ils reprennent la liste des pages de CLAUDE.md.
export const NAV_SECTIONS: NavSection[] = [
  [
    {
      label: "Tableau de bord",
      icon: LayoutGrid,
      href: DASHBOARD_ROUTES.home,
    },
    {
      label: "Agence Immobilière",
      icon: Building2,
      children: [
        { label: "Biens", href: DASHBOARD_ROUTES.properties },
        {
          label: "Biens d'exception",
          href: DASHBOARD_ROUTES.featuredProperties,
        },
        { label: "Galerie", href: DASHBOARD_ROUTES.gallery },
        { label: "Locations - Ventes", href: DASHBOARD_ROUTES.saleLocations },
        { label: "Clients", href: DASHBOARD_ROUTES.clients },
      ],
    },
    {
      label: "Disponibilités",
      icon: CalendarDays,
      href: DASHBOARD_ROUTES.availability,
    },
    {
      label: "Trombinoscope",
      icon: Users,
      href: DASHBOARD_ROUTES.trombinoscope,
    },
  ],
  [
    {
      label: "Gestion de l'entreprise",
      icon: Briefcase,
      children: [
        {
          label: "Employés",
          href: DASHBOARD_ROUTES.employees,
          permission: "employee:read",
        },
        { label: "Comptabilité", href: DASHBOARD_ROUTES.accounting },
        { label: "Fournitures", href: DASHBOARD_ROUTES.supplies },
        { label: "Fourrière", href: DASHBOARD_ROUTES.impound },
      ],
    },
    {
      label: "Administration",
      icon: Shield,
      children: [
        {
          label: "Comptes",
          href: DASHBOARD_ROUTES.accounts,
          permission: "account:read",
        },
        {
          label: "Rôles & permissions",
          href: DASHBOARD_ROUTES.roles,
          permission: "role:read",
        },
        { label: "Journal d'audit", href: DASHBOARD_ROUTES.audit },
      ],
    },
  ],
]

export const PROFILE_LINK: NavLink = {
  label: "Mon profil",
  href: DASHBOARD_ROUTES.profile,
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

export function getPageTitle(pathname: string) {
  const links = [
    ...NAV_SECTIONS.flat().flatMap((item) =>
      isNavGroup(item) ? item.children : [item]
    ),
    PROFILE_LINK,
  ]
  return (
    links.find((link) => isActiveHref(pathname, link.href))?.label ??
    DEFAULT_TITLE
  )
}

export function persistSidebarState(open: boolean) {
  document.cookie = `${SIDEBAR_STATE_COOKIE}=${open}; path=/; max-age=${SIDEBAR_STATE_MAX_AGE}; samesite=lax`
}
