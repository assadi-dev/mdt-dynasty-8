import { describe, expect, test } from "vitest"

import { mapWithLimit } from "../map-with-limit"

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("mapWithLimit", () => {
  test("rend le résultat de chaque élément dans l'ordre des éléments, quel que soit l'ordre de fin", async () => {
    // Le premier élément finit le dernier.
    const delays = [30, 5, 15]
    const results = await mapWithLimit(delays, 3, async (delay) => {
      await new Promise((resolve) => setTimeout(resolve, delay))
      return delay * 2
    })
    expect(results).toEqual([60, 10, 30])
  })

  test("ne lance jamais plus de `limit` tâches à la fois, et les lance toutes", async () => {
    let running = 0
    let peak = 0
    let done = 0
    await mapWithLimit(
      Array.from({ length: 10 }, (_, i) => i),
      3,
      async () => {
        running++
        peak = Math.max(peak, running)
        await tick()
        running--
        done++
      }
    )
    expect(peak).toBe(3)
    expect(done).toBe(10)
  })

  test("la tâche reçoit l'élément et son rang", async () => {
    const seen: [string, number][] = []
    await mapWithLimit(["a", "b", "c"], 2, async (item, index) => {
      seen.push([item, index])
    })
    expect(seen.sort()).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 2],
    ])
  })

  test("une limite plus grande que la liste, ou une liste vide, ne pose pas de problème", async () => {
    expect(await mapWithLimit([1, 2], 10, async (n) => n + 1)).toEqual([2, 3])
    expect(await mapWithLimit([], 3, async () => 1)).toEqual([])
  })
})
