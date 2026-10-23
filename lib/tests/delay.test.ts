// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { wait } from "../delay"

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("wait", () => {
  test("rend true une fois le délai écoulé, ni avant ni après", async () => {
    let result: boolean | undefined
    void wait(1500).then((value) => (result = value))

    await vi.advanceTimersByTimeAsync(1499)
    expect(result).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(result).toBe(true)
  })

  test("un signal annulé pendant l'attente rend false tout de suite, sans attendre la fin du délai", async () => {
    const controller = new AbortController()
    let result: boolean | undefined
    void wait(1500, controller.signal).then((value) => (result = value))

    await vi.advanceTimersByTimeAsync(400)
    expect(result).toBeUndefined()
    controller.abort()
    await vi.advanceTimersByTimeAsync(0)
    expect(result).toBe(false)
  })

  test("annuler libère le minuteur : rien ne reste en attente", async () => {
    const controller = new AbortController()
    void wait(1500, controller.signal)
    expect(vi.getTimerCount()).toBe(1)
    controller.abort()
    expect(vi.getTimerCount()).toBe(0)
  })

  test("un signal déjà annulé ne fait rien attendre et ne crée aucun minuteur", async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(wait(1500, controller.signal)).resolves.toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  test("sans signal, il attend simplement", async () => {
    let result: boolean | undefined
    void wait(10).then((value) => (result = value))
    await vi.advanceTimersByTimeAsync(10)
    expect(result).toBe(true)
  })

  test("un délai écoulé retire son écouteur : annuler ensuite ne change pas le résultat", async () => {
    const controller = new AbortController()
    let result: boolean | undefined
    void wait(100, controller.signal).then((value) => (result = value))
    await vi.advanceTimersByTimeAsync(100)
    controller.abort()
    await vi.advanceTimersByTimeAsync(0)
    expect(result).toBe(true)
  })
})
