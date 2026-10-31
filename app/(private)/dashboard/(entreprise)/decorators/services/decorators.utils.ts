import { DECORATOR } from "@/constants/decorator"

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 28 oct. 2026 » : les dates du tableau et du panneau.
export const formatDecoratorDate = (date: Date) => DATE_FORMAT.format(date)

// « Supprimer ce décorateur ? », « Supprimer 3 décorateurs ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${DECORATOR.dialog.deleteManyTitle} ${count} décorateurs ?`
    : DECORATOR.dialog.deleteTitle
