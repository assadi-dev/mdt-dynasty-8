import { ImagePlusIcon, ImagesIcon } from "lucide-react"
import { cn } from "cn"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

// La cellule « Réalisations » : une icône et le nombre d'images, qui ouvre la fiche du décorateur. Sans image, le
// bouton est un rond et le nombre n'est pas écrit ; l'icône devient celle d'un ajout pour qui peut en ajouter.
export function DecoratorWorksButton({
  decorator,
  canAdd,
  onOpen,
}: {
  decorator: Decorator
  canAdd: boolean
  onOpen: (decorator: Decorator) => void
}) {
  const count = decorator.worksCount
  const name = toFullName(decorator)
  const isAdd = count === 0 && canAdd
  const Icon = isAdd ? ImagePlusIcon : ImagesIcon

  return (
    <button
      type="button"
      aria-label={
        isAdd ? DECORATOR.works.add(name) : DECORATOR.works.open(count, name)
      }
      onClick={() => onOpen(decorator)}
      className={cn(
        "inline-flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line text-gold tabular-nums transition-colors outline-none hover:bg-tint/16 focus-visible:shadow-lux-focus",
        count > 0 ? "min-w-[52px] px-2.5 text-xs font-bold" : "w-7"
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {count > 0 ? count : null}
    </button>
  )
}
