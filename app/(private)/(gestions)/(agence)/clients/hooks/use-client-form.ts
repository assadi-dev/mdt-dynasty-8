"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createClientSchema,
  type Client,
  type CreateClient,
  type CreateClientDto,
} from "@/features/clients/dto/schema"

import { useClientMutation } from "./use-client-mutation"

// Le formulaire d'ajout et de modification d'un client. `client` présent : il modifie ce
// client ; absent : il en ajoute un. Le schéma est celui de la feature (une seule source de
// vérité avec l'API). Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite
// (`onSuccess`) : en cas d'échec, la saisie reste.
export function useClientForm({
  client,
  onSuccess,
}: {
  client?: Client
  onSuccess: () => void
}) {
  const { create, update } = useClientMutation()

  const form = useForm<CreateClientDto, unknown, CreateClient>({
    resolver: zodResolver(createClientSchema),
    defaultValues: {
      lastName: client?.lastName ?? "",
      firstName: client?.firstName ?? "",
      gender: client?.gender,
      phone: client?.phone ?? "",
      isDead: client?.isDead ?? false,
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (client) update.mutate({ id: client.id, ...values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
