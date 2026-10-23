import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"

import {
  LoginCheckButton,
  type LoginCheckStatus,
} from "../components/form/login-check-button"

const { checkLogin } = EMPLOYEE.form

const button = () => screen.getByRole("button", { name: /./ })

const STATE_LABEL = {
  idle: checkLogin.idle,
  pending: checkLogin.pending,
  success: checkLogin.success,
  error: checkLogin.error,
} satisfies Record<LoginCheckStatus, string>

describe("LoginCheckButton", () => {
  test.each([
    ["idle", checkLogin.idle],
    ["pending", checkLogin.pending],
    ["success", checkLogin.success],
    ["error", checkLogin.error],
  ] satisfies [LoginCheckStatus, string][])(
    "état %s : le texte « %s » et son état lisible",
    (status, label) => {
      render(<LoginCheckButton status={status} onCheck={vi.fn()} />)
      expect(button()).toHaveTextContent(label)
      expect(button()).toHaveAttribute("data-status", status)
      expect(button()).toHaveAttribute("type", "button")
    }
  )

  test("au repos : actif, un clic lance la vérification", () => {
    const onCheck = vi.fn()
    render(<LoginCheckButton status="idle" onCheck={onCheck} />)
    expect(button()).not.toHaveAttribute("aria-disabled")
    expect(button()).toHaveAttribute("aria-busy", "false")
    fireEvent.click(button())
    expect(onCheck).toHaveBeenCalledTimes(1)
  })

  test("en attente : le spinner de l'app, bouton occupé et inactif (pas de double envoi)", () => {
    const onCheck = vi.fn()
    render(<LoginCheckButton status="pending" onCheck={onCheck} />)
    // `aria-disabled`, pas `disabled` : celui de `TooltipTrigger` ne désactive que l'info-bulle.
    expect(button()).toHaveAttribute("aria-disabled", "true")
    expect(button()).toHaveAttribute("aria-busy", "true")
    // `LoaderSpinner` porte `animate-spin` : jamais une autre icône tournante (règle 19).
    expect(button().querySelector("svg.animate-spin")).not.toBeNull()
    fireEvent.click(button())
    expect(onCheck).not.toHaveBeenCalled()
  })

  test("après un résultat, un clic revérifie (succès comme refus)", () => {
    const onCheck = vi.fn()
    const { rerender } = render(
      <LoginCheckButton status="success" onCheck={onCheck} />
    )
    fireEvent.click(button())
    rerender(<LoginCheckButton status="error" onCheck={onCheck} />)
    fireEvent.click(button())
    expect(onCheck).toHaveBeenCalledTimes(2)
  })

  test("le succès est vert, le refus corail, l'attente dorée : trois couleurs distinctes", () => {
    const { rerender } = render(
      <LoginCheckButton status="success" onCheck={vi.fn()} />
    )
    expect(button()).toHaveClass("bg-emerald-400/16", "text-emerald-300")
    rerender(<LoginCheckButton status="error" onCheck={vi.fn()} />)
    expect(button()).toHaveClass("bg-lux-alert/16", "text-lux-alert-soft")
    expect(button()).not.toHaveClass("bg-emerald-400/16")
    rerender(<LoginCheckButton status="pending" onCheck={vi.fn()} />)
    expect(button()).toHaveClass("bg-lux-gold/12", "text-lux-gold")
  })

  test("désactivé par le formulaire (envoi en cours) : inactif même au repos", () => {
    const onCheck = vi.fn()
    render(<LoginCheckButton status="idle" onCheck={onCheck} disabled />)
    expect(button()).toHaveAttribute("aria-disabled", "true")
    expect(button()).toHaveClass("opacity-60")
    fireEvent.click(button())
    expect(onCheck).not.toHaveBeenCalled()
  })

  test("le succès est annoncé à un lecteur d'écran, pas les autres états", () => {
    const { rerender } = render(
      <LoginCheckButton status="idle" onCheck={vi.fn()} />
    )
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
    rerender(<LoginCheckButton status="success" onCheck={vi.fn()} />)
    expect(screen.getByRole("status")).toHaveTextContent(
      checkLogin.successMessage
    )
    rerender(<LoginCheckButton status="error" onCheck={vi.fn()} />)
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })

  test("largeur fixe quel que soit l'état (il ne bouge pas quand le texte change), et le mot est toujours visible", () => {
    const { rerender } = render(
      <LoginCheckButton status="idle" onCheck={vi.fn()} />
    )
    for (const status of ["idle", "pending", "success", "error"] as const) {
      rerender(<LoginCheckButton status={status} onCheck={vi.fn()} />)
      expect(button()).toHaveClass("w-[104px]", "h-6")
      // Plus de repli en icône : le bouton est sur la ligne du libellé, il a la place.
      expect(screen.getByText(STATE_LABEL[status])).not.toHaveClass("sr-only")
    }
  })

  describe("info-bulle", () => {
    const hoverWithMouse = (element: HTMLElement) => {
      const mouse = { pointerType: "mouse" }
      fireEvent.pointerEnter(element, mouse)
      fireEvent.mouseEnter(element)
      fireEvent.pointerMove(element, mouse)
      fireEvent.mouseMove(element)
    }
    const tooltip = () =>
      screen.queryByText(checkLogin.tooltip, {
        selector: '[data-slot="tooltip-content"]',
      })

    test("« Vérifier la validité de l'email » s'ouvre au survol, et pas avant", async () => {
      render(<LoginCheckButton status="idle" onCheck={vi.fn()} />)
      expect(tooltip()).not.toBeInTheDocument()

      hoverWithMouse(button())

      await waitFor(() => expect(tooltip()).toBeInTheDocument(), {
        timeout: 3000,
      })
      expect(checkLogin.tooltip).toBe("Vérifier la validité de l'email")
    })

    test("elle reste disponible après un résultat : « Disponible » comme « Indisponible » se revérifient", async () => {
      render(<LoginCheckButton status="success" onCheck={vi.fn()} />)
      hoverWithMouse(button())
      await waitFor(() => expect(tooltip()).toBeInTheDocument(), {
        timeout: 3000,
      })
    })
  })
})
