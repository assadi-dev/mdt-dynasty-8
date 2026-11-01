"use client"

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"
import { useCallback, useMemo, useState } from "react"

import {
  ALL_PERIODS_PARAM,
  resolvePeriod,
  toPeriodParams,
  type DashboardPeriod,
} from "../services/dashboard.period"

// La période vit dans l'URL, au format de l'API (`/dashboard?from=2026-11-01&to=2026-11-30`) : un lien partagé ou un
// rechargement rouvrent la page sur la même période. Sans rien, ce sont les 7 derniers jours ; « Toute la période » s'écrit
// `period=all`.
const PARSERS = {
  from: parseAsString,
  to: parseAsString,
  period: parseAsStringLiteral([ALL_PERIODS_PARAM] as const),
}

export function useDashboardPeriodState() {
  const [params, setParams] = useQueryStates(PARSERS)
  // « Aujourd'hui » à l'ouverture de la page : il date la période par défaut. Il n'est pas affiché, donc le rendu
  // serveur et celui du navigateur ne divergent pas.
  const [today] = useState(() => new Date())

  // Une URL modifiée à la main (un jour qui n'existe pas, un début après la fin) ne casse pas la page : elle retombe sur
  // la période par défaut.
  const { period, preset } = useMemo(
    () => resolvePeriod(params, today),
    [params, today]
  )

  const setPeriod = useCallback(
    (next: DashboardPeriod) => setParams(toPeriodParams(next, today)),
    [setParams, today]
  )

  return { period, preset, setPeriod }
}
