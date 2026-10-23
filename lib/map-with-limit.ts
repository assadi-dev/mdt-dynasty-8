// Le résultat de chaque élément, dans l'ordre des éléments, en lançant au plus `limit` tâches à la fois :
// la file se vide à mesure que les tâches finissent. `task` ne doit pas rejeter (il rend son échec comme
// une valeur) : un rejet laisserait les autres tâches partir derrière une erreur déjà levée.
export async function mapWithLimit<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>
) {
  const results = new Array<R>(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await task(items[index], index)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  )
  return results
}
