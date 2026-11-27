"use client"

import { useMemo, useState } from "react"

// Les lignes cochées d'un tableau paginé côté serveur. La sélection (`selectedIds`, de `useDataTable`) couvre
// toutes les pages, alors que l'API ne rend que la page affichée, et les actions groupées ont besoin des lignes
// elles-mêmes : on prend celle de la page quand elle y est (donc à jour), sinon la copie gardée en mémoire depuis
// la dernière fois qu'elle y était. Rien n'est écrit dans le navigateur.
//
// `rows` : la page affichée, dont les objets gardent leur référence d'un rendu à l'autre (ceux de la requête).
export function useSelectedRows<T extends { id: string }>(
  selectedIds: readonly string[],
  rows: readonly T[]
) {
  const [copies, setCopies] = useState<ReadonlyMap<string, T>>(() => new Map())

  const { selected, offPageCount } = useMemo(() => {
    const page = new Map(rows.map((row) => [row.id, row]))
    const selected: T[] = []
    let offPageCount = 0
    for (const id of selectedIds) {
      const onPage = page.get(id)
      const row = onPage ?? copies.get(id)
      if (!row) continue
      selected.push(row)
      if (!onPage) offPageCount += 1
    }
    return { selected, offPageCount }
  }, [selectedIds, rows, copies])

  // Les copies suivent la sélection : ajoutées, rafraîchies ou oubliées pendant le rendu, sans effet à
  // synchroniser. Une fois à jour, la condition est fausse.
  if (
    selected.length !== copies.size ||
    selected.some((row) => copies.get(row.id) !== row)
  ) {
    setCopies(new Map(selected.map((row) => [row.id, row])))
  }

  return {
    // Les lignes cochées, toutes pages confondues.
    selected,
    // Combien d'entre elles ne sont pas sur la page affichée.
    offPageCount,
  }
}
