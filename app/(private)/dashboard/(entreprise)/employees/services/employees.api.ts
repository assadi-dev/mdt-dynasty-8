import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_EMPLOYEES_MAX,
  CheckLoginResultSchema,
  CreateEmployeeResultSchema,
  EmployeeCollectionSchema,
  EmployeeGradesSchema,
  EmployeeSchema,
  ManyEmployeesResultSchema,
  type ChangeRoleDto,
  type CreateEmployeeDto,
  type ListEmployeesDto,
  type SuspendEmployeeDto,
  type UpdateEmployeeDto,
} from "@/features/employees/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// La collection se lit au pluriel ; un employé se crée et se lit au singulier
// (`app/api/v1/(employees)`).
const COLLECTION_URL = "/api/v1/employees"
const ITEM_URL = "/api/v1/employee"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récents d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchEmployeeCollectionApi = async (
  query: ListEmployeesDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return EmployeeCollectionSchema.parse(await response.json())
}

// La fiche d'un employé (panneau de détail) : 404 s'il n'existe pas (ou plus).
export const fetchEmployeeApi = async (id: string, signal?: AbortSignal) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    signal,
  })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}

// Les grades (rôles) existants, du plus haut rang au plus bas : les choix du filtre « Grade ».
export const fetchEmployeeGradesApi = async (signal?: AbortSignal) => {
  const response = await fetch(`${COLLECTION_URL}/grades`, { signal })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeGradesSchema.parse(await response.json())
}

// Vérifie qu'un identifiant (la partie avant `@`) est libre : 200 avec l'email qu'il donnerait, 409 s'il
// est déjà pris, 400 s'il est invalide, avec le message du formulaire. Ne crée rien : c'est le bouton
// « Vérifier » de l'étape 2 ; un compte peut être créé entre-temps, `createEmployeeApi` tranche.
export const checkEmployeeLoginApi = async (
  login: string,
  signal?: AbortSignal
) => {
  const queryString = toQueryString({ login })
  const response = await fetch(
    queryString
      ? `${COLLECTION_URL}/check-login?${queryString}`
      : `${COLLECTION_URL}/check-login`,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return CheckLoginResultSchema.parse(await response.json())
}

// Crée la fiche et son compte de connexion. L'API répond 201 avec l'employé créé et, si
// `password` manquait, le mot de passe qu'elle a généré.
export const createEmployeeApi = async (input: CreateEmployeeDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return CreateEmployeeResultSchema.parse(await response.json())
}

// Modifie la fiche : seuls les champs envoyés changent (au moins un). Le grade a sa propre route.
// L'id part dans l'URL, jamais dans le corps.
export const updateEmployeeApi = async (
  id: string,
  input: UpdateEmployeeDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}

// Change le grade, donc le rôle du compte de l'employé.
export const changeEmployeeRoleApi = async (
  id: string,
  input: ChangeRoleDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}/role`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}

// Supprime un employé (son compte de connexion, puis sa fiche). L'API répond sans corps (204) ou
// lève : 404 (introuvable), 409 (sa propre fiche, le dernier Admin), 403 (rang supérieur).
export const removeEmployeeApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs employés, résultat employé par employé : `success` liste les ids supprimés,
// `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removeEmployeesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })

// Suspend un employé : son compte est bloqué dès l'appel. 409 pour sa propre fiche, une fiche sans
// compte ou un employé déjà suspendu ; 403 pour un rang supérieur. L'id part dans l'URL.
export const suspendEmployeeApi = async (
  id: string,
  input: SuspendEmployeeDto
) => {
  const response = await fetch(
    `${ITEM_URL}/${encodeURIComponent(id)}/suspend`,
    {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(input),
    }
  )
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}

// Lève la suspension en cours d'un employé : son compte se rouvre aussitôt. 409 pour un employé pas
// suspendu ou sans compte ; 403 pour un rang supérieur. L'id part dans l'URL, il n'y a pas de corps.
export const liftEmployeeApi = async (id: string) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}/lift`, {
    method: "POST",
  })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}

// Lève la suspension de plusieurs employés, résultat employé par employé : `success` liste les ids
// rouverts, `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande
// refusée (permission, sélection vide) lève.
export const liftEmployeesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/lift`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })

// Suspend plusieurs employés avec le même motif, début et fin, résultat employé par employé :
// `success` liste les ids suspendus, `fail` les autres avec leur raison. Un échec partiel ne lève
// pas ; seule une demande refusée (permission, sélection vide) lève.
// Attribue le même grade à plusieurs employés, résultat employé par employé (`{ success, fail }`). Un
// grade inconnu ou trop haut refuse toute la demande (404, 403).
export const changeEmployeesRoleApi = (ids: string[], roleId: string) =>
  sendInBatches(ids, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/role`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, roleId }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })

// Affecte plusieurs employés aux mêmes zones, résultat employé par employé (`{ success, fail }`) : `zoneIds` remplace
// l'affectation de chacun, une liste vide la retire. Une zone inconnue (400) refuse toute la demande. Pour un seul
// employé : `updateEmployeeApi` avec `{ zoneIds }`.
export const setEmployeesZonesApi = (ids: string[], zoneIds: string[]) =>
  sendInBatches(ids, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/zones`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, zoneIds }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })

export const suspendEmployeesApi = (ids: string[], input: SuspendEmployeeDto) =>
  sendInBatches(ids, DELETE_MANY_EMPLOYEES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/suspend`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, ...input }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyEmployeesResultSchema.parse(await response.json())
  })
