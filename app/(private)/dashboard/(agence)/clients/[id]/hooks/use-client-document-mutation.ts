"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { CLIENT_DOCUMENT } from "@/constants/client-document"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { CLIENTS } from "../../services/clients.queries"
import {
  createClientDocumentApi,
  removeClientDocumentApi,
} from "../services/client-documents.api"
import { CLIENT_DOCUMENTS } from "../services/client-documents.queries"
import type {
  CreateClientDocumentsInput,
  CreateClientDocumentsResult,
  RemoveClientDocumentInput,
} from "../types/document"

// Les raisons d'échec d'un ajout multiple, sans doublon : « Le fichier dépasse 5 Mo. » ne s'écrit qu'une fois
// pour trois fichiers.
const failureReasons = ({ fail }: CreateClientDocumentsResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Les actions d'écriture sur les documents d'un client. Chacune invalide les lectures qu'elle touche, et
// seulement celles-là : les pages de documents du client, et sa fiche ainsi que la liste des clients, dont les
// cartes disent « N documents » (`documentCount`). Puis un toast.
export function useClientDocumentMutation() {
  const queryClient = useQueryClient()

  const invalidate = (clientId: string) => {
    for (const queryKey of [
      CLIENT_DOCUMENTS.collection(clientId),
      CLIENTS.detail(clientId),
      CLIENTS.collection,
    ]) {
      queryClient.invalidateQueries({ queryKey })
    }
  }

  // Plusieurs fichiers : **un par un**, dans l'ordre, une requête chacun (`POST /client/[id]/document`). Un échec
  // n'arrête pas les suivants ; la mutation ne lève donc jamais pour un fichier refusé, elle rend le résultat
  // fichier par fichier, comme une action multiple de l'API. La liste se recharge dès qu'un fichier est
  // ajouté. Tout réussi : toast de réussite ; rien d'ajouté : toast d'erreur avec les raisons ; entre les deux :
  // toast d'avertissement.
  const createMany = useMutation({
    mutationFn: async ({
      clientId,
      documents,
      onProgress,
    }: CreateClientDocumentsInput): Promise<CreateClientDocumentsResult> => {
      const result: CreateClientDocumentsResult = { success: [], fail: [] }
      for (const [index, document] of documents.entries()) {
        try {
          await createClientDocumentApi({ clientId, ...document })
          result.success.push(index)
        } catch (error) {
          result.fail.push({
            index,
            reason: userFacingMessage(error) ?? CLIENT_DOCUMENT.error.create,
          })
        }
        onProgress?.(index + 1, documents.length)
      }
      return result
    },
    onSuccess: (result, { clientId, documents }) => {
      if (result.success.length > 0) invalidate(clientId)
      const isSingle = documents.length === 1

      if (result.fail.length === 0) {
        toast.success({
          title: isSingle
            ? CLIENT_DOCUMENT.success.create
            : CLIENT_DOCUMENT.success.createMany(documents.length),
        })
      } else if (result.success.length === 0) {
        toast.error({
          title: isSingle
            ? CLIENT_DOCUMENT.error.create
            : CLIENT_DOCUMENT.error.createMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: CLIENT_DOCUMENT.partial.createMany(
            result.success.length,
            documents.length
          ),
          description: failureReasons(result),
        })
      }
    },
  })

  // Un document : l'API répond sans corps (204) ou lève (404).
  const remove = useMutation({
    mutationFn: (input: RemoveClientDocumentInput) =>
      removeClientDocumentApi(input),
    onSuccess: (_data, { clientId }) => {
      invalidate(clientId)
      toast.success({ title: CLIENT_DOCUMENT.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: CLIENT_DOCUMENT.error.delete,
        description: userFacingMessage(error),
      }),
  })

  return { createMany, remove }
}
