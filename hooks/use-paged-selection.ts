"use client"

import { useMemo, useState } from "react"

import { useSelectedRows } from "@/hooks/use-selected-rows"

const NOTHING: ReadonlySet<string> = new Set()

// La sélection d'une liste en cartes paginée côté serveur, **conservée d'une page à l'autre** (`useSelection`, lui,
// ne porte que sur la page affichée). Même règle que les tableaux : elle vit en mémoire, et `scope`, qui résume la
// recherche et les filtres, l'efface quand il change, la liste n'étant plus la même.
//
// `items` : la page affichée, dont les objets gardent leur référence d'un rendu à l'autre (ceux de la requête).
export function usePagedSelection<T extends { id: string }>(
  items: T[],
  scope: string
) {
  const [selection, setSelection] = useState({ scope, ids: NOTHING })
  // Effacée pendant le rendu, pas seulement masquée : elle reviendrait avec la même recherche.
  if (selection.scope !== scope) setSelection({ scope, ids: NOTHING })
  const ids = selection.scope === scope ? selection.ids : NOTHING

  const selectedIds = useMemo(() => [...ids], [ids])
  const selected = useSelectedRows(selectedIds, items)

  const change = (update: (next: Set<string>) => void) =>
    setSelection((previous) => {
      const next = new Set(previous.ids)
      update(next)
      return { ...previous, ids: next }
    })

  return {
    // Les éléments cochés, toutes pages confondues.
    selected,
    // Tous les éléments de la page affichée sont cochés (une liste vide n'est jamais « tout »).
    allSelected: items.length > 0 && items.every((item) => ids.has(item.id)),
    isSelected: (id: string) => ids.has(id),
    toggle: (id: string) =>
      change((next) => {
        if (!next.delete(id)) next.add(id)
      }),
    // La page affichée seulement, comme « tout cocher » d'un tableau : les autres pages ne bougent pas.
    selectPage: () =>
      change((next) => items.forEach((item) => next.add(item.id))),
    unselectPage: () =>
      change((next) => items.forEach((item) => next.delete(item.id))),
    clear: () => setSelection((previous) => ({ ...previous, ids: NOTHING })),
  }
}
