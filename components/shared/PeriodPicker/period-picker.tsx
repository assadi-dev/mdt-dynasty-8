"use client"

import { CalendarDaysIcon, ChevronDownIcon } from "lucide-react"
import { useState } from "react"
import type { DateRange } from "react-day-picker"
import { fr } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar, CalendarDayButton } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useCurrentMinute } from "@/hooks/use-current-minute"
import { useMediaQuery } from "@/hooks/use-media-query"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import {
  formatPeriodRange,
  hasPeriod,
  matchPreset,
  NO_PERIOD,
  PERIOD_PRESETS,
  presetPeriod,
  type Period,
  type PeriodPresetId,
} from "@/lib/period"
import { cn } from "@/lib/utils"

// Les textes du sélecteur, donnés par la page (un composant partagé n'a pas de texte à lui) : `constants/dashboard.ts` et
// `constants/activity.ts` les écrivent chacun pour leur page.
export type PeriodPickerTexts = {
  label: string
  all: string
  since: string
  until: string
  presets: { label: string } & Record<PeriodPresetId, string>
  calendar: string
  // Ce que filtre la période (« Contrats commencés pendant la période »).
  hint: string
  pick: string
  apply: string
}

// Le bouton de la barre d'outils : le gabarit de « Filtres » des listes ; quand une période s'applique, fond et
// texte or (comme « Filtres » avec des filtres actifs) ; ouvert, contour et fond or.
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

// Une ligne de la colonne des périodes prédéfinies ; la période en cours est en or.
const PRESET =
  "shrink-0 rounded-lg px-3 py-2 text-left text-[13px] whitespace-nowrap text-lux-text-soft outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus aria-pressed:bg-lux-gold/16 aria-pressed:text-lux-gold"

// Sous `theme-lux`, `muted` et la fenêtre ont la même couleur : la plage du calendrier (`bg-muted` par défaut)
// y serait invisible. Elle prend l'or léger de la page ; le début et la fin gardent l'or plein (`primary`).
const RANGE_CLASS_NAMES = {
  range_start:
    "relative isolate z-0 rounded-l-(--cell-radius) bg-lux-gold/16 after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-lux-gold/16",
  range_end:
    "relative isolate z-0 rounded-r-(--cell-radius) bg-lux-gold/16 after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-lux-gold/16",
  range_middle: "rounded-none",
  today:
    "rounded-(--cell-radius) bg-lux-cream/8 text-foreground data-[selected=true]:rounded-none",
}

function RangeDayButton(props: React.ComponentProps<typeof CalendarDayButton>) {
  return (
    <CalendarDayButton
      {...props}
      locale={fr}
      className="data-[range-middle=true]:bg-lux-gold/16 data-[range-middle=true]:text-lux-cream"
    />
  )
}

// Le contenu du panneau : à gauche les périodes prédéfinies (un clic les applique), à droite le calendrier pour
// choisir deux jours, puis « Appliquer ». Il naît à l'ouverture : le brouillon repart toujours de la période de
// la page.
function PeriodPanel({
  period,
  texts: TEXTS,
  onApply,
}: {
  period: Period
  texts: PeriodPickerTexts
  onApply: (period: Period) => void
}) {
  const [today] = useState(() => new Date())
  const wide = useMediaQuery("(min-width: 48rem)")
  const initialFrom = parseIsoDate(period.from)
  const initialTo = parseIsoDate(period.to)
  const [draft, setDraft] = useState<DateRange | undefined>(
    initialFrom || initialTo
      ? { from: initialFrom ?? initialTo, to: initialTo ?? initialFrom }
      : undefined
  )
  const active = matchPreset(period, today)

  // Une seule date cliquée vaut ce jour-là.
  const draftPeriod: Period | null = draft?.from
    ? {
        from: toIsoDate(draft.from),
        to: toIsoDate(draft.to ?? draft.from),
      }
    : null

  const startMonth = new Date(today.getFullYear() - 3, 0, 1)
  // Deux mois côte à côte : le précédent puis celui d'aujourd'hui ; un seul sur petit écran.
  const defaultMonth =
    draft?.from ??
    new Date(today.getFullYear(), today.getMonth() - (wide ? 1 : 0), 1)

  return (
    <div className="flex flex-col sm:flex-row">
      <div
        role="group"
        aria-label={TEXTS.presets.label}
        className="flex gap-1 overflow-x-auto border-b border-lux-cream/12 p-2 sm:w-48 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0"
      >
        <button
          type="button"
          aria-pressed={!hasPeriod(period)}
          onClick={() => onApply(NO_PERIOD)}
          className={PRESET}
        >
          {TEXTS.all}
        </button>
        {PERIOD_PRESETS.map((id: PeriodPresetId) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            onClick={() => onApply(presetPeriod(id, today))}
            className={PRESET}
          >
            {TEXTS.presets[id]}
          </button>
        ))}
      </div>

      <div className="flex flex-col">
        <Calendar
          mode="range"
          locale={fr}
          numberOfMonths={wide ? 2 : 1}
          selected={draft}
          onSelect={setDraft}
          defaultMonth={defaultMonth}
          startMonth={startMonth}
          endMonth={today}
          disabled={{ after: today }}
          aria-label={TEXTS.calendar}
          classNames={RANGE_CLASS_NAMES}
          components={{ DayButton: RangeDayButton }}
          className="p-3"
        />
        <div className="flex items-center justify-between gap-3 border-t border-lux-cream/12 px-4 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[12.5px] font-medium text-lux-cream">
              {draftPeriod ? formatPeriodRange(draftPeriod, TEXTS) : TEXTS.pick}
            </span>
            <span className="text-[11px] text-lux-muted">{TEXTS.hint}</span>
          </div>
          <Button
            type="button"
            disabled={!draftPeriod}
            onClick={() => draftPeriod && onApply(draftPeriod)}
            className="h-auto shrink-0 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
          >
            {TEXTS.apply}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Le sélecteur de période de la page : un bouton qui dit la période (« Toute la période », « Ce mois-ci », ou les
// deux dates) et ouvre un panneau avec des périodes prédéfinies et un calendrier de plage. Choisir une période
// prédéfinie l'applique tout de suite ; un calendrier se valide par « Appliquer ». Ce que la période filtre est dit par la page
// (`texts.hint`) : les contrats par leur date de début au tableau de bord, les actions par leur date dans « Mes activités ».
export function PeriodPicker({
  period,
  preset: knownPreset,
  texts: TEXTS,
  onChange,
}: {
  period: Period
  // La période prédéfinie que la page connaît déjà (la valeur par défaut) : le bouton la nomme dès le rendu serveur.
  preset?: PeriodPresetId | null
  texts: PeriodPickerTexts
  onChange: (period: Period) => void
}) {
  const [open, setOpen] = useState(false)
  // Pas d'heure pendant le rendu serveur : une période prédéfinie se nomme dès que le navigateur la connaît.
  const now = useCurrentMinute()
  const preset = knownPreset ?? (now ? matchPreset(period, now) : null)
  const label = !hasPeriod(period)
    ? TEXTS.all
    : preset
      ? TEXTS.presets[preset]
      : formatPeriodRange(period, TEXTS)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label={`${TEXTS.label} : ${label}`}
            className={cn(TRIGGER, hasPeriod(period) && TRIGGER_ACTIVE)}
          />
        }
      >
        <CalendarDaysIcon aria-hidden="true" className="size-[15px]" />
        {label}
        <ChevronDownIcon aria-hidden="true" className="size-3.5 opacity-70" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-auto max-w-[calc(100vw-2rem)] gap-0 overflow-hidden rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <PeriodPanel
          period={period}
          texts={TEXTS}
          onApply={(next) => {
            onChange(next)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
