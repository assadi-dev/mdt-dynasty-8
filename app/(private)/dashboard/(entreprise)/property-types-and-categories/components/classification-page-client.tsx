"use client"

import { LockIcon } from "lucide-react"
import { useMemo } from "react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { PROPERTY_CLASSIFICATION } from "@/constants/property-classification"

import { useClassificationView } from "../hooks/use-classification-view"
import { useFetchPropertyCategoryCount } from "../hooks/use-fetch-property-category-count"
import { useFetchPropertyTypeCount } from "../hooks/use-fetch-property-type-count"
import {
  CLASSIFICATION_VIEWS,
  type ClassificationAbilities,
  type ClassificationView,
} from "../types/classification"
import { ClassificationTabs } from "./classification-tabs"
import { PropertyCategoriesSection } from "./property-categories-section"
import { PropertyTypesSection } from "./property-types-section"

// La page Types et catégories : deux onglets, « Types » et « Catégories » de biens, chacun son tableau.
// L'onglet vit dans l'URL (`?view=categories`, les types par défaut) ; changer d'onglet repart d'une liste
// neuve. Un onglet dont l'utilisateur n'a pas le droit de lecture n'est pas proposé ; sans aucun droit de
// lecture, la page l'explique. Les nombres des onglets viennent de deux requêtes d'une ligne, rechargées avec
// la liste après une mutation.
export function ClassificationPageClient({
  abilities,
}: {
  abilities: ClassificationAbilities
}) {
  const available = useMemo(
    () =>
      CLASSIFICATION_VIEWS.filter(
        (id) => abilities[id === "types" ? "type" : "category"].canRead
      ),
    [abilities]
  )
  const { view, setView } = useClassificationView(available)
  const typeCount = useFetchPropertyTypeCount({
    enabled: abilities.type.canRead,
  })
  const categoryCount = useFetchPropertyCategoryCount({
    enabled: abilities.category.canRead,
  })

  if (!view) {
    return (
      <ListEmpty
        icon={LockIcon}
        title={PROPERTY_CLASSIFICATION.noAccess.title}
        description={PROPERTY_CLASSIFICATION.noAccess.description}
      />
    )
  }

  const tabs = (
    <ClassificationTabs
      view={view}
      available={available}
      counts={
        {
          types: typeCount.data,
          categories: categoryCount.data,
        } satisfies Partial<Record<ClassificationView, number | undefined>>
      }
      onChange={setView}
    />
  )

  return view === "types" ? (
    <PropertyTypesSection abilities={abilities.type} tabs={tabs} />
  ) : (
    <PropertyCategoriesSection abilities={abilities.category} tabs={tabs} />
  )
}
