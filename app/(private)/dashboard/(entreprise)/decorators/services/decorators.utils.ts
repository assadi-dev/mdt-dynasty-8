const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 28 oct. 2026 » : les dates du tableau et du panneau.
export const formatDecoratorDate = (date: Date) => DATE_FORMAT.format(date)
