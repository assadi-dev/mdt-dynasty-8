import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"

import {
  LoginCheckButton,
  type LoginCheckStatus,
} from "../components/form/login-check-button"

const { checkLogin } = EMPLOYEE.form

const button = () => screen.getByRole("button", { name: /./ })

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
    expect(button()).toBeEnabled()
    expect(button()).toHaveAttribute("aria-busy", "false")
    fireEvent.click(button())
    expect(onCheck).toHaveBeenCalledTimes(1)
  })

  test("en attente : le spinner de l'app, bouton occupé et inactif (pas de double envoi)", () => {
    const onCheck = vi.fn()
    render(<LoginCheckButton status="pending" onCheck={onCheck} />)
    expect(button()).toBeDisabled()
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
    render(<LoginCheckButton status="idle" onCheck={vi.fn()} disabled />)
    expect(button()).toBeDisabled()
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

  test("sous sm le mot reste lu mais invisible ; dès sm la largeur est fixe", () => {
    render(<LoginCheckButton status="idle" onCheck={vi.fn()} />)
    expect(screen.getByText(checkLogin.idle)).toHaveClass("max-sm:sr-only")
    expect(button()).toHaveClass("max-sm:size-7", "sm:w-[104px]")
  })
})
