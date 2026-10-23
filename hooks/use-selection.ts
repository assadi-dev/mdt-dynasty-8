"use client"

import { useMemo, useState } from "react"

const NOTHING: ReadonlySet<string> = new Set()

// Les éléments cochés d'une liste. `items` est la page affichée : `selected` n'en contient que
// des éléments visibles (un id resté d'une autre page est ignoré), et la page vide la
// sélection quand la page, le tri ou un filtre change (`clear`).
export function useSelection<T extends { id: string }>(items: T[]) {
  const [ids, setIds] = useState<ReadonlySet<string>>(NOTHING)

  const selected = useMemo(
    () => items.filter((item) => ids.has(item.id)),
    [items, ids]
  )

  return {
    selected,
    // Tous les éléments de la page affichée sont cochés (une liste vide n'est jamais « tout »).
    allSelected: items.length > 0 && selected.length === items.length,
    isSelected: (id: string) => ids.has(id),
    toggle: (id: string) =>
      setIds((previous) => {
        const next = new Set(previous)
        if (!next.delete(id)) next.add(id)
        return next
      }),
    // Coche toute la page affichée (pas les pages d'avant : `items` est la page courante).
    selectAll: () => setIds(new Set(items.map((item) => item.id))),
    clear: () => setIds(NOTHING),
  }
}
