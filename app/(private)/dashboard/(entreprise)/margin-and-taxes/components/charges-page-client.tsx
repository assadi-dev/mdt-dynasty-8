"use client"

import { LockIcon } from "lucide-react"
import { useMemo } from "react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { CHARGES } from "@/constants/charges"

import { useChargesView } from "../hooks/use-charges-view"
import { useFetchMarginCount } from "../hooks/use-fetch-margin-count"
import { useFetchTaxCount } from "../hooks/use-fetch-tax-count"
import {
  CHARGES_VIEWS,
  type ChargesAbilities,
  type ChargesView,
} from "../types/charges"
import { ChargesTabs } from "./charges-tabs"
import { MarginsSection } from "./margins-section"
import { TaxesSection } from "./taxes-section"

// La page Marges et taxes (maquette `s1MplV`) : deux onglets, « Marges » (les types de transaction) et
// « Taxes », chacun son tableau et son simulateur. L'onglet vit dans l'URL (`?view=taxes`, les marges
// par défaut) ; changer d'onglet repart d'une liste neuve. Un onglet dont l'utilisateur n'a pas le
// droit de lecture n'est pas proposé ; sans aucun droit de lecture, la page l'explique. Les nombres
// des onglets viennent de deux requêtes d'une ligne, rechargées avec la liste après une mutation.
export function ChargesPageClient({
  abilities,
}: {
  abilities: ChargesAbilities
}) {
  const available = useMemo(
    () =>
      CHARGES_VIEWS.filter(
        (id) => abilities[id === "margins" ? "margin" : "tax"].canRead
      ),
    [abilities]
  )
  const { view, setView } = useChargesView(available)
  const marginCount = useFetchMarginCount({ enabled: abilities.margin.canRead })
  const taxCount = useFetchTaxCount({ enabled: abilities.tax.canRead })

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
        } satisfies Partial<Record<ChargesView, number | undefined>>
      }
      onChange={setView}
    />
  )

  return view === "margins" ? (
    <MarginsSection abilities={abilities.margin} tabs={tabs} />
  ) : (
    <TaxesSection abilities={abilities.tax} tabs={tabs} />
  )
}
