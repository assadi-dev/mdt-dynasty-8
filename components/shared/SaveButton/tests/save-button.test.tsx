import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { SAVE_DELAY_MS, SaveButton } from "../save-button"

// L'horloge est simulée : l'attente de 1,5 s se joue en un instant, à la milliseconde près.
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const button = () => screen.getByRole("button")
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

describe("SaveButton", () => {
  test("l'attente par défaut est de 1,5 s", () => {
    expect(SAVE_DELAY_MS).toBe(1500)
  })

  test("au repos : « Enregistrer », actif, sans loader", () => {
    render(<SaveButton onSave={vi.fn()} />)

    expect(button()).toHaveTextContent("Enregistrer")
    expect(button()).toBeEnabled()
    expect(button()).not.toHaveAttribute("aria-busy")
    expect(button()).toHaveAttribute("type", "button")
    expect(document.querySelector(".animate-spin")).toBeNull()
  })

  test("au clic : le loader et « Enregistrement… » tout de suite, l'envoi seulement après 1,5 s", async () => {
    const onSave = vi.fn()
    render(<SaveButton onSave={onSave} />)

    fireEvent.click(button())
    await advance(0)

    expect(button()).toHaveTextContent("Enregistrement…")
    expect(button()).toBeDisabled()
    expect(button()).toHaveAttribute("aria-busy", "true")
    expect(document.querySelector(".animate-spin")).not.toBeNull()

    await advance(1499)
    expect(onSave).not.toHaveBeenCalled()

    await advance(1)
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  test("une fois l'envoi rendu, le bouton redevient disponible", async () => {
    render(<SaveButton onSave={vi.fn()} />)

    fireEvent.click(button())
    await advance(SAVE_DELAY_MS)

    expect(button()).toBeEnabled()
    expect(button()).toHaveTextContent("Enregistrer")
    expect(button()).not.toHaveAttribute("aria-busy")
  })

  test("un envoi asynchrone est attendu : le loader tient jusqu'à sa fin", async () => {
    let finish: () => void = () => {}
    const onSave = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve))
    )
    render(<SaveButton onSave={onSave} />)

    fireEvent.click(button())
    await advance(SAVE_DELAY_MS)
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(button()).toHaveAttribute("aria-busy", "true")

    await act(async () => finish())

    expect(button()).toBeEnabled()
  })

  test("`isPending` (la mutation de l'appelant) garde le loader après l'envoi", async () => {
    const { rerender } = render(<SaveButton onSave={vi.fn()} />)

    fireEvent.click(button())
    await advance(SAVE_DELAY_MS)
    rerender(<SaveButton onSave={vi.fn()} isPending />)

    expect(button()).toBeDisabled()
    expect(button()).toHaveTextContent("Enregistrement…")

    rerender(<SaveButton onSave={vi.fn()} isPending={false} />)
    expect(button()).toBeEnabled()
  })

  test("un second clic pendant l'attente n'envoie pas deux fois", async () => {
    const onSave = vi.fn()
    render(<SaveButton onSave={onSave} />)

    fireEvent.click(button())
    fireEvent.click(button())
    await advance(100)
    fireEvent.click(button())
    await advance(SAVE_DELAY_MS * 2)

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  describe("validation", () => {
    test("elle passe avant l'attente : refusée, rien n'attend ni ne part, le bouton reste disponible", async () => {
      const validate = vi.fn(() => false)
      const onSave = vi.fn()
      render(<SaveButton onSave={onSave} validate={validate} />)

      fireEvent.click(button())
      await advance(0)

      expect(validate).toHaveBeenCalledTimes(1)
      expect(button()).toBeEnabled()
      expect(button()).toHaveTextContent("Enregistrer")
      await advance(SAVE_DELAY_MS * 2)
      expect(onSave).not.toHaveBeenCalled()
    })

    test("acceptée, y compris de façon asynchrone : l'attente commence ensuite", async () => {
      const onSave = vi.fn()
      render(
        <SaveButton
          onSave={onSave}
          validate={async () => {
            await new Promise((resolve) => setTimeout(resolve, 300))
            return true
          }}
        />
      )

      fireEvent.click(button())
      await advance(300)
      expect(onSave).not.toHaveBeenCalled()

      // 1,5 s après la validation, pas après le clic.
      await advance(SAVE_DELAY_MS - 1)
      expect(onSave).not.toHaveBeenCalled()
      await advance(1)
      expect(onSave).toHaveBeenCalledTimes(1)
    })
  })

  test("`delay` change l'attente", async () => {
    const onSave = vi.fn()
    render(<SaveButton onSave={onSave} delay={200} />)

    fireEvent.click(button())
    await advance(199)
    expect(onSave).not.toHaveBeenCalled()
    await advance(1)

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  test("`onWaitingChange` dit quand l'attente commence et finit", async () => {
    const onWaitingChange = vi.fn()
    render(<SaveButton onSave={vi.fn()} onWaitingChange={onWaitingChange} />)

    fireEvent.click(button())
    await advance(0)
    expect(onWaitingChange).toHaveBeenLastCalledWith(true)

    await advance(SAVE_DELAY_MS)
    expect(onWaitingChange).toHaveBeenLastCalledWith(false)
    expect(onWaitingChange).toHaveBeenCalledTimes(2)
  })

  test("quitter la page pendant l'attente annule l'enregistrement", async () => {
    const onSave = vi.fn()
    const { unmount } = render(<SaveButton onSave={onSave} />)

    fireEvent.click(button())
    await advance(500)
    unmount()
    await advance(SAVE_DELAY_MS * 2)

    expect(onSave).not.toHaveBeenCalled()
  })

  test("inactif de l'extérieur, ou avec ses propres libellés et son habillage", () => {
    render(
      <SaveButton
        onSave={vi.fn()}
        disabled
        label="Sauvegarder"
        className="classe-perso"
      />
    )

    expect(button()).toBeDisabled()
    expect(button()).toHaveTextContent("Sauvegarder")
    expect(button()).toHaveClass("classe-perso")
  })
})
