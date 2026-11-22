// Les lignes lues **avant** une écriture groupée que l'écriture a réellement traitées, dans l'ordre de la demande (`ids`). La base
// rend ses lignes et ses ids traités dans son ordre, pas dans celui de la demande ; une ligne absente de la lecture (créée entre-temps)
// n'y figure pas non plus. Sert au journal d'audit : une ligne par élément traité.
export function processedRows<T extends { id: string }>(
  ids: string[],
  rows: T[],
  processed: Set<string>
): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    return row && processed.has(id) ? [row] : []
  })
}
