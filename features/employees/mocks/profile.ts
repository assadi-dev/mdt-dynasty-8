import type { EmployeeProfile, UpdateMyProfileDto } from "../dto/schema"

// SIMULATION : la fiche RH (prénom, nom, téléphone, date de naissance, matricule) n'existe
// pas encore en base — la feature `employees` n'a pas de table. Ce mock la remplace sans
// que `services.ts` change de forme : le jour où le repository existe, seul l'appel dans
// `services.ts` passe du mock au repository.
// Ce qui est réel : le prénom et le nom partent du nom du compte, le poste est son rôle.
// Les modifications vivent en mémoire du serveur : elles se perdent au redémarrage.

const MOCK_DELAY_MS = 120

const DEFAULT_PHONE = "555-0142"
const DEFAULT_BIRTH_DATE = "1994-04-12"
const DEFAULT_MATRICULE = "D8-0001"
const DEFAULT_UPDATED_AT = new Date("2026-09-28T09:00:00Z")

type MockUser = { id: string; name: string; role: { name: string } | null }

type StoredProfile = Pick<
  EmployeeProfile,
  "firstName" | "lastName" | "birthDate" | "phone" | "updatedAt"
>

const edited = new Map<string, StoredProfile>()

const wait = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))

// « Jean Pierre Dupont » → prénom « Jean », nom « Pierre Dupont ».
function splitNameFactory(name: string) {
  const [firstName = "", ...rest] = name.trim().split(/\s+/)
  return { firstName, lastName: rest.join(" ") }
}

function profileFactory(user: MockUser): EmployeeProfile {
  const stored = edited.get(user.id)
  return {
    ...splitNameFactory(user.name),
    birthDate: DEFAULT_BIRTH_DATE,
    phone: DEFAULT_PHONE,
    updatedAt: DEFAULT_UPDATED_AT,
    ...stored,
    position: user.role?.name ?? null,
    matricule: DEFAULT_MATRICULE,
  }
}

export const EmployeeProfileMock = {
  async get(user: MockUser): Promise<EmployeeProfile> {
    await wait()
    return profileFactory(user)
  },

  async update(
    user: MockUser,
    dto: UpdateMyProfileDto
  ): Promise<EmployeeProfile> {
    await wait()
    edited.set(user.id, { ...dto, updatedAt: new Date() })
    return profileFactory(user)
  },

  // Pour les tests : repart d'une mémoire vide.
  reset() {
    edited.clear()
  },
}
