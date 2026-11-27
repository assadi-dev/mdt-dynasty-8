// @vitest-environment node
import { describe, expect, test } from "vitest"

import type { Transaction } from "@/features/transactions/dto/schema"

import {
  toTaxChoices,
  toTransactionChanges,
  toTransactionFormValues,
  toTypeChoices,
} from "../services/transactions.utils"

const POOL = { name: "Piscine", type: "fixed" as const, value: 25 }

// Une location reprise de la V1 : prix à 0 $, marge à 0 %, deux taxes du même nom.
const IMPORTED: Transaction = {
  id: "s1",
  client: { id: "c1", firstName: "Mitch", lastName: "Crown", phone: null },
  property: { id: "p1", name: "Eli House", category: "Maison", type: null },
  seller: { id: "e1", firstName: "Leon", lastName: "Bad" },
  zone: null,
  transactionTypeId: "t1",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 1,
  keyNumber: "?",
  invoiceNumber: null,
  basePrice: 0,
  margin: { name: "Location LS", value: 0, operator: "increase" },
  taxes: [POOL, POOL],
  total: 50,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
}

const values = toTransactionFormValues(IMPORTED)

describe("toTransactionChanges", () => {
  test("les valeurs de départ ne changent rien", () => {
    expect(toTransactionChanges(IMPORTED, values)).toEqual({})
  })

  test("des espaces autour du numéro de clé ou une facture vide ne sont pas un changement", () => {
    expect(
      toTransactionChanges(IMPORTED, {
        ...values,
        keyNumber: " ? ",
        invoiceNumber: "  ",
      })
    ).toEqual({})
  })

  test("un autre type ne renvoie pas un ancien prix à 0 $", () => {
    expect(
      toTransactionChanges(IMPORTED, { ...values, transactionTypeId: "t2" })
    ).toEqual({ transactionTypeId: "t2" })
  })

  test("deux taxes identiques se gardent une par une", () => {
    expect(
      toTransactionChanges(IMPORTED, {
        ...values,
        taxIds: [values.taxIds![1]],
      })
    ).toEqual({ keptTaxes: [POOL], taxIds: [] })
  })
})

describe("choix de la modification", () => {
  test("les taxes enregistrées d'abord, puis celles qui en diffèrent", () => {
    const current = [
      { id: "same", ...POOL, description: null },
      { id: "dearer", ...POOL, value: 50, description: null },
    ]
    expect(toTaxChoices(IMPORTED.taxes, current).map(({ id }) => id)).toEqual([
      "recorded:0",
      "recorded:1",
      "dearer",
    ])
  })

  test("la marge enregistrée remplace son type, ou s'ajoute s'il n'est plus proposé", () => {
    const current = [
      {
        id: "t1",
        name: "Location LS",
        value: 10,
        operator: "increase" as const,
        commercialMode: "rental" as const,
      },
    ]
    expect(toTypeChoices(IMPORTED, current)).toEqual([
      { ...current[0], value: 0 },
    ])
    expect(toTypeChoices(IMPORTED, [])).toEqual([{ ...current[0], value: 0 }])
  })
})
