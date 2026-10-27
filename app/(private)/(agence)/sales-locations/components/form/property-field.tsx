"use client"

import { useState } from "react"
import type { Control } from "react-hook-form"

import { useFetchPropertyCollection } from "@/app/(private)/(agence)/properties/hooks/use-fetch-property-collection"
import { BO_COMBOBOX } from "@/components/shared/Inputs/bo-field"
import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { PROPERTY } from "@/constants/property"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { Property } from "@/features/properties/dto/schema"
import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { RemoteComboboxField } from "./remote-combobox-field"

const PROPERTIES_PAGE_SIZE = 20
const SEARCH_DELAY_MS = 300
// Une seule référence tant que rien n'est chargé : une liste neuve à chaque rendu ferait croire à la liste
// qu'elle change.
const NO_PROPERTIES: Property[] = []

// La vignette du bien dans le champ et dans la liste : sa couverture, à l'échelle de la ligne.
function Cover({ property }: { property: Property }) {
  return (
    <PropertyCover
      url={property.photos[0]?.url}
      className="h-8 w-[44px] rounded-md"
    />
  )
}

// « Bien immobilier » (étape 1, maquette `DKaWZ`) : une liste avec recherche côté serveur (nom, accroche,
// adresse), limitée aux biens **disponibles** (le serveur refuse les autres). Chaque ligne, de 52 px : la
// vignette, le nom, la catégorie et la pastille du mode de commercialisation (« Location et vente » : le bien
// accepte les deux types de transaction).
export function PropertyField({
  control,
  selected,
  categoryNames,
  onSelect,
}: {
  control: Control<CreateSaleLocationDto>
  selected: Property | null
  // Le nom d'une catégorie par son id : le bien n'en porte que l'id.
  categoryNames: ReadonlyMap<string, string>
  onSelect: (property: Property | null) => void
}) {
  const T = SALE_LOCATION.form.property
  const [search, setSearch] = useState("")
  const properties = useFetchPropertyCollection({
    search: useDebouncedValue(search, SEARCH_DELAY_MS),
    isAvailable: true,
    pageSize: PROPERTIES_PAGE_SIZE,
    orderBy: "name",
    orderDirection: "asc",
  })
  const categoryOf = (property: Property) =>
    (property.categoryId && categoryNames.get(property.categoryId)) ||
    T.noCategory

  return (
    <RemoteComboboxField
      control={control}
      name="propertyId"
      label={T.label}
      required
      items={properties.data?.items ?? NO_PROPERTIES}
      selected={selected}
      onSelect={onSelect}
      onSearch={setSearch}
      getValue={(property) => property.id}
      getLabel={(property) => property.name}
      renderLeading={(property) => <Cover property={property} />}
      renderItem={(property) => (
        <>
          <Cover property={property} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[13px] font-semibold text-lux-cream">
              {property.name}
            </span>
            <span className="truncate text-[11.5px] text-lux-muted">
              {categoryOf(property)}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-lux-gold/12 px-2 py-1 text-[11px] leading-none font-semibold text-lux-gold">
            {PROPERTY.form.commercialModes[property.commercialMode].label}
          </span>
        </>
      )}
      placeholder={T.placeholder}
      emptyText={T.empty}
      errorText={T.loadError}
      isPending={properties.isPending || properties.isPlaceholderData}
      isError={properties.isError}
      {...BO_COMBOBOX}
      itemClassName="min-h-[52px]"
    />
  )
}
