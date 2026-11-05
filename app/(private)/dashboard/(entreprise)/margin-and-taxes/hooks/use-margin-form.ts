"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createTransactionTypeSchema,
  type CreateTransactionTypeDto,
  type TransactionType,
} from "@/features/transaction-types/dto/schema"

import { useMarginMutation } from "./use-margin-mutation"

// Le formulaire d'ajout et de modification d'une marge. `margin` présent : il modifie cette marge ;
// absent : il en ajoute une. Le schéma est celui de la feature (une seule source de vérité avec
// l'API) : nom, commercialisation, pourcentage entier et sens sont obligatoires ; ni la commercialisation
// ni le sens ne se devinent (aucune carte n'est cochée à l'ajout). Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite
// (`onSuccess`) : en cas d'échec, la saisie reste.
export function useMarginForm({
  margin,
  onSuccess,
}: {
  margin?: TransactionType
  onSuccess: () => void
}) {
  const { create, update } = useMarginMutation()

  const form = useForm<CreateTransactionTypeDto>({
    resolver: zodResolver(createTransactionTypeSchema),
    defaultValues: {
      name: margin?.name ?? "",
      value: margin?.value,
      operator: margin?.operator,
      commercialMode: margin?.commercialMode,
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (margin) update.mutate({ id: margin.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
