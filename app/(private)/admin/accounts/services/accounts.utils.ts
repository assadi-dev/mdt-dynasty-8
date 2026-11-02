import type { Account } from "@/features/accounts/dto/schema"

import type { EmployeeAccountTarget } from "@/app/(private)/dashboard/(entreprise)/employees/types/employee"

// « 12/10/2026 »
const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" })

// « 12/10/2026 14:05 »
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
})

export const formatAccountDate = (date: Date) => DATE_FORMAT.format(date)

export const formatAccountDateTime = (date: Date) =>
  DATE_TIME_FORMAT.format(date)

export const isOwnAccount = (account: Account, currentUserId: string) =>
  account.id === currentUserId

// Ce que les fenêtres de la page Employés (« Suspendre », « Lever la suspension », « Attribuer un
// grade ») lisent d'un compte : elles visent la fiche qui le porte.
export const toEmployeeTarget = (account: Account): EmployeeAccountTarget => ({
  id: account.employeeId,
  firstName: account.firstName,
  lastName: account.lastName,
  photoUrl: account.photoUrl,
  account: { role: account.role },
})
