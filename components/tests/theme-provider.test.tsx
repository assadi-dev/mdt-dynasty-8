import { fireEvent, render } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

const nextThemes = vi.hoisted(() => ({
  props: undefined as Record<string, unknown> | undefined,
  resolvedTheme: "dynasty" as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock("next-themes", () => ({
  ThemeProvider: ({
    children,
    ...props
  }: { children: React.ReactNode } & Record<string, unknown>) => {
    nextThemes.props = props
    return <>{children}</>
  },
  useTheme: () => ({
    resolvedTheme: nextThemes.resolvedTheme,
    setTheme: nextThemes.setTheme,
  }),
}))

import { ThemeProvider } from "../theme-provider"

const pressD = () => fireEvent.keyDown(window, { key: "d" })

beforeEach(() => {
  vi.resetAllMocks()
  nextThemes.props = undefined
  nextThemes.resolvedTheme = "dynasty"
})

describe("ThemeProvider", () => {
  test("dynasty est le thème par défaut, posé en classe sur <html>", () => {
    render(<ThemeProvider>{null}</ThemeProvider>)
    expect(nextThemes.props).toMatchObject({
      attribute: "class",
      defaultTheme: "dynasty",
      enableSystem: true,
    })
  })

  test("connaît Clair, Sombre et Dynasty (« system » vient d'enableSystem)", () => {
    render(<ThemeProvider>{null}</ThemeProvider>)
    expect(nextThemes.props?.themes).toEqual(["light", "dark", "dynasty"])
  })

  test("la touche D passe au sombre", () => {
    render(<ThemeProvider>{null}</ThemeProvider>)
    pressD()
    expect(nextThemes.setTheme).toHaveBeenCalledWith("dark")
  })

  test("la touche D, depuis le sombre, revient au thème d'où l'on est parti", () => {
    nextThemes.resolvedTheme = "light"
    const { rerender } = render(<ThemeProvider>{null}</ThemeProvider>)
    pressD()
    expect(nextThemes.setTheme).toHaveBeenLastCalledWith("dark")

    nextThemes.resolvedTheme = "dark"
    rerender(<ThemeProvider>{null}</ThemeProvider>)
    pressD()
    expect(nextThemes.setTheme).toHaveBeenLastCalledWith("light")
  })

  test("la touche D, depuis un sombre d'origine, revient à dynasty", () => {
    nextThemes.resolvedTheme = "dark"
    render(<ThemeProvider>{null}</ThemeProvider>)
    pressD()
    expect(nextThemes.setTheme).toHaveBeenCalledWith("dynasty")
  })

  test("la frappe dans un champ n'y touche pas", () => {
    render(
      <ThemeProvider>
        <input aria-label="nom" />
      </ThemeProvider>
    )
    const input = document.querySelector("input") as HTMLInputElement
    fireEvent.keyDown(input, { key: "d" })
    expect(nextThemes.setTheme).not.toHaveBeenCalled()
  })
})
