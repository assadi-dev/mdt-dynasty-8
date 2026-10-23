import { afterEach, describe, expect, test, vi } from "vitest"

import {
  arrangeBy,
  classifyRejection,
  freshIds,
  mergePageOrder,
  orderFromSlots,
  pageOf,
  revokePhotoUrl,
  slotId,
  splitByCapacity,
  swapAt,
} from "../photo-rules"

describe("orderFromSlots", () => {
  test("lit l'ordre dans les emplacements, pas dans l'ordre où Swapy les donne", () => {
    expect(
      orderFromSlots([
        { slot: slotId(2), item: "c" },
        { slot: slotId(0), item: "b" },
        { slot: slotId(1), item: "a" },
      ])
    ).toEqual(["b", "a", "c"])
  })

  test("trie les emplacements numériquement : le 10e passe après le 2e", () => {
    const entries = Array.from({ length: 11 }, (_, index) => ({
      slot: slotId(index),
      item: `p${index}`,
    }))
    expect(orderFromSlots([...entries].reverse()).slice(-2)).toEqual([
      "p9",
      "p10",
    ])
  })

  test("ignore un emplacement vide", () => {
    expect(
      orderFromSlots([
        { slot: slotId(0), item: "a" },
        { slot: slotId(1), item: "" },
      ])
    ).toEqual(["a"])
  })
})

describe("arrangeBy", () => {
  const photos = [{ id: "a" }, { id: "b" }, { id: "c" }]

  test("range les photos dans l'ordre donné", () => {
    expect(arrangeBy(photos, ["c", "a", "b"]).map((p) => p.id)).toEqual([
      "c",
      "a",
      "b",
    ])
  })

  test("une photo que l'ordre oublie reste, à la suite ; un id inconnu est ignoré", () => {
    expect(arrangeBy(photos, ["b", "zzz"]).map((p) => p.id)).toEqual([
      "b",
      "a",
      "c",
    ])
  })

  test("garde les champs des photos (l'objet n'est pas recréé)", () => {
    const withUrl = [{ id: "a", url: "blob:1" }]
    expect(arrangeBy(withUrl, ["a"])[0]).toBe(withUrl[0])
  })
})

describe("swapAt", () => {
  test("échange deux éléments sans toucher la liste d'origine", () => {
    const list = ["a", "b", "c"]
    expect(swapAt(list, 0, 2)).toEqual(["c", "b", "a"])
    expect(list).toEqual(["a", "b", "c"])
  })

  test("une position hors liste, ou la même, ne change rien", () => {
    expect(swapAt(["a", "b"], 0, 5)).toEqual(["a", "b"])
    expect(swapAt(["a", "b"], -1, 0)).toEqual(["a", "b"])
    expect(swapAt(["a", "b"], 1, 1)).toEqual(["a", "b"])
  })
})

describe("classifyRejection", () => {
  const rules = { accept: ["image/jpeg", "image/png"], maxFileSize: 500 * 1024 }

  test("un mauvais type passe avant le poids", () => {
    expect(
      classifyRejection({ type: "image/gif", size: 900 * 1024 }, rules)
    ).toBe("type")
    expect(classifyRejection({ type: "", size: 10 }, rules)).toBe("type")
  })

  test("un bon type trop lourd est refusé pour son poids", () => {
    expect(
      classifyRejection({ type: "image/png", size: 500 * 1024 + 1 }, rules)
    ).toBe("size")
  })

  test("pile au poids maximum, ou de poids inconnu : ce n'est ni le type ni le poids", () => {
    expect(
      classifyRejection({ type: "image/jpeg", size: 500 * 1024 }, rules)
    ).toBe("other")
    expect(classifyRejection({ type: "image/jpeg", size: null }, rules)).toBe(
      "other"
    )
  })

  test("un joker accepte toute la famille", () => {
    expect(
      classifyRejection(
        { type: "image/webp", size: 1 },
        { accept: ["image/*"], maxFileSize: 10 }
      )
    ).toBe("other")
  })
})

describe("splitByCapacity", () => {
  const file = (id: string) => ({ id })

  test("prend les fichiers dans l'ordre tant qu'il y a de la place, le reste déborde", () => {
    const result = splitByCapacity([file("a"), file("b"), file("c")], {
      knownIds: [],
      room: 2,
    })
    expect(result.accepted.map((f) => f.id)).toEqual(["a", "b"])
    expect(result.overflow.map((f) => f.id)).toEqual(["c"])
    expect(result.duplicates).toEqual([])
  })

  test("un fichier déjà dans la liste est un doublon, et ne prend pas de place", () => {
    const result = splitByCapacity([file("a"), file("b")], {
      knownIds: ["a"],
      room: 1,
    })
    expect(result.duplicates.map((f) => f.id)).toEqual(["a"])
    expect(result.accepted.map((f) => f.id)).toEqual(["b"])
  })

  test("un fichier répété dans le même lot est un doublon", () => {
    const result = splitByCapacity([file("a"), file("a")], {
      knownIds: [],
      room: 5,
    })
    expect(result.accepted).toHaveLength(1)
    expect(result.duplicates).toHaveLength(1)
  })

  test("sans place, tout déborde", () => {
    expect(
      splitByCapacity([file("a")], { knownIds: [], room: 0 }).overflow
    ).toHaveLength(1)
  })
})

describe("revokePhotoUrl", () => {
  const revoke = vi.fn()
  vi.stubGlobal("URL", Object.assign(URL, { revokeObjectURL: revoke }))
  afterEach(() => revoke.mockClear())

  test("libère l'aperçu local d'une photo", () => {
    revokePhotoUrl({ id: "a", url: "blob:http://localhost/1" })
    expect(revoke).toHaveBeenCalledWith("blob:http://localhost/1")
  })

  test("ne touche pas une adresse venue du serveur, ni une photo sans adresse", () => {
    revokePhotoUrl({ id: "a", url: "https://cdn.example/a.jpg" })
    revokePhotoUrl({ id: "b" })
    revokePhotoUrl(undefined)
    expect(revoke).not.toHaveBeenCalled()
  })
})

describe("pageOf", () => {
  test("la page d'une position, six par page", () => {
    expect([0, 5, 6, 11, 12].map((index) => pageOf(index, 6))).toEqual([
      0, 0, 1, 1, 2,
    ])
  })

  test("une position négative reste sur la première page", () => {
    expect(pageOf(-3, 6)).toBe(0)
  })
})

describe("mergePageOrder", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"]

  test("remplace seulement la page, le reste de la liste ne bouge pas", () => {
    expect(mergePageOrder(ids, 6, 6, ["h", "g"])).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "h",
      "g",
    ])
    expect(mergePageOrder(ids, 0, 6, ["f", "b", "c", "d", "e", "a"])).toEqual([
      "f",
      "b",
      "c",
      "d",
      "e",
      "a",
      "g",
      "h",
    ])
  })
})

describe("freshIds", () => {
  test("ce qui n'était pas là avant, dans l'ordre d'arrivée", () => {
    expect(freshIds(["a", "b"], ["a", "b", "c", "d"])).toEqual(["c", "d"])
  })

  test("un simple changement d'ordre, ou un retrait, n'amène rien de neuf", () => {
    expect(freshIds(["a", "b", "c"], ["c", "a", "b"])).toEqual([])
    expect(freshIds(["a", "b", "c"], ["a", "c"])).toEqual([])
  })

  test("tout est neuf quand il n'y avait rien", () => {
    expect(freshIds([], ["a", "b"])).toEqual(["a", "b"])
  })
})
