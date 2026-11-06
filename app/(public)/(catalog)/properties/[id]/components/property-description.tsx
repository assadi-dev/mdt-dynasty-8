import { CATALOG } from "@/constants/catalog"

import { PropertySectionHeading } from "./property-section-heading"

const TEXTS = CATALOG.property.description
const HEADING_ID = "fiche-bien-description"

// La section Description : le texte du bien, tel que l'agent l'a saisi (ses retours à la ligne sont gardés). La page ne
// la rend que si le bien en a une (`description` à `null` sinon, décidé par la projection). Sans état ni donnée partagée
// avec les autres sections : elle se retire seule (`data-catalog-section="description"`).
export function PropertyDescription({ description }: { description: string }) {
  return (
    <section
      data-catalog-section="description"
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-8"
    >
      <PropertySectionHeading
        id={HEADING_ID}
        eyebrow={TEXTS.eyebrow}
        title={TEXTS.title}
        accent={TEXTS.accent}
      />
      <p className="max-w-[72ch] font-lux-body text-[15px] leading-[1.8] whitespace-pre-line text-lux-text-soft">
        {description}
      </p>
    </section>
  )
}
