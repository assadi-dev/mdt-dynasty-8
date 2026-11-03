import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { InstallAppContextType } from "@/components/shared/Pwa/install-app-context"

const installApp = vi.hoisted(() => ({
  state: {} as InstallAppContextType,
}))
vi.mock("@/hooks/use-install-app", () => ({
  useInstallApp: () => installApp.state,
}))

import { InstallAppCard } from "../components/preferences/install-app-card"

const install = vi.fn()

function setState(state: Partial<InstallAppContextType>) {
  installApp.state = {
    status: "unavailable",
    isInstalling: false,
    install,
    ...state,
  }
}

const button = () => screen.queryByRole("button", { name: /Installer|Installation/ })

beforeEach(() => {
  vi.resetAllMocks()
  setState({})
})

describe("Installer le MDT", () => {
  test("a son titre et explique ce que l'installation apporte", () => {
    setState({ status: "available" })
    render(<InstallAppCard />)
    expect(
      screen.getByRole("heading", { name: "Installer le MDT" })
    ).toBeInTheDocument()
    expect(screen.getByText(/sans barre d'adresse/)).toBeInTheDocument()
  })

  test("installation proposée : le bouton « Installer » la lance", () => {
    setState({ status: "available" })
    render(<InstallAppCard />)
    expect(button()).toBeEnabled()
    fireEvent.click(button()!)
    expect(install).toHaveBeenCalledTimes(1)
  })

  test("pendant la fenêtre du navigateur : bouton désactivé, « Installation… »", () => {
    setState({ status: "available", isInstalling: true })
    render(<InstallAppCard />)
    expect(button()).toBeDisabled()
    expect(button()).toHaveTextContent("Installation…")
  })

  test("navigateur sans installation : bouton désactivé et pourquoi", () => {
    setState({ status: "unavailable" })
    render(<InstallAppCard />)
    expect(button()).toBeDisabled()
    expect(
      screen.getByText(/ne propose pas l'installation pour l'instant/)
    ).toBeInTheDocument()
  })

  test("avant la lecture du navigateur : bouton désactivé, sans explication", () => {
    setState({ status: "checking" })
    render(<InstallAppCard />)
    expect(button()).toBeDisabled()
    expect(
      screen.queryByText(/ne propose pas l'installation/)
    ).not.toBeInTheDocument()
  })

  test("déjà installée : pas de bouton, un constat", () => {
    setState({ status: "installed" })
    render(<InstallAppCard />)
    expect(button()).not.toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent(
      "MDT installé sur cet appareil"
    )
  })

  test("iPhone / iPad : pas de bouton, les trois étapes de Safari", () => {
    setState({ status: "ios" })
    render(<InstallAppCard />)
    expect(button()).not.toBeInTheDocument()
    const steps = screen.getAllByRole("listitem")
    expect(steps.map((step) => step.textContent)).toEqual([
      "Touchez Partager",
      "Choisissez « Sur l'écran d'accueil »",
      "Touchez Ajouter",
    ])
  })
})
