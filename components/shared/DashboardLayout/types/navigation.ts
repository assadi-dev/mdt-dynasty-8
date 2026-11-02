import type { LucideIcon } from "lucide-react"

import type { Role } from "@/features/roles/dto/schema"

export type Permission = Role["permissions"][number]

export type NavSectionName =
  | "Tableau de bord"
  | "Agence Immobilière"
  | "Gestion de l'entreprise"
  | "Administration"

// `permission` masque le lien à qui ne l'a pas. Affichage seulement : la page et ses
// services revérifient le droit.
export type NavLink = {
  label: string
  href: string
  permission?: Permission
}

export type NavLeaf = NavLink & { icon: LucideIcon }

// Groupe dépliable (Agence Immobilière, Gestion de l'entreprise, Administration) : il n'a
// pas de page à lui, seulement des sous-liens.
export type NavGroup = {
  label: NavSectionName
  icon: LucideIcon
  children: NavLink[]
}

export type NavItem = NavLeaf | NavGroup

// Un bloc de la sidebar, séparé du suivant par un trait.
export type NavSection = NavItem[]

// Ce que le shell affiche de l'utilisateur connecté (carte de la sidebar, avatar mobile).
export type ShellUser = {
  name: string
  email: string
  // La photo de l'employé (adresse stable servie sous session, lue sur sa fiche), null sans photo : l'avatar
  // affiche alors les initiales du nom. Ce n'est pas `user.image`, que l'application n'utilise pas.
  photoUrl: string | null
  roleName: string | null
  permissions: Permission[]
}

// Ce qu'une page fournit au bandeau de titre quand le titre dépend d'une donnée chargée (la fiche
// d'un client : son nom). Sans lui, la topbar tire titre et fil d'Ariane de la route
// (`getBreadcrumb`). `parentHref` rend la page parente cliquable dans le fil d'Ariane.
export type PageHeader = {
  title: string
  subtitle?: string
  parentHref?: string
}
