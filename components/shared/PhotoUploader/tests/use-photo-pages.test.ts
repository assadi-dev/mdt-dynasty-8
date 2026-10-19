import { act, renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { usePhotoPages } from "../hooks/use-photo-pages"

const ids = (count: number) =>
  Array.from({ length: count }, (_, index) => `p${index}`)

function render(initial: string[], pageSize = 6) {
  return renderHook(
    ({ list, size }) => usePhotoPages({ ids: list, pageSize: size }),
    { initialProps: { list: initial, size: pageSize } }
  )
}

describe("usePhotoPages", () => {
  test("six photos tiennent sur une page : ni précédent ni suivant", () => {
    const { result } = render(ids(6))

    expect(result.current.pageCount).toBe(1)
    expect(result.current.hasPrevious).toBe(false)
    expect(result.current.hasNext).toBe(false)
  })

  test("une septième photo ouvre une deuxième page", () => {
    const { result } = render(ids(7))

    expect(result.current.pageCount).toBe(2)
    expect(result.current.page).toBe(0)
    expect(result.current.hasNext).toBe(true)
  })

  test("suivant et précédent feuillettent, sans dépasser les bords", () => {
    const { result } = render(ids(13))

    act(() => result.current.next())
    expect(result.current.page).toBe(1)
    act(() => result.current.next())
    act(() => result.current.next())
    expect(result.current.page).toBe(2)
    expect(result.current.hasNext).toBe(false)

    act(() => result.current.previous())
    act(() => result.current.previous())
    act(() => result.current.previous())
    expect(result.current.page).toBe(0)
  })

  test("des photos ajoutées amènent sur la page de la première arrivée", () => {
    const { result, rerender } = render(ids(6))

    rerender({ list: ids(8), size: 6 })

    expect(result.current.page).toBe(1)
  })

  test("des photos ajoutées sur la même page ne font pas changer de page", () => {
    const { result, rerender } = render(ids(3))

    rerender({ list: ids(5), size: 6 })

    expect(result.current.page).toBe(0)
  })

  test("la liste qui raccourcit ramène à la dernière page qui existe", () => {
    const { result, rerender } = render(ids(8))
    act(() => result.current.next())
    expect(result.current.page).toBe(1)

    rerender({ list: ids(6), size: 6 })

    expect(result.current.page).toBe(0)
    expect(result.current.pageCount).toBe(1)
  })

  test("un changement d'ordre garde la page", () => {
    const { result, rerender } = render(ids(8))
    act(() => result.current.next())

    rerender({ list: [...ids(8)].reverse(), size: 6 })

    expect(result.current.page).toBe(1)
  })

  test("`show` amène sur la page d'une position", () => {
    const { result } = render(ids(14))

    act(() => result.current.show(7))
    expect(result.current.page).toBe(1)
    act(() => result.current.show(13))
    expect(result.current.page).toBe(2)
    act(() => result.current.show(0))
    expect(result.current.page).toBe(0)
  })

  test("une taille de page plus petite garde visible la première photo affichée", () => {
    // Six par page, page 2 : les photos 7 à 12 (positions 6 à 11).
    const { result, rerender } = render(ids(14))
    act(() => result.current.next())
    expect(result.current.page).toBe(1)

    rerender({ list: ids(14), size: 4 })

    // Quatre par page : la position 6 est sur la page 2 (positions 4 à 7).
    expect(result.current.page).toBe(1)
    expect(result.current.pageCount).toBe(4)
  })

  test("une taille de page plus grande ramène vers le début sans sortir de la liste", () => {
    const { result, rerender } = render(ids(14), 4)
    act(() => result.current.show(13))
    expect(result.current.page).toBe(3)

    rerender({ list: ids(14), size: 6 })

    // La position 12 (début de la page 4) est sur la page 3 de six.
    expect(result.current.page).toBe(2)
    expect(result.current.pageCount).toBe(3)
  })

  test("quand la taille change, une seule page suffit : retour à la première", () => {
    const { result, rerender } = render(ids(8), 4)
    act(() => result.current.next())
    expect(result.current.page).toBe(1)

    rerender({ list: ids(8), size: 10 })

    expect(result.current.page).toBe(0)
    expect(result.current.pageCount).toBe(1)
  })
})
