import { readHttpError } from "@/core/http/http-errors"
import {
  RoleCollectionSchema,
  RoleListItemSchema,
  RoleMembersSchema,
  type CreateRoleDto,
  type DeleteRoleDto,
  type UpdateRoleDto,
} from "@/features/roles/dto/schema"
import { toQueryString } from "@/lib/query-string"

// La collection se lit au pluriel ; un rôle se crée, se modifie et se supprime au singulier
// (`app/api/v1/(roles)`).
const COLLECTION_URL = "/api/v1/roles"
const ITEM_URL = "/api/v1/role"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Tous les rôles, du plus haut rang au plus bas, avec leurs actions et leur nombre de membres.
export const fetchRoleCollectionApi = async (signal?: AbortSignal) => {
  const response = await fetch(COLLECTION_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return RoleCollectionSchema.parse(await response.json())
}

// Les fiches employé dont le compte porte ce rôle.
export const fetchRoleMembersApi = async (id: string, signal?: AbortSignal) => {
  const response = await fetch(
    `${ITEM_URL}/${encodeURIComponent(id)}/members`,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return RoleMembersSchema.parse(await response.json())
}

// Crée un rôle juste sous `afterRoleId` ; `copyFromRoleId` en reprend les actions.
export const createRoleApi = async (input: CreateRoleDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return RoleListItemSchema.parse(await response.json())
}

// Modifie le nom et/ou remplace la liste entière des actions. L'id part dans l'URL, jamais dans le
// corps.
export const updateRoleApi = async (id: string, input: UpdateRoleDto) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return RoleListItemSchema.parse(await response.json())
}

// Supprime un rôle ; ses membres passent à `reassignToId` (obligatoire s'il y en a). L'API répond
// sans corps (204) ou lève : 400 (pas de rôle d'accueil), 403, 404.
export const removeRoleApi = async (
  id: string,
  input: DeleteRoleDto = {}
): Promise<void> => {
  const queryString = toQueryString(input)
  const url = `${ITEM_URL}/${encodeURIComponent(id)}`
  const response = await fetch(queryString ? `${url}?${queryString}` : url, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}
