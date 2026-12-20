import { ImagePlusIcon, ImagesIcon } from "lucide-react"
import { cn } from "cn"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

// La cellule « Réalisations » : une icône et le nombre d'images, qui ouvre la fiche du décorateur. Sans image, le
// bord est en pointillés et le nombre n'est pas écrit ; l'icône devient celle d'un ajout pour qui peut en ajouter.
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
        "inline-flex h-[34px] min-w-[62px] cursor-pointer items-center justify-center gap-[7px] rounded-[10px] border border-line px-2.5 text-gold tabular-nums transition-colors outline-none hover:bg-tint/16 focus-visible:shadow-lux-focus",
        count > 0 ? "font-bold" : "border-dashed"
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {count > 0 ? count : null}
    </button>
  )
}
