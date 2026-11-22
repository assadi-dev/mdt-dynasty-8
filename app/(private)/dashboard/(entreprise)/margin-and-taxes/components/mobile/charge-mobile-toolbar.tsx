"use client"

import { SearchField } from "@/components/shared/Inputs/search-field"

// La barre d'outils de la vue mobile (maquette `ONIoK`), de haut en bas : les onglets (`tabs`), la
// recherche avec le filtre à côté (`filter`, absent pour les taxes), puis le compteur à gauche et le tri
// (`sort`) à droite. Le champ de recherche passe à 44 px : une cible pour le doigt.
export function ChargeMobileToolbar({
  tabs,
  search,
  onSearchChange,
  searchLabel,
  searchPlaceholder,
  filter,
  count,
  sort,
}: {
  tabs: React.ReactNode
  search: string
  onSearchChange: (search: string) => void
  searchLabel: string
  searchPlaceholder: string
  filter?: React.ReactNode
  count: string
  sort: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      {tabs}
      <div className="flex items-center gap-2">
        <SearchField
          value={search}
          onChange={onSearchChange}
          label={searchLabel}
          placeholder={searchPlaceholder}
          className="flex-1 [&_input]:h-11 [&_input]:rounded-xl"
        />
        {filter}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{count}</span>
        {sort}
      </div>
    </div>
  )
}
