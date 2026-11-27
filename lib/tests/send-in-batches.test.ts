import { describe, expect, test, vi } from "vitest"

import { LIST } from "@/constants/list"
import { Conflict, InternalError } from "@/core/http/http-errors"
import { sendInBatches, type ManyResult } from "@/lib/send-in-batches"

const ids = (count: number) =>
  Array.from({ length: count }, (_, index) => `id-${index + 1}`)

const succeed = async (batch: string[]): Promise<ManyResult> => ({
  success: batch,
  fail: [],
})

describe("sendInBatches", () => {
  test("jusqu'à la taille d'un lot : une seule demande, telle quelle", async () => {
    const send = vi.fn(succeed)
    const requested = ids(100)

    await expect(sendInBatches(requested, 100, send)).resolves.toEqual({
      success: requested,
      fail: [],
    })
    expect(send).toHaveBeenCalledExactlyOnceWith(requested)
  })

  test("une sélection vide part quand même : c'est l'API qui la refuse", async () => {
    const send = vi.fn(succeed)
    await sendInBatches([], 100, send)
    expect(send).toHaveBeenCalledExactlyOnceWith([])
  })

  test("au-delà : des lots dans l'ordre, un seul résultat", async () => {
    const requested = ids(250)
    const send = vi.fn(async (batch: string[]): Promise<ManyResult> => ({
      success: batch.slice(1),
      fail: [{ id: batch[0], reason: "Introuvable." }],
    }))

    const result = await sendInBatches(requested, 100, send)

    expect(send.mock.calls.map(([batch]) => batch.length)).toEqual([
      100, 100, 50,
    ])
    expect(send.mock.calls.flatMap(([batch]) => batch)).toEqual(requested)
    expect(result.success).toHaveLength(247)
    expect(result.fail.map(({ id }) => id)).toEqual([
      "id-1",
      "id-101",
      "id-201",
    ])
  })

  test("les lots partent l'un après l'autre", async () => {
    let running = 0
    let mostAtOnce = 0
    await sendInBatches(ids(5), 2, async (batch) => {
      running += 1
      mostAtOnce = Math.max(mostAtOnce, running)
      await Promise.resolve()
      running -= 1
      return succeed(batch)
    })
    expect(mostAtOnce).toBe(1)
  })

  test("un id répété ne part qu'une fois", async () => {
    const send = vi.fn(succeed)
    await sendInBatches(["a", "b", "a", "c"], 2, send)
    expect(send.mock.calls.map(([batch]) => batch)).toEqual([["a", "b"], ["c"]])
  })

  test("le premier lot refusé fait lever, et rien d'autre ne part", async () => {
    const refusal = new Conflict("Zone inconnue.")
    const send = vi.fn().mockRejectedValue(refusal)

    await expect(sendInBatches(ids(5), 2, send)).rejects.toBe(refusal)
    expect(send).toHaveBeenCalledTimes(1)
  })

  test("un lot suivant refusé : ses ids échouent avec le message, les autres partent", async () => {
    const send = vi
      .fn(succeed)
      .mockImplementationOnce(succeed)
      .mockRejectedValueOnce(new Conflict("Déjà suspendu."))

    const result = await sendInBatches(ids(5), 2, send)

    expect(send).toHaveBeenCalledTimes(3)
    expect(result).toEqual({
      success: ["id-1", "id-2", "id-5"],
      fail: [
        { id: "id-3", reason: "Déjà suspendu." },
        { id: "id-4", reason: "Déjà suspendu." },
      ],
    })
  })

  test.each([
    ["une panne serveur", new InternalError("détail technique")],
    ["un réseau coupé", new TypeError("fetch failed")],
  ])("un lot suivant perdu (%s) : une raison générique", async (_, error) => {
    const send = vi
      .fn(succeed)
      .mockImplementationOnce(succeed)
      .mockRejectedValueOnce(error)

    const result = await sendInBatches(ids(3), 2, send)

    expect(result.fail).toEqual([
      { id: "id-3", reason: LIST.selection.interrupted },
    ])
  })
})
