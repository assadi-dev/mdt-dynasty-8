"use client"

import { CalendarIcon } from "lucide-react"
import { useId, useState } from "react"
import { fr } from "react-day-picker/locale"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatIsoDateLong, parseIsoDate, toIsoDate } from "@/lib/iso-date"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"

export type DatePickerFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  placeholder?: string
  // Bornes sélectionnables (incluses). Le sélecteur propose alors les années entre les deux.
  minDate: Date
  maxDate: Date
  // Mois affiché à l'ouverture quand aucune date n'est choisie (sinon : celui de la date).
  defaultMonth?: Date
  // Champ facultatif : ajoute « Effacer la date » dans le sélecteur.
  clearable?: boolean
  // Le bouton ne s'ouvre plus (le champ ne s'applique pas, p. ex. une durée indéterminée) ; sa
  // valeur reste affichée, ou l'invite.
  disabled?: boolean
  labelClassName?: string
  errorClassName?: string
  triggerClassName?: string
  // Le sélecteur est rendu dans un portail, hors du thème de la page : y poser la classe de
  // thème (ex. `theme-lux`).
  contentClassName?: string
}

// Champ date branché sur React Hook Form, avec le sélecteur de date de shadcn (Popover +
// Calendar, en français). La valeur du champ est une date calendaire `AAAA-MM-JJ`, ou `""`
// quand elle n'est pas renseignée : celle de la colonne `date` et des DTO.
//
//   <DatePickerField control={form.control} name="birthDate" label="Date de naissance"
//     minDate={new Date(1900, 0, 1)} maxDate={new Date()} clearable />
//
// Le libellé est lié au bouton (`htmlFor`) : cliquer dessus ouvre le sélecteur.
export function DatePickerField<TValues extends FieldValues>({
  control,
  name,
  label,
  id,
  placeholder = "Choisir une date",
  minDate,
  maxDate,
  defaultMonth,
  clearable = false,
  disabled = false,
  labelClassName,
  errorClassName,
  triggerClassName,
  contentClassName,
}: DatePickerFieldProps<TValues>) {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const errorId = `${triggerId}-error`
  const [open, setOpen] = useState(false)

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const date = parseIsoDate(field.value)

        return (
          <div className="flex flex-col gap-2">
            <Label htmlFor={triggerId} className={labelClassName}>
              {label}
            </Label>

            <Popover
              open={open}
              onOpenChange={(next) => {
                setOpen(next)
                if (!next) field.onBlur()
              }}
            >
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    id={triggerId}
                    name={field.name}
                    disabled={disabled}
                    aria-invalid={!!message}
                    aria-describedby={message ? errorId : undefined}
                    className={cn(
                      "w-full justify-between font-normal",
                      !date && "text-muted-foreground",
                      triggerClassName
                    )}
                  >
                    {date ? formatIsoDateLong(date) : placeholder}
                    <CalendarIcon aria-hidden="true" />
                  </Button>
                }
              />
              <PopoverContent
                align="start"
                className={cn("w-auto overflow-hidden p-0", contentClassName)}
              >
                <Calendar
                  mode="single"
                  locale={fr}
                  captionLayout="dropdown"
                  selected={date}
                  defaultMonth={date ?? defaultMonth}
                  startMonth={minDate}
                  endMonth={maxDate}
                  disabled={[{ before: minDate }, { after: maxDate }]}
                  onSelect={(selected) => {
                    field.onChange(selected ? toIsoDate(selected) : "")
                    setOpen(false)
                  }}
                />
                {clearable && date && (
                  <div className="border-t border-border p-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        field.onChange("")
                        setOpen(false)
                      }}
                    >
                      Effacer la date
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            <FieldError
              id={errorId}
              message={message}
              className={errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
