"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createLinkSchema,
  type CreateLink,
  type CreateLinkDto,
  type Link,
} from "@/features/links/dto/schema"

import { useLinkMutation } from "./use-link-mutation"

// Le formulaire d'ajout et de modification d'un lien. `link` présent : il modifie ce lien ;
// absent : il en ajoute un. Le schéma est celui de la feature (une seule source de vérité avec
// l'API). `canPublish` : sans ce droit, `isPublic` n'est jamais envoyé, car l'API refuse tout
// changement de visibilité à qui ne peut pas publier. Le toast part de la mutation ; la fenêtre ne
// se ferme qu'à la réussite (`onSuccess`) : en cas d'échec, la saisie reste.
export function useLinkForm({
  link,
  canPublish,
  onSuccess,
}: {
  link?: Link
  canPublish: boolean
  onSuccess: () => void
}) {
  const { create, update } = useLinkMutation()

  const form = useForm<CreateLinkDto, unknown, CreateLink>({
    resolver: zodResolver(createLinkSchema),
    defaultValues: {
      title: link?.title ?? "",
      description: link?.description ?? "",
      url: link?.url ?? "",
      isPublic: link?.isPublic ?? false,
    },
  })

  const onSubmit = form.handleSubmit(({ isPublic, ...values }) => {
    if (link) {
      update.mutate(
        { id: link.id, ...values, ...(canPublish && { isPublic }) },
        { onSuccess }
      )
    } else {
      create.mutate(
        { ...values, isPublic: canPublish && isPublic },
        { onSuccess }
      )
    }
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
