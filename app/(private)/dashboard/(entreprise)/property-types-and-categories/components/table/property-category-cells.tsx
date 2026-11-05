import { TagsIcon } from "lucide-react"

import type { PropertyCategory } from "@/features/property-categories/dto/schema"

// Le médaillon de la catégorie (icône or) et son nom.
export function PropertyCategoryIdentityCell({
  category,
}: {
  category: PropertyCategory
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-lux-gold/16"
      >
        <TagsIcon className="size-4 text-lux-gold" />
      </span>
      <span className="truncate text-[13px] font-semibold text-lux-cream">
        {category.name}
      </span>
    </div>
  )
}
