import type { MyAccount } from "@/features/accounts/dto/schema"
import type { EmployeeProfile } from "@/features/employees/dto/schema"

import type { ProfileTile } from "../types/profile"
import {
  formatLastSignIn,
  formatMemberSince,
  formatPasswordAge,
  formatShortDate,
  normalizeIban,
} from "./format"

// Valeur affichée à la place d'une information non renseignée.
const EMPTY_VALUE = "—"

// Ce que la page affiche, formaté côté serveur : les composants clients reçoivent des
// libellés prêts, sans refaire le calcul de dates (fuseau, « Aujourd'hui »…).
export function profileViewFactory(input: {
  email: string
  account: MyAccount
  profile: EmployeeProfile
  now?: Date
}) {
  const { email, account, profile, now = new Date() } = input
  const tiles: ProfileTile[] = [
    { key: "email", label: "Adresse e-mail", value: email },
    { key: "phone", label: "Téléphone", value: profile.phone || EMPTY_VALUE },
    {
      key: "iban",
      label: "IBAN",
      value: profile.iban ? normalizeIban(profile.iban) : EMPTY_VALUE,
    },
    {
      key: "lastSignIn",
      label: "Dernière connexion",
      value: formatLastSignIn(account.lastSignInAt, now),
    },
  ]
  return {
    memberSinceLabel: formatMemberSince(account.memberSince),
    profileUpdatedLabel: formatShortDate(profile.updatedAt),
    passwordAgeLabel: formatPasswordAge(account.passwordChangedAt),
    tiles,
  }
}
