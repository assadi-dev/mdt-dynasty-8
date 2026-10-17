import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { Pagination } from "../pagination"

function setup(props: Partial<Parameters<typeof Pagination>[0]> = {}) {
  const onPageChange = vi.fn()
  render(
    <Pagination
      page={2}
      pageSize={12}
      total={37}
      pageCount={4}
      onPageChange={onPageChange}
      {...props}
    />
  )
  return onPageChange
}

describe("Pagination", () => {
  test("affiche l'intervalle, le total et la page", () => {
    setup()
    expect(screen.getByText("13–24 sur 37")).toBeInTheDocument()
    expect(screen.getByText("Page 2 sur 4")).toBeInTheDocument()
  })

  test("la dernière page s'arrête au total", () => {
    setup({ page: 4 })
    expect(screen.getByText("37–37 sur 37")).toBeInTheDocument()
  })

  test("précédent et suivant changent de page", () => {
    const onPageChange = setup()
    fireEvent.click(screen.getByRole("button", { name: "Page précédente" }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)
    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }))
    expect(onPageChange).toHaveBeenLastCalledWith(3)
  })

  test("précédent est désactivé en première page, suivant en dernière", () => {
    setup({ page: 1 })
    expect(
      screen.getByRole("button", { name: "Page précédente" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeEnabled()
  })

  test("suivant est désactivé en dernière page", () => {
    setup({ page: 4 })
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeDisabled()
  })

  test("une liste vide s'affiche « Page 1 sur 1 »", () => {
    setup({ page: 1, total: 0, pageCount: 0 })
    expect(screen.getByText("0–0 sur 0")).toBeInTheDocument()
    expect(screen.getByText("Page 1 sur 1")).toBeInTheDocument()
  })
})
