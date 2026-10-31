"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import type { Client } from "@/features/clients/dto/schema"
import type { PropertyOption } from "@/features/properties/dto/schema"
import {
  createSaleLocationSchema,
  type CreateSaleLocation,
  type CreateSaleLocationDto,
} from "@/features/sale-locations/dto/schema"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useFormSteps } from "@/hooks/use-form-steps"
import {
  basePriceFor,
  offersCommercialMode,
  priceBreakdown,
} from "@/lib/price-adjustment"

import {
  SALE_LOCATION_STEP_COUNT,
  SALE_LOCATION_STEPS,
} from "../types/sale-location-step"
import { useSaleLocationFormOptions } from "./use-sale-location-form-options"
import { useSaleLocationMutation } from "./use-sale-location-mutation"

// Une nouvelle location ou vente : rien de choisi, aucune taxe cochée, « En cours », une clé. Le prix n'est
// pas saisi : il vient du bien et du type (`basePrice` reste vide, c'est `selectType` qui le pose).
export const EMPTY_SALE_LOCATION: CreateSaleLocationDto = {
  clientId: "",
  propertyId: "",
  transactionTypeId: "",
  basePrice: undefined,
  taxIds: [],
  status: "ongoing",
  keyCount: 1,
  keyNumber: "",
  invoiceNumber: "",
}

// Le formulaire d'ajout d'une location ou vente, de ses trois étapes (maquette `DKaWZ`, `bZR8z`,
// `IJQ5o`). Le schéma est celui de la feature (une seule source de vérité avec l'API) ; « Suivant » ne
// valide que les champs de l'étape (`SALE_LOCATION_STEPS`). Le toast part de la mutation ; `onSuccess`
// n'est appelé qu'à la réussite (la fenêtre se ferme) : en cas d'échec, la saisie reste.
//
// Le formulaire ne tient que des identifiants ; le client et le bien choisis sont gardés à part, en entier
// (nom, téléphone, prix, mode) : l'étape 2 en tire les types proposés et le prix de départ, le
// récapitulatif les affiche.
//  - Le **type** dit location ou vente, donc quel prix du bien sert de base (`basePriceFor`) ; seuls les
//    types que le bien accepte sont proposés (`offersCommercialMode`).
//  - Changer de **bien** garde le type s'il convient encore (le prix est repris du nouveau bien), sinon le
//    vide.
//  - Le **prix de base** est celui du bien tant qu'on n'y touche pas ; « Modifier » le rend saisissable
//    (prix négocié), « Reprendre le prix du bien » le rétablit.
// Le total affiché est un aperçu (`priceBreakdown`) : le serveur recalcule tout à l'enregistrement.
//
// `mode: "onChange"` : un champ se revalide à chaque modification, si bien que l'erreur laissée par un
// « Suivant » refusé disparaît dès que le champ est corrigé.
export function useSaleLocationForm({ onSuccess }: { onSuccess: () => void }) {
  const { create } = useSaleLocationMutation()
  const options = useSaleLocationFormOptions()
  const [client, setClient] = useState<Client | null>(null)
  const [property, setProperty] = useState<PropertyOption | null>(null)
  const [isEditingPrice, setIsEditingPrice] = useState(false)

  const form = useForm<CreateSaleLocationDto, unknown, CreateSaleLocation>({
    resolver: zodResolver(createSaleLocationSchema),
    mode: "onChange",
    defaultValues: EMPTY_SALE_LOCATION,
  })
  const [transactionTypeId, basePrice, taxIds] = useWatch({
    control: form.control,
    name: ["transactionTypeId", "basePrice", "taxIds"],
  })

  const { transactionTypes, taxes } = options
  const compatibleTypes = useMemo(
    () =>
      property
        ? transactionTypes.filter((type) =>
            offersCommercialMode(property.commercialMode, type.commercialMode)
          )
        : [],
    [property, transactionTypes]
  )
  const type = transactionTypes.find(({ id }) => id === transactionTypeId)
  // Le prix du bien selon le type : la valeur que « Reprendre le prix du bien » rétablit.
  const suggestedPrice =
    property && type ? basePriceFor(property, type.commercialMode) : null
  const checkedTaxes = useMemo(
    () => taxes.filter(({ id }) => taxIds?.includes(id)),
    [taxes, taxIds]
  )
  const breakdown =
    type && typeof basePrice === "number"
      ? priceBreakdown(basePrice, type, checkedTaxes)
      : null

  const steps = useFormSteps({
    count: SALE_LOCATION_STEP_COUNT,
    validateStep: (index) =>
      form.trigger([...SALE_LOCATION_STEPS[index].fields]),
  })

  const selectClient = (next: Client | null) => {
    setClient(next)
    form.setValue("clientId", next?.id ?? "", {
      shouldValidate: true,
      shouldDirty: true,
    })
  }

  // Pose le type et, avec lui, le prix du bien (`from`) ; sans type ou sans bien, les deux sont vidés.
  const applyType = (
    next: TransactionType | undefined,
    from: PropertyOption | null
  ) => {
    form.setValue("transactionTypeId", next?.id ?? "", { shouldDirty: true })
    form.setValue(
      "basePrice",
      next && from ? basePriceFor(from, next.commercialMode) : undefined,
      { shouldDirty: true, shouldValidate: next !== undefined }
    )
    setIsEditingPrice(false)
  }

  const selectProperty = (next: PropertyOption | null) => {
    setProperty(next)
    form.setValue("propertyId", next?.id ?? "", {
      shouldValidate: true,
      shouldDirty: true,
    })
    const kept =
      next &&
      type &&
      offersCommercialMode(next.commercialMode, type.commercialMode)
        ? type
        : undefined
    applyType(kept, next)
  }

  const selectType = (id: string) =>
    applyType(
      transactionTypes.find((item) => item.id === id),
      property
    )

  const resetPrice = () => {
    if (suggestedPrice === null) return
    form.setValue("basePrice", suggestedPrice, {
      shouldDirty: true,
      shouldValidate: true,
    })
    setIsEditingPrice(false)
  }

  const save = form.handleSubmit((values) =>
    create.mutate(values, { onSuccess })
  )

  // Entrée dans un champ des deux premières étapes passe à la suivante au lieu d'enregistrer d'un coup.
  const onSubmit = (event?: React.BaseSyntheticEvent) => {
    event?.preventDefault()
    return steps.isLast ? save() : steps.next()
  }

  return {
    form,
    steps,
    onSubmit,
    isPending: create.isPending,
    client,
    property,
    type,
    compatibleTypes,
    checkedTaxes,
    suggestedPrice,
    breakdown,
    isEditingPrice,
    startEditingPrice: () => setIsEditingPrice(true),
    selectClient,
    selectProperty,
    selectType,
    resetPrice,
    options,
  }
}

export type SaleLocationFormState = ReturnType<typeof useSaleLocationForm>
