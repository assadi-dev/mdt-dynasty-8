"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { useFetchPropertyOptions } from "@/app/(private)/dashboard/(entreprise)/properties/hooks/use-fetch-property-options"
import type { PropertyOption } from "@/features/properties/dto/schema"
import {
  createTransactionSchema,
  editTransactionFormSchema,
  type CreateTransaction,
  type CreateTransactionDto,
  type Transaction,
} from "@/features/transactions/dto/schema"
import { useFormSteps } from "@/hooks/use-form-steps"
import {
  basePriceFor,
  offersCommercialMode,
  priceBreakdown,
} from "@/lib/price-adjustment"

import {
  toRecordedProperty,
  toTaxChoices,
  toTransactionChanges,
  toTransactionFormValues,
  toTypeChoices,
} from "../services/transactions.utils"
import type {
  TransactionClientChoice,
  TransactionTypeChoice,
} from "../types/transaction"
import {
  TRANSACTION_STEP_COUNT,
  TRANSACTION_STEPS,
} from "../types/transaction-step"
import { useTransactionFormOptions } from "./use-transaction-form-options"
import { useTransactionMutation } from "./use-transaction-mutation"

// Une nouvelle location ou vente : rien de choisi, aucune taxe cochée, « En cours », une clé. Le prix n'est
// pas saisi : il vient du bien et du type (`basePrice` reste vide, c'est `selectType` qui le pose).
export const EMPTY_TRANSACTION: CreateTransactionDto = {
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

// Le formulaire d'une location ou vente, de ses trois étapes (maquette `DKaWZ`, `bZR8z`, `IJQ5o`) : l'ajout, et
// la **modification** quand on lui donne la `transaction`. Le schéma est celui de la feature (une seule source de
// vérité avec l'API) ; « Suivant » ne valide que les champs de l'étape (`TRANSACTION_STEPS`). Le toast part de la
// mutation ; `onSuccess` n'est appelé qu'à la réussite (la fenêtre se ferme) : en cas d'échec, la saisie reste.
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
// En **modification**, le formulaire part de la transaction, ses trois étapes déjà atteintes. Sa marge, ses taxes et
// son prix restent proposés tels qu'enregistrés ; tant que le bien et le sens (location ou vente) sont les siens,
// changer de type garde le prix, et y revenir rétablit le prix enregistré. Seuls les champs changés partent.
//
// `mode: "onChange"` : un champ se revalide à chaque modification, si bien que l'erreur laissée par un
// « Suivant » refusé disparaît dès que le champ est corrigé.
export function useTransactionForm({
  transaction,
  onSuccess,
}: {
  transaction?: Transaction
  onSuccess: () => void
}) {
  const { create, update } = useTransactionMutation()
  const options = useTransactionFormOptions()
  const propertyOptions = useFetchPropertyOptions()
  const [client, setClient] = useState<TransactionClientChoice | null>(
    transaction?.client ?? null
  )
  // `undefined` : rien de choisi à la main (en modification, le bien de la transaction).
  const [pickedProperty, setPickedProperty] = useState<
    PropertyOption | null | undefined
  >(undefined)
  const [isEditingPrice, setIsEditingPrice] = useState(false)

  const form = useForm<CreateTransactionDto, unknown, CreateTransaction>({
    resolver: zodResolver(
      transaction
        ? editTransactionFormSchema(transaction.basePrice)
        : createTransactionSchema
    ),
    mode: "onChange",
    defaultValues: transaction
      ? toTransactionFormValues(transaction)
      : EMPTY_TRANSACTION,
  })
  const values = useWatch({ control: form.control }) as CreateTransactionDto
  const { transactionTypeId, basePrice, taxIds } = values

  const recorded = useMemo(
    () =>
      transaction
        ? toRecordedProperty(transaction, propertyOptions.data)
        : null,
    [transaction, propertyOptions.data]
  )
  // Le bien de la transaction, choisi ou rechoisi, est toujours lu de `recorded` (choisissable, à jour).
  const property =
    recorded &&
    (pickedProperty === undefined ||
      pickedProperty?.id === recorded.property.id)
      ? recorded.property
      : (pickedProperty ?? null)
  const isRecordedProperty = (candidate: PropertyOption | null) =>
    candidate !== null && candidate.id === transaction?.property.id

  const transactionTypes = useMemo<readonly TransactionTypeChoice[]>(
    () =>
      transaction
        ? toTypeChoices(transaction, options.transactionTypes)
        : options.transactionTypes,
    [transaction, options.transactionTypes]
  )
  const taxes = useMemo(
    () =>
      transaction
        ? toTaxChoices(transaction.taxes, options.taxes)
        : options.taxes,
    [transaction, options.taxes]
  )

  // Le bien accepte-t-il ce type ? Celui de la transaction reste accepté sur son propre bien, même si le bien a
  // changé de mode depuis.
  const accepts = (candidate: PropertyOption, type: TransactionTypeChoice) =>
    offersCommercialMode(candidate.commercialMode, type.commercialMode) ||
    (isRecordedProperty(candidate) &&
      type.id === transaction?.transactionTypeId)
  const compatibleTypes = property
    ? transactionTypes.filter((type) => accepts(property, type))
    : []
  const type = transactionTypes.find(({ id }) => id === transactionTypeId)
  // Le prix du bien selon le type : la valeur que « Reprendre le prix du bien » rétablit. Inconnu pour le bien d'une
  // transaction absent de la liste de choix.
  const suggestedPrice =
    property && type && (!isRecordedProperty(property) || recorded?.isListed)
      ? basePriceFor(property, type.commercialMode)
      : null
  const checkedTaxes = useMemo(
    () => taxes.filter(({ id }) => taxIds?.includes(id)),
    [taxes, taxIds]
  )
  const changes = transaction ? toTransactionChanges(transaction, values) : null
  const computed =
    type && typeof basePrice === "number"
      ? priceBreakdown(basePrice, type, checkedTaxes)
      : null
  // Prix, marge et taxes inchangés : le total reste celui enregistré, le serveur ne le recalcule pas.
  const isRecordedPrice =
    changes !== null &&
    changes.keptTaxes === undefined &&
    basePrice === transaction?.basePrice &&
    type?.value === transaction?.margin.value &&
    type?.operator === transaction?.margin.operator
  const breakdown =
    computed && transaction && isRecordedPrice
      ? { ...computed, total: transaction.total }
      : computed

  const steps = useFormSteps({
    count: TRANSACTION_STEP_COUNT,
    validateStep: (index) => form.trigger([...TRANSACTION_STEPS[index].fields]),
    initialReached: transaction ? TRANSACTION_STEP_COUNT - 1 : 0,
  })

  const selectClient = (next: TransactionClientChoice | null) => {
    setClient(next)
    form.setValue("clientId", next?.id ?? "", {
      shouldValidate: true,
      shouldDirty: true,
    })
  }

  // Le bien et le sens de la transaction : son prix enregistré y a toujours un sens.
  const isRecordedDeal = (
    candidate: PropertyOption | null,
    candidateType: TransactionTypeChoice | undefined
  ) =>
    isRecordedProperty(candidate) &&
    candidateType?.commercialMode === transaction?.commercialMode

  // Pose le type et, avec lui, le prix : celui du bien (`from`), ou celui de la transaction sur son bien et dans son
  // sens (gardé s'il y était déjà, rétabli si l'on y revient). Sans type ou sans bien, les deux sont vidés.
  const applyType = (
    next: TransactionTypeChoice | undefined,
    from: PropertyOption | null
  ) => {
    const price = !(next && from)
      ? undefined
      : !(transaction && isRecordedDeal(from, next))
        ? basePriceFor(from, next.commercialMode)
        : isRecordedDeal(property, type)
          ? form.getValues("basePrice")
          : transaction.basePrice
    form.setValue("transactionTypeId", next?.id ?? "", { shouldDirty: true })
    form.setValue("basePrice", price, {
      shouldDirty: true,
      shouldValidate: next !== undefined,
    })
    setIsEditingPrice(false)
  }

  const selectProperty = (next: PropertyOption | null) => {
    setPickedProperty(next)
    form.setValue("propertyId", next?.id ?? "", {
      shouldValidate: true,
      shouldDirty: true,
    })
    applyType(next && type && accepts(next, type) ? type : undefined, next)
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

  const save = form.handleSubmit(
    (valid) => {
      if (!transaction) return create.mutate(valid, { onSuccess })
      const dto = toTransactionChanges(transaction, valid)
      if (Object.keys(dto).length === 0) return
      update.mutate({ id: transaction.id, dto }, { onSuccess })
    },
    // Les étapes déjà atteintes se sautent : un champ invalide ramène à la sienne.
    (errors) => {
      const index = TRANSACTION_STEPS.findIndex((step) =>
        step.fields.some((field) => errors[field])
      )
      if (index >= 0) steps.goTo(index)
    }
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
    isPending: create.isPending || update.isPending,
    isEdit: transaction !== undefined,
    // Une modification sans changement n'a rien à enregistrer.
    hasChanges: changes === null || Object.keys(changes).length > 0,
    // Le bien de la transaction modifiée, pour que la liste le propose toujours.
    recordedProperty: recorded?.property ?? null,
    recordedPrice: transaction?.basePrice,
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
    options: { ...options, taxes },
  }
}

export type TransactionFormState = ReturnType<typeof useTransactionForm>
