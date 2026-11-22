"use client"

import {
  CircleCheckIcon,
  CircleDashedIcon,
  ImageIcon,
  StarIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useWatch, type Control } from "react-hook-form"

import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import { PROPERTY } from "@/constants/property"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toSector } from "../../services/properties.utils"
import { PROPERTY_STEPS } from "../../types/property-step"

const SECTION_TITLE =
  "text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase"

// La photo de couverture de la carte (la première photo du bien), ou son emplacement vide. Une
// autre photo de tête remplace la précédente par un fondu.
function CoverSlot({ url }: { url: string | undefined }) {
  return (
    <div className="relative grid aspect-[316/178] place-items-center overflow-hidden rounded-[10px] border border-foreground/12 bg-card">
      <AnimatePresence initial={false}>
        {url ? (
          <motion.div
            key={url}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="absolute inset-0"
          >
            {/* Image du navigateur (aperçu local) : `next/image` n'a rien à optimiser ici. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="size-full object-cover" />
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-[3px] text-[10px] font-semibold text-primary-foreground">
              <StarIcon aria-hidden="true" className="size-3" />
              {PROPERTY.preview.cover}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {url ? null : (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <ImageIcon aria-hidden="true" className="size-[22px]" />
          <span className="text-[11.5px]">{PROPERTY.preview.emptyCover}</span>
        </div>
      )}
    </div>
  )
}

// Une pastille de la carte (« Meublé », « Disponible »). Elle entre et sort avec un fondu.
function Pill({
  children,
  highlighted,
}: {
  children: React.ReactNode
  highlighted?: boolean
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        highlighted
          ? "border-transparent bg-primary/16 text-gold"
          : "border-foreground/12 text-muted-foreground"
      )}
    >
      {children}
    </motion.li>
  )
}

// La liste « Avant publication » : une ligne par étape. Faite : icône or et texte clair ; à faire :
// cercle en pointillés, texte atténué et le numéro de l'étape qui la remplit.
function Checklist({ completion }: { completion: boolean[] }) {
  return (
    <section aria-labelledby="property-checklist-title">
      <h3 id="property-checklist-title" className={SECTION_TITLE}>
        {PROPERTY.preview.checklistTitle}
      </h3>
      <ul className="mt-2.5 flex flex-col gap-2.5">
        {PROPERTY_STEPS.map((step, index) => {
          const done = completion[index]
          return (
            <li
              key={step.id}
              className={cn(
                "flex items-center gap-[9px] text-[12.5px] transition-colors duration-300",
                done ? "font-medium text-foreground" : "text-muted-foreground"
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={done ? "done" : "todo"}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="flex"
                >
                  {done ? (
                    <CircleCheckIcon
                      aria-hidden="true"
                      className="size-[15px] text-gold"
                    />
                  ) : (
                    <CircleDashedIcon
                      aria-hidden="true"
                      className="size-[15px] text-muted-foreground"
                    />
                  )}
                </motion.span>
              </AnimatePresence>
              <span className="flex-1">
                {PROPERTY.steps[step.id].checklist}
                <span className="sr-only">
                  {done ? " : fait" : " : à faire"}
                </span>
              </span>
              {done ? null : (
                <span className="text-[11px] font-normal">
                  {PROPERTY.preview.stepTag} {index + 1}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// La colonne de droite, la même à chaque étape (maquette `Preview Panel`, 376 px) : l'aperçu de la
// carte telle que le catalogue la montrera (couverture, nom, « type · secteur », pastilles), puis
// la liste « Avant publication ». La carte est volontairement minimale (ni prix ni surface),
// comme celles du catalogue.
export function PropertyPreview({
  control,
  typeOptions,
  completion,
  className,
}: {
  control: Control<CreatePropertyDto>
  typeOptions: SelectFieldOption[]
  completion: boolean[]
  className?: string
}) {
  const [name, typeId, address, isFurnished, isAvailable, photos] = useWatch({
    control,
    name: ["name", "typeId", "address", "isFurnished", "isAvailable", "photos"],
  })

  const typeName = typeOptions.find((option) => option.value === typeId)?.label
  const meta = [typeName, toSector(address ?? "")].filter(Boolean).join(" · ")
  const hasName = Boolean(name?.trim())

  return (
    <aside
      aria-label={PROPERTY.preview.title}
      className={cn(
        "flex flex-col gap-3.5 rounded-[14px] border border-foreground/12 bg-card p-4.5",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <h2 className={SECTION_TITLE}>{PROPERTY.preview.title}</h2>
        <span className="text-[11px] text-muted-foreground">
          {PROPERTY.preview.context}
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-foreground/12 bg-background p-3">
        <CoverSlot url={photos?.[0]?.url} />
        <div className="flex flex-col gap-[5px]">
          <p
            className={cn(
              "truncate text-[15px] font-semibold",
              hasName ? "text-foreground" : "text-meta"
            )}
          >
            {hasName ? name : PROPERTY.preview.unnamed}
          </p>
          {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
        </div>
        <ul className="flex min-h-[21px] flex-wrap gap-2">
          <AnimatePresence initial={false}>
            {isFurnished ? (
              <Pill key="furnished" highlighted>
                {PROPERTY.preview.furnished}
              </Pill>
            ) : null}
            {isAvailable ? (
              <Pill key="available">{PROPERTY.preview.available}</Pill>
            ) : null}
          </AnimatePresence>
        </ul>
      </div>

      <hr className="border-foreground/12" />
      <Checklist completion={completion} />
    </aside>
  )
}
