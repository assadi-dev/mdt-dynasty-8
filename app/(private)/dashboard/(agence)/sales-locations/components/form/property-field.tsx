"use client"

import { useId, useMemo } from "react"
import { Controller, type Control } from "react-hook-form"

import { useFetchPropertyOptions } from "@/app/(private)/dashboard/(entreprise)/properties/hooks/use-fetch-property-options"
import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { BO_COMBOBOX } from "@/components/shared/Inputs/bo-field"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { PropertyCover } from "@/components/shared/Properties/property-cover"
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/components/ui/combobox"
import { InputGroupAddon } from "@/components/ui/input-group"
import { PROPERTY } from "@/constants/property"
import { TRANSACTION } from "@/constants/transaction"
import type { PropertyOption } from "@/features/properties/dto/schema"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"

// Un groupe de la liste, au format de Base UI : `value` est le titre du groupe (le nom du type de propriété).
type PropertyGroup = { value: string; items: PropertyOption[] }

// Une seule référence tant que rien n'est chargé : une liste neuve à chaque rendu ferait croire à la liste
// qu'elle change.
const NO_GROUPS: PropertyGroup[] = []

// La vignette du bien dans le champ et dans la liste : sa couverture, à l'échelle de la ligne.
function Cover({ property }: { property: PropertyOption }) {
  return (
    <PropertyCover
      url={property.coverUrl}
      className="h-8 w-[44px] rounded-md"
    />
  )
}

// « Bien immobilier » (étape 1, maquette `DKaWZ`) : une liste avec recherche sur le nom du bien, **groupée par
// type de propriété** (Appartement, Bureau, Garage…), qui montre les biens en ligne (`GET /api/v1/property-options`, une seule requête, la saisie
// filtre la liste chargée). Chaque ligne, de 52 px : la vignette, le nom, la pastille du mode de
// commercialisation (« Location et vente » : le bien accepte les deux types de transaction). Un bien en ligne
// qui n'est pas disponible est listé mais grisé et non choisissable : le serveur refuse de le louer ou de le
// vendre.
export function PropertyField({
  control,
  selected,
  current,
  onSelect,
}: {
  control: Control<CreateTransactionDto>
  selected: PropertyOption | null
  // Le bien de la transaction modifiée : toujours proposé et choisissable, même indisponible ou hors ligne.
  current?: PropertyOption | null
  onSelect: (property: PropertyOption | null) => void
}) {
  const T = TRANSACTION.form.property
  const inputId = useId()
  const errorId = `${inputId}-error`
  const options = useFetchPropertyOptions()

  const groupsData = options.data
  const groups = useMemo(() => {
    if (!groupsData && !current) return NO_GROUPS
    const listed: PropertyGroup[] = (groupsData ?? []).map((group) => ({
      value: group.type?.name ?? T.noType,
      items: group.properties.map((property) =>
        property.id === current?.id ? current : property
      ),
    }))
    const isListed = listed.some(({ items }) =>
      items.some((property) => property.id === current?.id)
    )
    return current && !isListed
      ? [{ value: T.recordedGroup, items: [current] }, ...listed]
      : listed
  }, [groupsData, current, T.noType, T.recordedGroup])

  return (
    <Controller
      control={control}
      name="propertyId"
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={inputId}
              required
              className={BO_COMBOBOX.labelClassName}
              requiredClassName={BO_COMBOBOX.requiredClassName}
            >
              {T.label}
            </FieldLabel>

            <Combobox
              items={groups}
              value={selected}
              itemToStringLabel={(property) => property.name}
              isItemEqualToValue={(item, value) => item.id === value.id}
              onValueChange={(next) => {
                field.onChange(next?.id ?? "")
                onSelect(next ?? null)
              }}
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <ComboboxInput
                id={inputId}
                ref={field.ref}
                name={field.name}
                placeholder={T.placeholder}
                // Ouverte, la liste masque le reste de la page aux lecteurs d'écran, `<label>` compris :
                // le champ garde son nom par `aria-label`.
                aria-label={T.label}
                aria-invalid={!!message}
                aria-required
                aria-describedby={message ? errorId : undefined}
                className={BO_COMBOBOX.inputClassName}
              >
                {selected ? (
                  <InputGroupAddon align="inline-start">
                    <Cover property={selected} />
                  </InputGroupAddon>
                ) : null}
              </ComboboxInput>
              <ComboboxContent className={BO_COMBOBOX.contentClassName}>
                {options.isError ? (
                  <p
                    role="alert"
                    className="px-3 py-4 text-center text-[13px] text-danger-text"
                  >
                    {T.loadError}
                  </p>
                ) : (
                  <ComboboxEmpty>
                    {options.isPending ? <LoaderSpinner /> : T.empty}
                  </ComboboxEmpty>
                )}
                <ComboboxList>
                  {(group: PropertyGroup) => (
                    <ComboboxGroup key={group.value} items={group.items}>
                      <ComboboxLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {group.value}
                      </ComboboxLabel>
                      <ComboboxCollection>
                        {(property: PropertyOption) => (
                          <ComboboxItem
                            key={property.id}
                            value={property}
                            disabled={!property.isAvailable}
                            className="min-h-[52px] gap-2.5"
                          >
                            <Cover property={property} />
                            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
                              {property.name}
                            </span>
                            {property.isAvailable ? null : (
                              <span className="shrink-0 text-[11px] text-muted-foreground">
                                {T.unavailable}
                              </span>
                            )}
                            <span className="shrink-0 rounded-full bg-tint/12 px-2 py-1 text-[11px] leading-none font-semibold text-gold">
                              {
                                PROPERTY.form.commercialModes[
                                  property.commercialMode
                                ].label
                              }
                            </span>
                          </ComboboxItem>
                        )}
                      </ComboboxCollection>
                    </ComboboxGroup>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>

            <FieldError
              id={errorId}
              message={message}
              className={BO_COMBOBOX.errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
