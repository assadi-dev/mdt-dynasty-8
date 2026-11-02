"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import {
  createTransactionSchema,
  type Transaction,
  type UpdateTransactionDto,
} from "@/features/transactions/dto/schema"

import { useTransactionMutation } from "./use-transaction-mutation"

// Les quatre champs qu'une modification change : les mêmes règles que l'ajout, tirées du même schéma.
const editTransactionSchema = createTransactionSchema.pick({
  status: true,
  keyCount: true,
  keyNumber: true,
  invoiceNumber: true,
})

type EditTransactionInput = z.input<typeof editTransactionSchema>
type EditTransaction = z.output<typeof editTransactionSchema>

// Le formulaire de modification d'une location ou vente : son statut, ses clés et sa facture (le client, le
// bien, le prix, la marge et les taxes sont figés à l'enregistrement). Seuls les champs touchés partent dans la requête :
// un collègue qui a changé un autre champ entre-temps n'est pas écrasé. Le toast part de la mutation ; la
// fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useTransactionEditForm({
  transaction,
  onSuccess,
}: {
  transaction: Transaction
  onSuccess: () => void
}) {
  const { update } = useTransactionMutation()

  const form = useForm<EditTransactionInput, unknown, EditTransaction>({
    resolver: zodResolver(editTransactionSchema),
    mode: "onChange",
    defaultValues: {
      status: transaction.status,
      keyCount: transaction.keyCount,
      keyNumber: transaction.keyNumber,
      invoiceNumber: transaction.invoiceNumber ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    const { dirtyFields } = form.formState
    const dto: UpdateTransactionDto = {}
    if (dirtyFields.status) dto.status = values.status
    if (dirtyFields.keyCount) dto.keyCount = values.keyCount
    if (dirtyFields.keyNumber) dto.keyNumber = values.keyNumber
    if (dirtyFields.invoiceNumber)
      dto.invoiceNumber = values.invoiceNumber ?? ""
    update.mutate({ id: transaction.id, dto }, { onSuccess })
  })

  return { form, onSubmit, isPending: update.isPending }
}
