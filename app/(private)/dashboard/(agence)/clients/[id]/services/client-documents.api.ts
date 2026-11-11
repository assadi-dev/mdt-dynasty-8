import { readHttpError } from "@/core/http/http-errors"
import {
  ClientDocumentCollectionSchema,
  ClientDocumentSchema,
  type ListClientDocumentsDto,
} from "@/features/client-documents/dto/schema"
import { toQueryString } from "@/lib/query-string"

import type {
  CreateClientDocumentInput,
  RemoveClientDocumentInput,
} from "../types/document"

// Les documents d'un client : `GET /api/v1/client/[id]/documents` (la page), `POST …/document` (l'ajout, un
// fichier en `multipart/form-data`) et `DELETE …/document/[documentId]`. `signal` annule la lecture quand
// TanStack Query n'en a plus besoin.
const collectionUrl = (clientId: string) =>
  `/api/v1/client/${encodeURIComponent(clientId)}/documents`
const itemUrl = (clientId: string) =>
  `/api/v1/client/${encodeURIComponent(clientId)}/document`

export const fetchClientDocumentsApi = async (
  clientId: string,
  query: ListClientDocumentsDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString
      ? `${collectionUrl(clientId)}?${queryString}`
      : collectionUrl(clientId),
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return ClientDocumentCollectionSchema.parse(await response.json())
}

// Le fichier part tel quel (pas de recadrage), avec son titre et sa description. Pas d'en-tête `Content-Type` :
// le navigateur pose lui-même celui du formulaire, avec sa frontière.
export const createClientDocumentApi = async ({
  clientId,
  file,
  title,
  description,
}: CreateClientDocumentInput) => {
  const form = new FormData()
  form.append("file", file)
  form.append("title", title ?? "")
  form.append("description", description ?? "")
  const response = await fetch(itemUrl(clientId), {
    method: "POST",
    body: form,
  })
  if (!response.ok) throw await readHttpError(response)
  return ClientDocumentSchema.parse(await response.json())
}

// Un document : l'API répond sans corps (204) ou lève (404).
export const removeClientDocumentApi = async ({
  clientId,
  id,
}: RemoveClientDocumentInput) => {
  const response = await fetch(
    `${itemUrl(clientId)}/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  )
  if (!response.ok) throw await readHttpError(response)
}
