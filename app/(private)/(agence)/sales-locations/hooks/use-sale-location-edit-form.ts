"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import {
  createSaleLocationSchema,
  type SaleLocation,
  type UpdateSaleLocationDto,
} from "@/features/sale-locations/dto/schema"

import { useSaleLocationMutation } from "./use-sale-location-mutation"

// Les quatre champs qu'une modification change : les mêmes règles que l'ajout, tirées du même schéma.
const editSaleLocationSchema = createSaleLocationSchema.pick({
  status: true,
  keyCount: true,
  keyNumber: true,
  invoiceNumber: true,
})

type EditSaleLocationInput = z.input<typeof editSaleLocationSchema>
type EditSaleLocation = z.output<typeof editSaleLocationSchema>

// Le formulaire de modification d'une location ou vente : son statut, ses clés et sa facture (le client, le
// bien, le prix, la marge et les taxes sont figés à l'enregistrement). Seuls les champs touchés partent dans la requête :
// un collègue qui a changé un autre champ entre-temps n'est pas écrasé. Le toast part de la mutation ; la
// fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useSaleLocationEditForm({
  saleLocation,
  onSuccess,
}: {
  saleLocation: SaleLocation
  onSuccess: () => void
}) {
  const { update } = useSaleLocationMutation()

  const form = useForm<EditSaleLocationInput, unknown, EditSaleLocation>({
    resolver: zodResolver(editSaleLocationSchema),
    mode: "onChange",
    defaultValues: {
      status: saleLocation.status,
      keyCount: saleLocation.keyCount,
      keyNumber: saleLocation.keyNumber,
      invoiceNumber: saleLocation.invoiceNumber ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    const { dirtyFields } = form.formState
    const dto: UpdateSaleLocationDto = {}
    if (dirtyFields.status) dto.status = values.status
    if (dirtyFields.keyCount) dto.keyCount = values.keyCount
    if (dirtyFields.keyNumber) dto.keyNumber = values.keyNumber
    if (dirtyFields.invoiceNumber)
      dto.invoiceNumber = values.invoiceNumber ?? ""
    update.mutate({ id: saleLocation.id, dto }, { onSuccess })
  })

  return { form, onSubmit, isPending: update.isPending }
}
