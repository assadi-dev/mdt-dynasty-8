import { act, renderHook } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { usePhotoList } from "../hooks/use-photo-list"
import type { PhotoItem } from "../types"

const photos: PhotoItem[] = [
  { id: "a", name: "a.jpg" },
  { id: "b", name: "b.jpg" },
  { id: "c", name: "c.jpg" },
]

function render(value = photos) {
  const onChange = vi.fn()
  const hook = renderHook(() => usePhotoList({ value, onChange }))
  return { ...hook, onChange }
}

const lastIds = (onChange: ReturnType<typeof vi.fn>) =>
  (onChange.mock.lastCall![0] as PhotoItem[]).map((photo) => photo.id)

describe("usePhotoList", () => {
  test("ajoute à la suite, dans l'ordre", () => {
    const { result, onChange } = render()
    act(() => result.current.add([{ id: "d" }, { id: "e" }]))
    expect(lastIds(onChange)).toEqual(["a", "b", "c", "d", "e"])
  })

  test("ajouter rien n'appelle pas le parent", () => {
    const { result, onChange } = render()
    act(() => result.current.add([]))
    expect(onChange).not.toHaveBeenCalled()
  })

  test("retire une photo ; un id inconnu ne change rien", () => {
    const { result, onChange } = render()
    act(() => result.current.remove("b"))
    expect(lastIds(onChange)).toEqual(["a", "c"])

    onChange.mockClear()
    act(() => result.current.remove("zzz"))
    expect(onChange).not.toHaveBeenCalled()
  })

  test("deux retraits qui se suivent avant le rendu ne ressuscitent pas la première photo retirée", () => {
    const { result, onChange } = render()
    // Les deux appels partent de la même fonction, créée avant le premier retrait : c'est le cas de deux
    // animations de retrait qui se terminent l'une après l'autre.
    const { remove } = result.current

    act(() => {
      remove("a")
      remove("b")
    })

    expect(lastIds(onChange)).toEqual(["c"])
  })

  test("un ajout puis un retrait avant le rendu s'enchaînent", () => {
    const { result, onChange } = render()
    const { add, remove } = result.current

    act(() => {
      add([{ id: "d" }])
      remove("a")
    })

    expect(lastIds(onChange)).toEqual(["b", "c", "d"])
  })

  test("range dans l'ordre donné", () => {
    const { result, onChange } = render()
    act(() => result.current.reorder(["c", "a", "b"]))
    expect(lastIds(onChange)).toEqual(["c", "a", "b"])
  })

  test("décale d'un cran par échange avec la voisine et rend la nouvelle position", () => {
    const { result, onChange } = render()

    let position: number | null = null
    act(() => {
      position = result.current.move("a", 1)
    })

    expect(position).toBe(1)
    expect(lastIds(onChange)).toEqual(["b", "a", "c"])
  })

  test("au bout de la liste, ou pour un id inconnu, rien ne bouge", () => {
    const { result, onChange } = render()

    expect(result.current.move("a", -1)).toBeNull()
    expect(result.current.move("c", 1)).toBeNull()
    expect(result.current.move("zzz", 1)).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })
})
