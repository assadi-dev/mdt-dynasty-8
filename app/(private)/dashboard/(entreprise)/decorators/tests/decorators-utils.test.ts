// @vitest-environment node
import { describe, expect, test } from "vitest"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator, DecoratorForm } from "@/features/decorators/dto/schema"

import {
  toCreateDecoratorDto,
  toDecoratorChanges,
  toDecoratorFormDefaults,
  toDeleteTitle,
} from "../services/decorators.utils"

const ROSE: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Tout style",
  photoId: "media-1",
  photoUrl: "/api/v1/media?key=photos/decorators/1.jpg",
  worksCount: 0,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

const toForm = (decorator: Decorator): DecoratorForm =>
  ({
    ...toDecoratorFormDefaults(decorator),
  }) as DecoratorForm

describe("toDeleteTitle", () => {
  test("un décorateur ou plusieurs", () => {
    expect(toDeleteTitle(1)).toBe(DECORATOR.dialog.deleteTitle)
    expect(toDeleteTitle(3)).toBe("Supprimer 3 décorateurs ?")
  })
})

describe("toDecoratorFormDefaults", () => {
  test("un ajout part de champs vides", () => {
    expect(toDecoratorFormDefaults()).toEqual({
      lastName: "",
      firstName: "",
      phone: "",
      email: "",
      experience: "",
      averageCreationTime: "",
      decorationType: "",
    })
  })

  test("une modification part de la fiche, le téléphone sans son préfixe", () => {
    expect(toDecoratorFormDefaults(ROSE)).toEqual({
      lastName: "De Bellombre",
      firstName: "Rose",
      phone: "2901",
      email: "rosedebellombr@mail.fb",
      experience: "Amateur",
      averageCreationTime: "Quelques heures / Jours",
      decorationType: "Tout style",
    })
  })

  test("un numéro ancien que le champ ne sait pas lire donne un champ vide", () => {
    expect(
      toDecoratorFormDefaults({ ...ROSE, phone: "06 12 34 56 78" }).phone
    ).toBe("")
    expect(toDecoratorFormDefaults({ ...ROSE, phone: "" }).phone).toBe("")
  })
})

describe("toCreateDecoratorDto", () => {
  test("remet le préfixe au téléphone saisi", () => {
    expect(toCreateDecoratorDto({ ...toForm(ROSE), phone: "1728" }).phone).toBe(
      "555-1728"
    )
  })

  test("pas de numéro : le téléphone reste vide, sans préfixe orphelin", () => {
    expect(toCreateDecoratorDto({ ...toForm(ROSE), phone: "" }).phone).toBe("")
  })

  test("ne porte pas la photo, qui part à part", () => {
    expect(toCreateDecoratorDto(toForm(ROSE))).not.toHaveProperty("photoId")
  })
})

describe("toDecoratorChanges", () => {
  const initial = toDecoratorFormDefaults(ROSE)

  test("rien n'a changé : undefined (le serveur refuse une modification vide)", () => {
    expect(toDecoratorChanges(toForm(ROSE), initial)).toBeUndefined()
  })

  test("seuls les champs modifiés partent", () => {
    expect(
      toDecoratorChanges({ ...toForm(ROSE), experience: "Expert" }, initial)
    ).toEqual({ experience: "Expert" })
  })

  test("le téléphone modifié part en numéro entier, effacé il part vide", () => {
    expect(
      toDecoratorChanges({ ...toForm(ROSE), phone: "1728" }, initial)
    ).toEqual({ phone: "555-1728" })
    expect(toDecoratorChanges({ ...toForm(ROSE), phone: "" }, initial)).toEqual(
      { phone: "" }
    )
  })

  test("un champ vidé part vide (le serveur le range à null)", () => {
    expect(toDecoratorChanges({ ...toForm(ROSE), email: "" }, initial)).toEqual(
      { email: "" }
    )
  })

  test("un numéro ancien non lu par le champ n'est pas réécrit tant qu'on n'y touche pas", () => {
    const legacy = { ...ROSE, phone: "06 12 34 56 78" }
    const legacyInitial = toDecoratorFormDefaults(legacy)
    expect(toDecoratorChanges(toForm(legacy), legacyInitial)).toBeUndefined()
  })
})
