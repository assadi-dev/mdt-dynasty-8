// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  formatDollars,
  formatPercent,
  formatSignedDollars,
  formatSignedPercent,
  toDeleteTitle,
  toFailureReasons,
} from "../services/charges.utils"

describe("formats", () => {
  test("un montant en dollars, avec le séparateur de milliers français", () => {
    expect(formatDollars(400)).toBe("400 $")
    expect(formatDollars(0)).toBe("0 $")
    // Espace insécable fine de `fr-FR` : le montant ne se coupe pas en fin de ligne.
    expect(formatDollars(1200).replace(/\s/g, " ")).toBe("1 200 $")
  })

  test("le signe d'un montant : « + » pour une augmentation, « − » pour une réduction", () => {
    expect(formatSignedDollars(80, "increase")).toBe("+ 80 $")
    expect(formatSignedDollars(80, "decrease")).toBe("− 80 $")
  })

  test("un pourcentage, avec son signe", () => {
    expect(formatPercent(7)).toBe("7 %")
    expect(formatSignedPercent(10, "increase")).toBe("+ 10 %")
    expect(formatSignedPercent(20, "decrease")).toBe("− 20 %")
  })

  test("la réduction s'écrit avec le vrai signe moins, pas le trait d'union", () => {
    expect(formatSignedPercent(20, "decrease")).not.toContain("-")
  })
})

describe("toDeleteTitle", () => {
  const texts = {
    deleteTitle: "Supprimer cette marge ?",
    deleteManyTitle: "Supprimer",
  }

  test("un élément : la question au singulier", () => {
    expect(toDeleteTitle(1, texts, "marges")).toBe("Supprimer cette marge ?")
  })

  test("plusieurs : le nombre et le pluriel", () => {
    expect(toDeleteTitle(3, texts, "marges")).toBe("Supprimer 3 marges ?")
  })
})

describe("toFailureReasons", () => {
  test("les raisons d'échec, sans doublon, sur une phrase", () => {
    expect(
      toFailureReasons([
        { reason: "Marge introuvable." },
        { reason: "Marge introuvable." },
        { reason: "Autre." },
      ])
    ).toBe("Marge introuvable. Autre.")
  })

  test("aucun échec : rien", () => {
    expect(toFailureReasons([])).toBe("")
  })
})
