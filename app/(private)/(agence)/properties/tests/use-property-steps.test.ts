import { act, renderHook } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { usePropertySteps } from "../hooks/use-property-steps"
import { LAST_PROPERTY_STEP } from "../types/property-step"

function setup(
  options: {
    valid?: boolean
    initialReached?: number
  } = {}
) {
  const validateStep = vi.fn(async () => options.valid ?? true)
  const onStepChange = vi.fn()
  const hook = renderHook(() =>
    usePropertySteps({
      validateStep,
      initialReached: options.initialReached,
      onStepChange,
    })
  )
  return { ...hook, validateStep, onStepChange }
}

describe("usePropertySteps", () => {
  test("démarre à la première étape, vers l'avant, rien d'atteint au-delà", () => {
    const { result } = setup()

    expect(result.current).toMatchObject({
      current: 0,
      reached: 0,
      direction: 1,
      blockedCount: 0,
      isFirst: true,
      isLast: false,
      count: 4,
    })
  })

  describe("next", () => {
    test("valide l'étape courante, puis avance et mémorise l'étape atteinte", async () => {
      const { result, validateStep, onStepChange } = setup()

      let moved = false
      await act(async () => {
        moved = await result.current.next()
      })

      expect(moved).toBe(true)
      expect(validateStep).toHaveBeenCalledWith(0)
      expect(result.current).toMatchObject({
        current: 1,
        reached: 1,
        direction: 1,
        isFirst: false,
      })
      expect(onStepChange).toHaveBeenCalledWith(1)
    })

    test("reste sur l'étape et compte le refus quand la validation échoue", async () => {
      const { result, onStepChange } = setup({ valid: false })

      let moved = true
      await act(async () => {
        moved = await result.current.next()
      })
      await act(async () => {
        await result.current.next()
      })

      expect(moved).toBe(false)
      expect(result.current).toMatchObject({ current: 0, blockedCount: 2 })
      expect(onStepChange).not.toHaveBeenCalled()
    })

    test("un déplacement remet le compte des refus à zéro", async () => {
      const { result, validateStep } = setup()
      validateStep.mockResolvedValueOnce(false)

      await act(async () => {
        await result.current.next()
      })
      expect(result.current.blockedCount).toBe(1)
      await act(async () => {
        await result.current.next()
      })

      expect(result.current).toMatchObject({ current: 1, blockedCount: 0 })
    })

    test("à la dernière étape il ne valide rien et ne bouge pas", async () => {
      const { result, validateStep } = setup({
        initialReached: LAST_PROPERTY_STEP,
      })
      act(() => result.current.goTo(LAST_PROPERTY_STEP))
      validateStep.mockClear()

      let moved = true
      await act(async () => {
        moved = await result.current.next()
      })

      expect(moved).toBe(false)
      expect(validateStep).not.toHaveBeenCalled()
      expect(result.current).toMatchObject({
        current: LAST_PROPERTY_STEP,
        isLast: true,
      })
    })
  })

  describe("previous", () => {
    test("revient en arrière, dans l'autre sens, sans valider ni oublier l'étape atteinte", async () => {
      const { result, validateStep } = setup()
      await act(async () => {
        await result.current.next()
      })
      validateStep.mockClear()

      act(() => result.current.previous())

      expect(result.current).toMatchObject({
        current: 0,
        reached: 1,
        direction: -1,
      })
      expect(validateStep).not.toHaveBeenCalled()
    })

    test("à la première étape il ne fait rien", () => {
      const { result, onStepChange } = setup()

      act(() => result.current.previous())

      expect(result.current.current).toBe(0)
      expect(onStepChange).not.toHaveBeenCalled()
    })
  })

  describe("goTo (les pastilles)", () => {
    test("mène à une étape déjà atteinte, sans validation, dans le bon sens", async () => {
      const { result, validateStep } = setup()
      await act(async () => {
        await result.current.next()
      })
      await act(async () => {
        await result.current.next()
      })
      validateStep.mockClear()

      act(() => result.current.goTo(0))
      expect(result.current).toMatchObject({ current: 0, direction: -1 })

      // L'étape 3 a été atteinte : on peut y retourner, en avant cette fois.
      act(() => result.current.goTo(2))
      expect(result.current).toMatchObject({ current: 2, direction: 1 })
      expect(validateStep).not.toHaveBeenCalled()
    })

    test("refuse de sauter vers une étape pas encore atteinte", () => {
      const { result, onStepChange } = setup()

      act(() => result.current.goTo(2))

      expect(result.current.current).toBe(0)
      expect(onStepChange).not.toHaveBeenCalled()
    })

    test("ignore l'étape courante et les indices hors des étapes", () => {
      const { result, onStepChange } = setup({ initialReached: 3 })

      act(() => result.current.goTo(0))
      act(() => result.current.goTo(-1))
      act(() => result.current.goTo(9))

      expect(result.current.current).toBe(0)
      expect(onStepChange).not.toHaveBeenCalled()
    })

    test("une modification part d'un bien complet : toutes les étapes sont atteignables", () => {
      const { result } = setup({ initialReached: LAST_PROPERTY_STEP })

      act(() => result.current.goTo(3))

      expect(result.current).toMatchObject({ current: 3, isLast: true })
    })
  })

  test("signalBlocked compte un refus venu d'ailleurs (l'envoi final)", () => {
    const { result } = setup()

    act(() => result.current.signalBlocked())

    expect(result.current.blockedCount).toBe(1)
  })
})
