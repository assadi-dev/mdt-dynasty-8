// @vitest-environment node
import { describe, expect, test } from "vitest"

import { suspendEmployeeFormSchema } from "../dto/schema"
import { employeesValidator } from "../dto/validator"

const valid = {
  firstName: "Weston",
  lastName: "Dominic",
  birthDate: "1994-04-12",
  phone: "555-0142",
}

describe("validateUpdateMyProfile", () => {
  test("accepte une fiche complète et retire les espaces autour du texte", () => {
    const result = employeesValidator.validateUpdateMyProfile({
      ...valid,
      firstName: "  Weston ",
      phone: " 555-0142 ",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("prénom, nom et téléphone sont obligatoires", () => {
    for (const [field, message] of [
      ["firstName", "Saisissez votre prénom."],
      ["lastName", "Saisissez votre nom."],
      ["phone", "Saisissez votre numéro de téléphone."],
    ] as const) {
      const result = employeesValidator.validateUpdateMyProfile({
        ...valid,
        [field]: "  ",
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("la date de naissance est facultative", () => {
    const result = employeesValidator.validateUpdateMyProfile({
      ...valid,
      birthDate: "",
    })
    expect(result.success).toBe(true)
  })

  test("refuse une date mal formée, inexistante ou dans le futur", () => {
    for (const birthDate of ["12/04/1994", "1994-13-40", "2999-01-01"]) {
      const result = employeesValidator.validateUpdateMyProfile({
        ...valid,
        birthDate,
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(
        "Date de naissance invalide."
      )
    }
  })

  test("refuse un téléphone avec des lettres ou trop long", () => {
    const letters = employeesValidator.validateUpdateMyProfile({
      ...valid,
      phone: "abc-0142",
    })
    expect(letters.error?.issues[0].message).toBe(
      "Numéro de téléphone invalide."
    )

    const long = employeesValidator.validateUpdateMyProfile({
      ...valid,
      phone: "1".repeat(21),
    })
    expect(long.error?.issues[0].message).toBe("Numéro de téléphone trop long.")
  })
})

const validCreate = {
  firstName: "Marc",
  lastName: "Dupont",
  gender: "male",
  phone: "555-0100",
  roleId: "agent",
}

describe("validateCreate", () => {
  test("accepte le minimum et complète les champs facultatifs (date, IBAN, secteurs)", () => {
    const result = employeesValidator.validateCreate(validCreate)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      ...validCreate,
      birthDate: "",
      iban: "",
      sectors: [],
    })
    expect(result.data).not.toHaveProperty("login")
    expect(result.data).not.toHaveProperty("password")
  })

  test("prénom, nom, genre, téléphone et grade sont obligatoires", () => {
    for (const [field, message] of [
      ["firstName", "Saisissez le prénom."],
      ["lastName", "Saisissez le nom."],
      ["gender", "Choisissez un genre."],
      ["phone", "Saisissez le numéro de téléphone."],
      ["roleId", "Choisissez un grade."],
    ] as const) {
      const result = employeesValidator.validateCreate({
        ...validCreate,
        [field]: field === "gender" ? "autre" : "  ",
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("l'identifiant est mis en minuscules et sans espaces autour ; le domaine n'en fait pas partie", () => {
    expect(
      employeesValidator.validateCreate({
        ...validCreate,
        login: "  Marc.Dupont ",
      }).data?.login
    ).toBe("marc.dupont")
    for (const login of ["jean-marc.le-gall", "m_dupont2"]) {
      expect(
        employeesValidator.validateCreate({ ...validCreate, login }).success
      ).toBe(true)
    }
    const INVALID =
      "Identifiant invalide : lettres, chiffres, points et tirets seulement."
    for (const [login, message] of [
      ["  ", "Saisissez l'identifiant."],
      // Le domaine est verrouillé : pas d'email complet, ni un autre domaine.
      ["marc.dupont@dynasty8.us", INVALID],
      ["marc@exemple.fr", INVALID],
      ["marc dupont", INVALID],
      [".marc", INVALID],
      ["marc.", INVALID],
      ["a".repeat(41), "Identifiant trop long."],
    ]) {
      const result = employeesValidator.validateCreate({
        ...validCreate,
        login,
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("le mot de passe fourni respecte la longueur minimale, sans autre règle ni retrait d'espaces", () => {
    expect(
      employeesValidator.validateCreate({ ...validCreate, password: "court" })
        .success
    ).toBe(false)
    expect(
      employeesValidator.validateCreate({
        ...validCreate,
        password: "  huit car  ",
      }).data?.password
    ).toBe("  huit car  ")
  })

  test("retire les doublons de secteurs et refuse trop de secteurs ou un secteur vide", () => {
    expect(
      employeesValidator.validateCreate({
        ...validCreate,
        sectors: [" San Andreas ", "San Andreas", "Blaine County"],
      }).data?.sectors
    ).toEqual(["San Andreas", "Blaine County"])
    expect(
      employeesValidator.validateCreate({
        ...validCreate,
        sectors: Array.from({ length: 11 }, (_, index) => `Secteur ${index}`),
      }).success
    ).toBe(false)
    expect(
      employeesValidator.validateCreate({ ...validCreate, sectors: ["  "] })
        .success
    ).toBe(false)
  })

  test("refuse une date de naissance invalide, un téléphone invalide et un IBAN trop long", () => {
    for (const override of [
      { birthDate: "1994-13-40" },
      { phone: "abc" },
      { iban: "X".repeat(35) },
    ]) {
      expect(
        employeesValidator.validateCreate({ ...validCreate, ...override })
          .success
      ).toBe(false)
    }
  })
})

describe("validateUpdate", () => {
  test("modification partielle : un champ non envoyé reste absent (jamais remplacé par un défaut)", () => {
    const result = employeesValidator.validateUpdate({ phone: "555-0000" })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ phone: "555-0000" })
    expect(result.data).not.toHaveProperty("iban")
    expect(result.data).not.toHaveProperty("birthDate")
    expect(result.data).not.toHaveProperty("sectors")
  })

  test("un champ vidé volontairement (IBAN, date, secteurs) est bien transmis", () => {
    expect(
      employeesValidator.validateUpdate({
        iban: "",
        birthDate: "",
        sectors: [],
      }).data
    ).toEqual({ iban: "", birthDate: "", sectors: [] })
  })

  test("au moins un champ est exigé", () => {
    const result = employeesValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("ne laisse passer ni le grade, ni le mot de passe, ni la photo, ni l'identifiant", () => {
    const result = employeesValidator.validateUpdate({
      phone: "555-0000",
      roleId: "admin",
      password: "motdepasse1",
      photoId: "media",
      login: "x",
    })
    expect(result.data).toEqual({ phone: "555-0000" })
  })

  test("un champ présent doit être valide", () => {
    expect(employeesValidator.validateUpdate({ firstName: " " }).success).toBe(
      false
    )
  })
})

describe("validateList", () => {
  test("défauts : première page, tri par date de création décroissant, aucun filtre", () => {
    expect(employeesValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("lit les filtres depuis une query string (texte)", () => {
    expect(
      employeesValidator.validateList({
        status: "active",
        roleIds: "agent,manager",
        sector: "San Andreas",
        orderBy: "lastName",
        orderDirection: "asc",
      }).data
    ).toMatchObject({
      status: "active",
      roleIds: ["agent", "manager"],
      sector: "San Andreas",
      orderBy: "lastName",
      orderDirection: "asc",
    })
  })

  test("`roleIds` : liste en texte (virgules) ou en tableau, sans vide ni doublon", () => {
    expect(
      employeesValidator.validateList({ roleIds: " agent, ,manager,agent " })
        .data?.roleIds
    ).toEqual(["agent", "manager"])
    expect(
      employeesValidator.validateList({ roleIds: ["agent", "patron"] }).data
        ?.roleIds
    ).toEqual(["agent", "patron"])
    // Une liste vide n'est pas un filtre : l'appelant l'omet.
    expect(employeesValidator.validateList({ roleIds: "" }).success).toBe(false)
    expect(employeesValidator.validateList({ roleIds: [] }).success).toBe(false)
  })

  test("refuse un tri hors liste et un statut inconnu", () => {
    expect(employeesValidator.validateList({ orderBy: "iban" }).success).toBe(
      false
    )
    expect(employeesValidator.validateList({ status: "banni" }).success).toBe(
      false
    )
  })
})

describe("validateTeamList (trombinoscope)", () => {
  test("sans paramètre : par rang croissant (le plus haut d'abord), première page, 25 membres", () => {
    expect(employeesValidator.validateTeamList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "rank",
      orderDirection: "asc",
    })
  })

  test("accepte les nombres en texte (query string) et retire les espaces de la recherche", () => {
    expect(
      employeesValidator.validateTeamList({
        page: "2",
        pageSize: "15",
        search: "  Weston ",
        orderDirection: "desc",
      }).data
    ).toEqual({
      page: 2,
      pageSize: 15,
      search: "Weston",
      orderBy: "rank",
      orderDirection: "desc",
    })
  })

  test("refuse un tri hors de la liste fermée, une page nulle et une taille démesurée", () => {
    for (const query of [
      { orderBy: "iban" },
      { orderBy: "lastName" },
      { page: 0 },
      { page: "abc" },
      { pageSize: 1000 },
    ]) {
      expect(employeesValidator.validateTeamList(query).success).toBe(false)
    }
  })

  test("ignore un filtre de la liste des employés : le trombinoscope n'en a pas", () => {
    const result = employeesValidator.validateTeamList({
      status: "suspended",
      roleIds: "a,b",
    })
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("status")
    expect(result.data).not.toHaveProperty("roleIds")
  })
})

describe("validateChangeRole et validateUpdatePhoto", () => {
  test("le grade est obligatoire", () => {
    expect(
      employeesValidator.validateChangeRole({ roleId: "agent" }).data
    ).toEqual({ roleId: "agent" })
    expect(employeesValidator.validateChangeRole({ roleId: " " }).success).toBe(
      false
    )
    expect(employeesValidator.validateChangeRole({}).success).toBe(false)
  })

  test("la photo : un identifiant de média, ou null pour la retirer ; jamais absente ni vide", () => {
    expect(
      employeesValidator.validateUpdatePhoto({ photoId: "media-1" }).success
    ).toBe(true)
    expect(
      employeesValidator.validateUpdatePhoto({ photoId: null }).success
    ).toBe(true)
    expect(employeesValidator.validateUpdatePhoto({}).success).toBe(false)
    expect(
      employeesValidator.validateUpdatePhoto({ photoId: " " }).success
    ).toBe(false)
  })
})

describe("validateSuspend et validateSuspendMany", () => {
  const HOUR = 60 * 60 * 1000
  const future = () => new Date(Date.now() + 24 * HOUR)

  test("accepte un motif et une fin dans le futur, date ou texte ISO ; retire les espaces du motif", () => {
    const end = future()
    expect(
      employeesValidator.validateSuspend({ reason: "  Retards ", endedAt: end })
        .data
    ).toEqual({ reason: "Retards", endedAt: end })
    expect(
      employeesValidator.validateSuspend({
        reason: "Retards",
        endedAt: end.toISOString(),
      }).data
    ).toEqual({ reason: "Retards", endedAt: end })
  })

  test("le motif est obligatoire, 500 caractères au plus", () => {
    const check = (reason: unknown) =>
      employeesValidator.validateSuspend({ reason, endedAt: future() })
    expect(check("  ").error?.issues[0].message).toBe(
      "Saisissez le motif de la suspension."
    )
    expect(check(undefined).success).toBe(false)
    expect(check("x".repeat(500)).success).toBe(true)
    expect(check("x".repeat(501)).error?.issues[0].message).toBe(
      "Motif trop long (500 caractères au plus)."
    )
  })

  test("la fin est dans le futur, ou null pour une durée indéterminée ; jamais omise", () => {
    const check = (endedAt: unknown) =>
      employeesValidator.validateSuspend({ reason: "Retards", endedAt })
    expect(check(undefined).error?.issues[0].message).toBe(
      "Date de fin invalide."
    )
    expect(check("demain").error?.issues[0].message).toBe(
      "Date de fin invalide."
    )
    expect(check(new Date(Date.now() - HOUR)).error?.issues[0].message).toBe(
      "La fin de la suspension doit être dans le futur."
    )
    const indefinite = check(null)
    expect(indefinite.success).toBe(true)
    expect(indefinite.data).toEqual({ reason: "Retards", endedAt: null })
  })

  test("le début est facultatif (maintenant), aujourd'hui ou passé, jamais dans le futur", () => {
    const check = (startedAt: unknown) =>
      employeesValidator.validateSuspend({
        reason: "Retards",
        startedAt,
        endedAt: future(),
      })
    const past = new Date(Date.now() - 48 * HOUR)
    expect(check(undefined).data?.startedAt).toBeUndefined()
    expect(check(past).data?.startedAt).toEqual(past)
    expect(check(past.toISOString()).data?.startedAt).toEqual(past)
    expect(check("hier").error?.issues[0].message).toBe(
      "Date de début invalide."
    )
    expect(check(new Date(Date.now() + HOUR)).error?.issues[0].message).toBe(
      "Le début de la suspension ne peut pas être dans le futur."
    )
  })

  test("plusieurs employés : la sélection suit la suppression multiple (1 à 100, doublons retirés)", () => {
    const base = { reason: "Retards", endedAt: future() }
    const past = new Date(Date.now() - 48 * HOUR)
    expect(
      employeesValidator.validateSuspendMany({
        ids: ["a"],
        reason: "Retards",
        startedAt: past,
        endedAt: null,
      }).data
    ).toEqual({ ids: ["a"], reason: "Retards", startedAt: past, endedAt: null })
    expect(
      employeesValidator.validateSuspendMany({
        ...base,
        ids: ["a", " a ", "b"],
      }).data?.ids
    ).toEqual(["a", "b"])
    expect(
      employeesValidator.validateSuspendMany({ ...base, ids: [] }).success
    ).toBe(false)
    expect(
      employeesValidator.validateSuspendMany({
        ...base,
        ids: Array.from({ length: 101 }, (_, i) => `e${i}`),
      }).success
    ).toBe(false)
    expect(
      employeesValidator.validateSuspendMany({ ids: ["a"], reason: "Retards" })
        .success
    ).toBe(false)
  })
})

describe("validateId", () => {
  test("refuse un identifiant vide", () => {
    expect(employeesValidator.validateId("employee-id").success).toBe(true)
    expect(employeesValidator.validateId("  ").success).toBe(false)
  })
})

describe("validateLiftMany", () => {
  test("la sélection suit la suppression multiple (1 à 100, doublons retirés)", () => {
    expect(
      employeesValidator.validateLiftMany({ ids: ["a", " a ", "b"] }).data
    ).toEqual({ ids: ["a", "b"] })
    expect(employeesValidator.validateLiftMany({ ids: [] }).success).toBe(false)
    expect(
      employeesValidator.validateLiftMany({
        ids: Array.from({ length: 101 }, (_, i) => `e${i}`),
      }).success
    ).toBe(false)
    expect(employeesValidator.validateLiftMany({}).success).toBe(false)
  })
})

describe("suspendEmployeeFormSchema (fenêtre « Suspendre »)", () => {
  const DAY = 24 * 60 * 60 * 1000
  // Les jours des sélecteurs sont des dates locales `AAAA-MM-JJ`.
  const day = (offset: number) => {
    const date = new Date(Date.now() + offset * DAY)
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }
  const form = {
    reason: "Retards",
    startDate: day(0),
    indefinite: false,
    endDate: day(3),
  }
  const check = (values: Partial<typeof form>) =>
    suspendEmployeeFormSchema.safeParse({ ...form, ...values })
  const messageAt = (values: Partial<typeof form>, field: string) =>
    check(values).error?.issues.find((issue) => issue.path[0] === field)
      ?.message

  test("accepte un début d'aujourd'hui ou passé, avec une fin d'aujourd'hui ou à venir", () => {
    expect(check({}).success).toBe(true)
    expect(check({ startDate: day(-10), endDate: day(0) }).success).toBe(true)
  })

  test("durée indéterminée : la fin n'est pas demandée", () => {
    expect(check({ indefinite: true, endDate: "" }).success).toBe(true)
  })

  test("sans durée indéterminée, la fin est obligatoire", () => {
    expect(messageAt({ endDate: "" }, "endDate")).toBe(
      "Choisissez la date de fin, ou une durée indéterminée."
    )
  })

  test("fin passée ou invalide, début futur ou invalide : refusés sous le bon champ", () => {
    expect(messageAt({ endDate: day(-1) }, "endDate")).toBe(
      "La fin de la suspension ne peut pas être passée."
    )
    expect(messageAt({ endDate: "2026-02-31" }, "endDate")).toBe(
      "Date de fin invalide."
    )
    expect(messageAt({ startDate: day(1) }, "startDate")).toBe(
      "Le début de la suspension ne peut pas être dans le futur."
    )
    expect(messageAt({ startDate: "2026-13-01" }, "startDate")).toBe(
      "Date de début invalide."
    )
    expect(messageAt({ startDate: "" }, "startDate")).toBe(
      "Choisissez la date de début."
    )
  })

  test("le motif est obligatoire, 500 caractères au plus", () => {
    expect(messageAt({ reason: "  " }, "reason")).toBe(
      "Saisissez le motif de la suspension."
    )
    expect(check({ reason: "x".repeat(501) }).success).toBe(false)
  })
})
