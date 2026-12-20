import { ImagesIcon } from "lucide-react"
import { cn } from "cn"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

// La cellule « Réalisations » : une icône et le nombre d'images, qui ouvre la fiche du décorateur. Sans image, le
// bord est en pointillés et le nombre n'est pas écrit.
export function DecoratorWorksButton({
  decorator,
  onOpen,
}: {
  decorator: Decorator
  onOpen: (decorator: Decorator) => void
}) {
  const count = decorator.worksCount

  return (
    <button
      type="button"
      aria-label={DECORATOR.works.open(count, toFullName(decorator))}
      onClick={() => onOpen(decorator)}
      className={cn(
        "inline-flex h-[34px] min-w-[62px] cursor-pointer items-center justify-center gap-[7px] rounded-[10px] border border-line px-2.5 text-gold tabular-nums transition-colors outline-none hover:bg-tint/16 focus-visible:shadow-lux-focus",
        count > 0 ? "font-bold" : "border-dashed"
      )}
    >
      <ImagesIcon aria-hidden="true" className="size-4" />
      {count > 0 ? count : null}
    </button>
  )
}
