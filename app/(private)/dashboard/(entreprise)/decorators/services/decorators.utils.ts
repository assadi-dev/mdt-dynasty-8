import { DECORATOR } from "@/constants/decorator"
import type {
  CreateDecoratorDto,
  Decorator,
  DecoratorForm,
  DecoratorFormDto,
  UpdateDecoratorDto,
} from "@/features/decorators/dto/schema"
import { toPhone, toPhoneSuffix } from "@/lib/phone"

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 28 oct. 2026 » : les dates du tableau et du panneau.
export const formatDecoratorDate = (date: Date) => DATE_FORMAT.format(date)

// « Supprimer ce décorateur ? », « Supprimer 3 décorateurs ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${DECORATOR.dialog.deleteManyTitle} ${count} décorateurs ?`
    : DECORATOR.dialog.deleteTitle

// Le numéro entier d'un téléphone saisi sans son préfixe : « 1728 » → « 555-1728 ». Vide = pas de numéro.
const toFullPhone = (suffix: string) => (suffix ? toPhone(suffix) : "")

// Les valeurs de départ du formulaire : vides pour un ajout, la fiche du décorateur pour une modification. Le
// téléphone n'y est que ce qui suit le préfixe (affiché à part) ; un numéro qui n'est pas au format 555-XXXX
// donne un champ vide, jamais une valeur réécrite en silence.
export const toDecoratorFormDefaults = (
  decorator?: Decorator
): DecoratorFormDto => ({
  lastName: decorator?.lastName ?? "",
  firstName: decorator?.firstName ?? "",
  phone: toPhoneSuffix(decorator?.phone ?? ""),
  email: decorator?.email ?? "",
  experience: decorator?.experience ?? "",
  averageCreationTime: decorator?.averageCreationTime ?? "",
  decorationType: decorator?.decorationType ?? "",
})

// Ce que `POST /decorator` reçoit : ce que le formulaire a validé, avec le numéro de téléphone complété de son
// préfixe. La photo part à part (`create` de `useDecoratorMutation`).
export const toCreateDecoratorDto = (
  values: DecoratorForm
): Omit<CreateDecoratorDto, "photoId"> => ({
  ...values,
  phone: toFullPhone(values.phone),
})

const FIELDS = [
  "lastName",
  "firstName",
  "phone",
  "email",
  "experience",
  "averageCreationTime",
  "decorationType",
] as const

// Les champs saisis qui diffèrent de ceux de départ : ce que `PATCH /decorator/[id]` reçoit (seuls les champs
// modifiés partent). `undefined` quand rien n'a changé : le serveur refuse une modification vide. On compare le
// formulaire à son état de départ (téléphone sans préfixe des deux côtés), pas au numéro enregistré : un numéro
// ancien que le champ ne sait pas lire reste intact tant qu'on n'y touche pas.
export function toDecoratorChanges(
  values: DecoratorForm,
  initial: DecoratorFormDto
) {
  const changes: UpdateDecoratorDto = {}
  for (const field of FIELDS) {
    if (values[field] !== initial[field]) {
      const value =
        field === "phone" ? toFullPhone(values.phone) : values[field]
      Object.assign(changes, { [field]: value })
    }
  }
  return Object.keys(changes).length > 0 ? changes : undefined
}
