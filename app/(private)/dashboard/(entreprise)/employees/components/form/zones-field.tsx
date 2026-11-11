"use client"

import type { Control } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { LUX_MULTI_COMBOBOX } from "@/components/shared/Inputs/lux-field"
import {
  MultiComboboxField,
  type MultiComboboxFieldOption,
} from "@/components/shared/Inputs/multi-combobox-field"
import { EMPLOYEE } from "@/constants/employee"
import type { CreateEmployeeFormDto } from "@/features/employees/dto/schema"

const FRAME =
  "rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm"

// « Affectation » : les zones où l'employé travaille. Un champ à choix multiples avec recherche ; les zones
// choisies sont des jetons, dans l'ordre où on les a choisies, **aucune à l'ouverture**. Facultatif. Sans le
// droit `zone:read`, le formulaire ne propose pas le champ (`useEmployeeZoneOptions().isForbidden`).
//  - `isPending` : les zones se chargent (un spinner tient la place du champ) ;
//  - `isError` : le chargement a échoué, un message remplace le champ ;
//  - sans zone définie, un message le dit.
export function ZonesField({
  control,
  options,
  isPending,
  isError,
}: {
  control: Control<CreateEmployeeFormDto>
  options: readonly MultiComboboxFieldOption[]
  isPending: boolean
  isError: boolean
}) {
  const T = EMPLOYEE.form.zones

  if (isPending) {
    return (
      <div className={`${FRAME} flex justify-center`}>
        <LoaderSpinner />
      </div>
    )
  }
  if (isError) {
    return (
      <p role="alert" className={`${FRAME} text-lux-alert-soft`}>
        {T.loadError}
      </p>
    )
  }
  if (options.length === 0) {
    return <p className={`${FRAME} text-lux-muted`}>{T.empty}</p>
  }

  return (
    <MultiComboboxField
      control={control}
      name="zoneIds"
      label={T.label}
      labelAddon={
        <span className="text-[11px] font-normal text-lux-text-dim">
          {T.optional}
        </span>
      }
      placeholder={T.placeholder}
      emptyText={T.noResult}
      removeLabel={(option) => T.remove(option.label)}
      // Trois jetons au plus : au-delà, « +2 autres » (la fenêtre garde sa hauteur).
      maxVisibleChips={3}
      overflowLabel={T.more}
      hint={T.hint}
      options={[...options]}
      {...LUX_MULTI_COMBOBOX}
    />
  )
}
