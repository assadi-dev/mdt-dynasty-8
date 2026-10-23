import { renderHook } from "@testing-library/react"
import { useAnimate, useReducedMotion } from "motion/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { SHAKE_KEYFRAMES, useShakeOnError } from "../use-shake-on-error"

// `animate` est simulé : on vérifie ce qui est demandé à Motion (quoi, à qui, quand), pas le rendu.
vi.mock("motion/react", () => ({
  useAnimate: vi.fn(),
  useReducedMotion: vi.fn(),
}))

const animate = vi.fn()
const element = document.createElement("form")
const scope = { current: element }

function render(error: string | null) {
  return renderHook(({ error }) => useShakeOnError<HTMLFormElement>(error), {
    initialProps: { error },
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(useAnimate).mockReturnValue([scope, animate] as never)
  vi.mocked(useReducedMotion).mockReturnValue(false)
})

describe("useShakeOnError", () => {
  test("la secousse est celle du formulaire de connexion : un aller-retour qui s'amortit, en 0,5 s", () => {
    expect(SHAKE_KEYFRAMES).toEqual([0, -10, 10, -7, 7, -3, 0])
    render("Cet email est déjà utilisé.")

    expect(animate).toHaveBeenCalledTimes(1)
    expect(animate).toHaveBeenCalledWith(
      element,
      { x: [0, -10, 10, -7, 7, -3, 0] },
      { duration: 0.5, ease: "easeOut" }
    )
  })

  test("sans refus, rien ne bouge", () => {
    render(null)
    expect(animate).not.toHaveBeenCalled()
  })

  test("un refus qui apparaît après coup secoue l'élément", () => {
    const { rerender } = render(null)
    rerender({ error: "Refusé." })
    expect(animate).toHaveBeenCalledTimes(1)
  })

  test("deux refus identiques de suite secouent deux fois, pourvu que l'erreur repasse par null", () => {
    const { rerender } = render("Cet email est déjà utilisé.")
    rerender({ error: null })
    rerender({ error: "Cet email est déjà utilisé." })
    expect(animate).toHaveBeenCalledTimes(2)
  })

  test("un nouveau rendu avec le même refus ne secoue pas de nouveau", () => {
    const { rerender } = render("Refusé.")
    rerender({ error: "Refusé." })
    rerender({ error: "Refusé." })
    expect(animate).toHaveBeenCalledTimes(1)
  })

  test("un autre message secoue à nouveau", () => {
    const { rerender } = render("Premier refus.")
    rerender({ error: "Second refus." })
    expect(animate).toHaveBeenCalledTimes(2)
  })

  test("sous prefers-reduced-motion, rien ne bouge : l'alerte seule signale le refus", () => {
    vi.mocked(useReducedMotion).mockReturnValue(true)
    render("Refusé.")
    expect(animate).not.toHaveBeenCalled()
  })

  test("sans élément posé (le ref n'est pas encore attaché), rien n'est demandé à Motion", () => {
    vi.mocked(useAnimate).mockReturnValue([{ current: null }, animate] as never)
    render("Refusé.")
    expect(animate).not.toHaveBeenCalled()
  })

  test("rend le scope de Motion, à poser sur l'élément par ref", () => {
    const { result } = render(null)
    expect(result.current).toBe(scope)
  })
})
