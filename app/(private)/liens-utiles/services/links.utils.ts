import { LINK } from "@/constants/link"
import { APP_PAGES } from "@/core/page-and-routes"
import { isInternalPath, type Link } from "@/features/links/dto/schema"

import type { LinkAbilities } from "../types/link"

// « docs.dynasty8.fr/procedures » : l'adresse d'un lien sans son protocole, comme sur la carte de
// la maquette. Une adresse illisible reste telle quelle.
export function toDisplayUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "")
}

// Le domaine d'un lien (« discord.gg »), pour dire quel site refuse l'affichage.
export function toHost(url: string) {
  return URL.canParse(url) ? new URL(url).host : url
}

// Une adresse web en `http://`, que le navigateur intégré refuse : seul `https://` s'y ouvre. Une page de
// l'application (`/properties`) n'en est pas une.
export const isInsecureUrl = (url: string) => /^http:\/\//i.test(url)

// Où mène un lien : une page de l'application (`/properties?category=Appartement`) s'ouvre directement,
// avec sa query et son ancre, sans vérifier que la route existe ; une adresse web s'ouvre dans le
// navigateur intégré.
export const toLinkHref = (link: Pick<Link, "id" | "url">) =>
  isInternalPath(link.url) ? link.url : APP_PAGES.link(link.id).path

// « Supprimer ce lien ? », « Supprimer 3 liens ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${LINK.dialog.deleteManyTitle} ${count} liens ?`
    : LINK.dialog.deleteTitle

// « 1 lien », « 9 liens » : la pastille de la barre d'outils.
export const toCountLabel = (count: number) =>
  `${count} ${count === 1 ? LINK.count.one : LINK.count.many}`

// Ce que l'utilisateur peut faire d'un lien qu'il voit. Un lien personnel est le sien (l'API ne
// montre pas ceux des autres) ; un lien public appartient à la direction : le modifier ou le
// supprimer demande `link:publish` en plus de l'action. L'API refuse vraiment.
export function canManageLink(
  link: Pick<Link, "isPublic">,
  abilities: LinkAbilities,
  action: "update" | "delete"
) {
  const allowed =
    action === "update" ? abilities.canUpdate : abilities.canDelete
  return allowed && (!link.isPublic || abilities.canPublish)
}

// Un lien se coche pour la suppression multiple s'il est personnel (toujours le sien), ou si c'est un lien
// de l'agence que l'utilisateur peut supprimer ainsi : avec `link:publish`, ceux dont il est l'auteur, et
// tous pour un rôle système (Admin). Les autres membres de la direction suppriment les liens des
// autres un par un, depuis le menu de la carte. L'API refuse vraiment (`deleteMany`).
export function canSelectLink(
  link: Pick<Link, "isPublic" | "isMine">,
  abilities: LinkAbilities
) {
  if (!link.isPublic) return true
  return abilities.canPublish && (abilities.isSystem || link.isMine)
}
