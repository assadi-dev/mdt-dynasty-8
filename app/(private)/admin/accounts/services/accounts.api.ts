import { readHttpError } from "@/core/http/http-errors"
import {
  AccountCollectionSchema,
  type ListAccountsDto,
} from "@/features/accounts/dto/schema"
import {
  DELETE_MANY_EMPLOYEES_MAX,
  ChangePasswordResultSchema,
  ManyEmployeesResultSchema,
  RevokeAllSessionsResultSchema,
} from "@/features/employees/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// La collection se lit au pluriel (`app/api/v1/(accounts)`). Les actions sur un compte passent par
// sa fiche (`app/api/v1/(employees)/employee/[id]/…`) : le service des employés orchestre les deux.
const COLLECTION_URL = "/api/v1/accounts"
const EMPLOYEE_URL = "/api/v1/employee"
const EMPLOYEES_URL = "/api/v1/employees"

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récents d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchAccountCollectionApi = async (
  query: ListAccountsDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return AccountCollectionSchema.parse(await response.json())
}

// Remplace le mot de passe du compte de la fiche `employeeId` par un mot de passe généré, à montrer
// une seule fois ; ses sessions sont fermées. 409 pour son propre compte, 403 pour un rang supérieur.
export const resetAccountPasswordApi = async (employeeId: string) => {
  const response = await fetch(
    `${EMPLOYEE_URL}/${encodeURIComponent(employeeId)}/password`,
    { method: "POST" }
  )
  if (!response.ok) throw await readHttpError(response)
  return ChangePasswordResultSchema.parse(await response.json())
}

// Ferme toutes les sessions du compte de la fiche `employeeId`, sur tous ses appareils : 204 sans corps.
// 409 pour son propre compte, 403 pour un rang supérieur.
export const revokeAccountSessionsApi = async (
  employeeId: string
): Promise<void> => {
  const response = await fetch(
    `${EMPLOYEE_URL}/${encodeURIComponent(employeeId)}/revoke-sessions`,
    { method: "POST" }
  )
  if (!response.ok) throw await readHttpError(response)
}

// « Tout déconnecter » : ferme les sessions de tous les comptes connectés que l'on gère, sauf la
// sienne ; rend le nombre de comptes déconnectés.
export const revokeAllAccountsSessionsApi = async () => {
  const response = await fetch(`${EMPLOYEES_URL}/revoke-all-sessions`, {
    method: "POST",
  })
  if (!response.ok) throw await readHttpError(response)
  return RevokeAllSessionsResultSchema.parse(await response.json())
}

// Ferme les sessions des comptes de plusieurs fiches, résultat fiche par fiche (`{ success, fail }`,
// ids de fiches). Un échec partiel ne lève pas ; seule une demande refusée lève.
export const revokeAccountsSessionsApi = (employeeIds: string[]) =>
  sendInBatches(employeeIds, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(`${EMPLOYEES_URL}/revoke-sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })
