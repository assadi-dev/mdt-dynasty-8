"use client"

import { UsersIcon } from "lucide-react"

import { SearchField } from "@/components/shared/Inputs/search-field"
import { TEAM_MEMBER } from "@/constants/team-member"

// La barre d'outils de la maquette : la recherche (380 px) à gauche, le nombre de membres en pastille
// à droite. Pas de bouton : le trombinoscope ne fait que lire l'équipe. Sous `sm`, la recherche
// occupe toute la largeur, la pastille passe dessous.
// `total` compte les membres que la recherche laisse ; `total` est `null` tant que la liste charge
// ou a échoué (pas de « 0 membre » affiché à tort).
export function TrombinoscopeToolbar({
  search,
  onSearchChange,
  total,
}: {
  search: string
  onSearchChange: (search: string) => void
  total: number | null
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <SearchField
        value={search}
        onChange={onSearchChange}
        label={TEAM_MEMBER.search.label}
        placeholder={TEAM_MEMBER.search.placeholder}
        className="sm:w-[380px]"
      />
      {total === null ? null : (
        <span
          aria-live="polite"
          className="inline-flex items-center gap-2 self-start rounded-full border border-foreground/12 bg-card px-3.5 py-2 text-[12.5px] leading-none font-medium text-foreground sm:self-auto"
        >
          <UsersIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
          {total} {total > 1 ? TEAM_MEMBER.count.many : TEAM_MEMBER.count.one}
        </span>
      )}
    </div>
  )
}
