"use client"

import { LockIcon } from "lucide-react"
import { useMemo } from "react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CHARGES } from "@/constants/charges"

import { useChargesView } from "../hooks/use-charges-view"
import { useFetchMarginCount } from "../hooks/use-fetch-margin-count"
import { useFetchTaxCount } from "../hooks/use-fetch-tax-count"
import { useFetchZoneCount } from "../hooks/use-fetch-zone-count"
import {
  CHARGES_VIEW_RESOURCE,
  CHARGES_VIEWS,
  type ChargesAbilities,
  type ChargesView,
} from "../types/charges"
import { ChargesTabs } from "./charges-tabs"
import { MarginsSection } from "./margins-section"
import { TaxesSection } from "./taxes-section"
import { ZonesSection } from "./zones-section"

// La page Marges et taxes (maquette `s1MplV`) : trois onglets, « Marges » (les types de transaction) et
// « Taxes », chacun son tableau et son simulateur, puis « Secteurs » (les zones), un tableau seul.
// L'onglet vit dans l'URL (`?view=taxes`, les marges par défaut) ; changer d'onglet repart d'une liste
// neuve. Un onglet dont l'utilisateur n'a pas le droit de lecture n'est pas proposé ; sans aucun droit de
// lecture, la page l'explique. Les nombres des onglets viennent de trois requêtes d'une ligne, rechargées
// avec la liste après une mutation.
export function ChargesPageClient({
  abilities,
}: {
  abilities: ChargesAbilities
}) {
  const available = useMemo(
    () =>
      CHARGES_VIEWS.filter(
        (id) => abilities[CHARGES_VIEW_RESOURCE[id]].canRead
      ),
    [abilities]
  )
  const { view, setView } = useChargesView(available)
  const marginCount = useFetchMarginCount({ enabled: abilities.margin.canRead })
  const taxCount = useFetchTaxCount({ enabled: abilities.tax.canRead })
  const zoneCount = useFetchZoneCount({ enabled: abilities.zone.canRead })

  if (!view) {
    return (
      <ListEmpty
        icon={LockIcon}
        title={CHARGES.noAccess.title}
        description={CHARGES.noAccess.description}
      />
    )
  }

  const tabs = (
    <ChargesTabs
      view={view}
      available={available}
      counts={
        {
          margins: marginCount.data,
          taxes: taxCount.data,
          zones: zoneCount.data,
        } satisfies Partial<Record<ChargesView, number | undefined>>
      }
      onChange={setView}
    />
  )

  switch (view) {
    case "margins":
      return <MarginsSection abilities={abilities.margin} tabs={tabs} />
    case "taxes":
      return <TaxesSection abilities={abilities.tax} tabs={tabs} />
    case "zones":
      return <ZonesSection abilities={abilities.zone} tabs={tabs} />
  }
}
