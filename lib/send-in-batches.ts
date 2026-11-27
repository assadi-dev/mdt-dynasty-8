import { LIST } from "@/constants/list"
import { userFacingMessage } from "@/lib/http-error-message"

// Le résultat d'une action sur plusieurs éléments (`convention-api.md` §4.1).
export type ManyResult = {
  success: string[]
  fail: { id: string; reason: string }[]
}

// Une action groupée sur plus d'ids que l'API n'en accepte d'un coup (`batchSize`, le `*_MANY_*_MAX` de la feature)
// part en plusieurs requêtes, **l'une après l'autre**, et rend un seul résultat : l'appelant ne voit pas la
// découpe.
//
// Le premier lot qui lève (demande refusée, API injoignable) fait lever l'ensemble, comme une requête seule : rien
// n'est encore fait. Un lot suivant qui lève ne le peut plus (les précédents sont appliqués) : ses ids passent dans
// `fail` avec leur raison, et les lots restants partent quand même.
export async function sendInBatches(
  ids: string[],
  batchSize: number,
  send: (batch: string[]) => Promise<ManyResult>
): Promise<ManyResult> {
  // Un seul lot : la demande part telle quelle, vide comprise (l'API la refuse avec son message).
  if (ids.length <= batchSize) return send(ids)

  // Un id répété dans deux lots serait traité deux fois, le second en échec.
  const unique = [...new Set(ids)]
  const result: ManyResult = { success: [], fail: [] }

  for (let start = 0; start < unique.length; start += batchSize) {
    const batch = unique.slice(start, start + batchSize)
    try {
      const { success, fail } = await send(batch)
      result.success.push(...success)
      result.fail.push(...fail)
    } catch (error) {
      if (start === 0) throw error
      const reason = userFacingMessage(error) ?? LIST.selection.interrupted
      result.fail.push(...batch.map((id) => ({ id, reason })))
    }
  }

  return result
}
