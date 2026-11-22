"use client"

import { LandmarkIcon, PhoneIcon } from "lucide-react"
import type { Control } from "react-hook-form"

import { InputField } from "@/components/shared/Inputs/input-field"
import {
  LUX_FIELD,
  LUX_RADIO,
  LUX_SELECT,
} from "@/components/shared/Inputs/lux-field"
import { PhoneField } from "@/components/shared/Inputs/phone-field"
import { RadioGroupField } from "@/components/shared/Inputs/radio-group-field"
import {
  SelectField,
  type SelectFieldOption,
} from "@/components/shared/Inputs/select-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { EMPLOYEE } from "@/constants/employee"
import type { CreateEmployeeDto } from "@/features/employees/dto/schema"

import { GENDER_OPTIONS } from "../../services/employees.utils"

const FIELD_ICON = "size-[15px] text-muted-foreground"

const toUpperCase = (value: string) => value.toUpperCase()

// Les champs de la fiche que les formulaires d'ajout et de modification ont en commun.
export type EmployeeProfileValues = Pick<
  CreateEmployeeDto,
  "lastName" | "firstName" | "roleId" | "gender" | "phone" | "iban"
>

// La fiche de l'employé, telle que l'affichent « Ajouter un employé » (étape 1) et « Modifier la
// fiche » (maquettes `s518m2` et `tZBT8`) : Nom / Prénom, Grade seul, Genre seul sur sa rangée
// (Homme ou Femme), N° Téléphone (préfixe « 555- » verrouillé, chiffres seulement) / IBAN
// (majuscules). Pas de secteurs. Le formulaire garde son
// schéma, son hook et ses boutons ; ce bloc ne porte que la mise en forme des champs.
//  - `gradeOptions` : les grades proposés (`useEmployeeGradeOptions`) ;
//  - `gradeDisabled` : grades pas chargés, ou grade que l'utilisateur ne peut pas changer ;
//  - `gradeRequired` : faux pour une fiche sans compte, qui n'a pas de grade ;
//  - `children` : une dernière rangée facultative (le rappel sur le grade de la modification).
// Le bloc sert des formulaires aux valeurs différentes (`CreateEmployeeDto`, `EditEmployeeDto`) :
// il lit leur `control` comme celui des champs communs, d'où le typage générique.
export function EmployeeProfileFields<TValues extends EmployeeProfileValues>({
  control,
  gradeOptions,
  gradeDisabled = false,
  gradeRequired = true,
  gradePlaceholder = EMPLOYEE.form.gradePlaceholder,
  children,
}: {
  control: Control<TValues>
  gradeOptions: SelectFieldOption[]
  gradeDisabled?: boolean
  gradeRequired?: boolean
  gradePlaceholder?: string
  children?: React.ReactNode
}) {
  // Un `Control<TValues>` n'est pas assignable à `Control<EmployeeProfileValues>` (RHF est
  // invariant sur ses valeurs) alors que `TValues` en est un sur-ensemble : on le lit comme tel,
  // ici seulement, pour que les noms des champs restent vérifiés.
  const profile = control as unknown as Control<EmployeeProfileValues>

  return (
    <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <InputField
          control={profile}
          name="lastName"
          label={EMPLOYEE.form.lastName}
          required
          autoComplete="off"
          {...LUX_FIELD}
        />
        <InputField
          control={profile}
          name="firstName"
          label={EMPLOYEE.form.firstName}
          required
          autoComplete="off"
          {...LUX_FIELD}
        />
      </RevealItem>

      <RevealItem>
        <SelectField
          control={profile}
          name="roleId"
          label={EMPLOYEE.form.grade}
          placeholder={gradePlaceholder}
          options={gradeOptions}
          disabled={gradeDisabled}
          required={gradeRequired}
          {...LUX_SELECT}
        />
      </RevealItem>

      <RevealItem>
        <RadioGroupField
          control={profile}
          name="gender"
          label={EMPLOYEE.form.gender}
          options={GENDER_OPTIONS}
          {...LUX_RADIO}
        />
      </RevealItem>

      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <PhoneField
          control={profile}
          name="phone"
          label={EMPLOYEE.form.phone}
          required
          placeholder={EMPLOYEE.form.phonePlaceholder}
          icon={<PhoneIcon className={FIELD_ICON} />}
          prefixClassName="text-muted-foreground"
          {...LUX_FIELD}
        />
        <InputField
          control={profile}
          name="iban"
          label={EMPLOYEE.form.iban}
          autoComplete="off"
          placeholder={EMPLOYEE.form.ibanPlaceholder}
          icon={<LandmarkIcon className={FIELD_ICON} />}
          transform={toUpperCase}
          {...LUX_FIELD}
          className={`${LUX_FIELD.className} font-mono tracking-wide`}
        />
      </RevealItem>

      {children ? <RevealItem>{children}</RevealItem> : null}
    </Reveal>
  )
}
