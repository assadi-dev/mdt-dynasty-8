"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchEmployeeGradesApi } from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

// Les rôles changent rarement : cinq minutes avant de les redemander.
const GRADES_STALE_TIME_MS = 5 * 60 * 1000

// Les grades existants (rôles), du plus haut rang au plus bas.
export function useFetchEmployeeGrades() {
  return useQuery({
    queryKey: EMPLOYEES.grades,
    queryFn: ({ signal }) => fetchEmployeeGradesApi(signal),
    staleTime: GRADES_STALE_TIME_MS,
  })
}
