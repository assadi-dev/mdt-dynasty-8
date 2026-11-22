import { expect, test } from "vitest"

import {
  formatAuditValue,
  formatChars,
  formatLogDate,
  formatLogDateTime,
  isFormatOnlyChange,
  targetHref,
} from "../services/audit-logs.utils"

test("la date s'écrit jj-mm-aaaa, l'heure à la suite", () => {
  const date = new Date(2026, 10, 20, 9, 58)
  expect(formatLogDate(date)).toBe("20-11-2026")
  expect(formatLogDateTime(date)).toBe("20-11-2026 à 09:58")
})

test("une valeur se met en forme selon la nature de son champ", () => {
  expect(formatAuditValue("text", "Duplex Mirror Park")).toBe(
    "Duplex Mirror Park"
  )
  expect(formatAuditValue("money", 1250000)).toMatch(/^1\s250\s000 \$$/)
  // L'ordre d'une galerie : une liste de noms, dans l'ordre.
  expect(formatAuditValue("json", ["Villas", "Lofts"])).toBe("Villas, Lofts")
  expect(formatAuditValue("percent", 20)).toBe("20 %")
  expect(formatAuditValue("percent", 0)).toBe("0 %")
  expect(formatAuditValue("boolean", true)).toBe("Oui")
  expect(formatAuditValue("boolean", false)).toBe("Non")
  expect(formatAuditValue("date", "2026-11-20T10:00:00.000Z")).toMatch(
    /^\d{2}-\d{2}-2026$/
  )
  // Une référence est figée avec son libellé.
  expect(
    formatAuditValue("reference", { id: "t1", label: "Appartement" })
  ).toBe("Appartement")
  expect(formatAuditValue("number", 3)).toBe("3")
})

test("une valeur absente s'écrit « — » : vidé ou jamais rempli, le journal ne les distingue pas", () => {
  expect(formatAuditValue("text", null)).toBe("—")
  expect(formatAuditValue("text", "")).toBe("—")
  expect(formatAuditValue("list", [])).toBe("—")
})

test("une liste s'écrit par les noms de ses éléments", () => {
  expect(
    formatAuditValue("list", [
      { id: "1", name: "salon-01.jpg" },
      { id: "2", name: "facade.jpg" },
    ])
  ).toBe("salon-01.jpg, facade.jpg")
})

test("une valeur structurée sans nom reste lisible", () => {
  expect(formatAuditValue("json", { a: 1 })).toBe('{"a":1}')
})

test("l'ampleur d'un texte riche : « 412 → 538 caractères »", () => {
  expect(formatChars({ from: 412, to: 538 })).toBe("412 → 538 caractères")
})

test("seule la mise en forme a changé quand le texte lu est le même", () => {
  expect(
    isFormatOnlyChange(
      ["Villa avec vue sur la mer."],
      ["**Villa avec vue sur la mer.**"]
    )
  ).toBe(true)
  expect(isFormatOnlyChange(["- Piscine"], ["## Piscine"])).toBe(true)
  expect(isFormatOnlyChange(["Deux chambres."], ["Trois chambres."])).toBe(
    false
  )
  // Un texte seulement ajouté ou seulement retiré n'est pas un changement de forme.
  expect(isFormatOnlyChange([], ["Nouveau"])).toBe(false)
  expect(isFormatOnlyChange(["Ancien"], [])).toBe(false)
})

test("la fiche de la cible : un client, un bien ; rien pour une transaction, un compte ou une cible absente", () => {
  expect(targetHref("client", "c1")).toBe("/dashboard/clients/c1")
  expect(targetHref("property", "p1")).toBe("/dashboard/properties/editor/p1")
  expect(targetHref("transaction", "t1")).toBeNull()
  expect(targetHref("account", "u1")).toBeNull()
  expect(targetHref("client", null)).toBeNull()
})
