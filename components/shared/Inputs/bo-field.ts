// Habillage « back-office » des champs de formulaire de page (maquette « BO Ajouter un bien V4 ») :
// des champs de 40 px sur fond `lux-ink`, plus sombre que la carte `lux-surface-1` qui les porte,
// bordure `lux-cream/12`, rayon 10, libellé 12 px et astérisque or. Même principe que `lux-field.ts`
// (le composant reste neutre, on lui passe les classes), pour les formulaires posés dans une carte
// du back-office plutôt que dans une fenêtre.
//   <InputField control={form.control} name="name" label="Nom du bien" required {...BO_FIELD} />

// Le cadre d'un champ de saisie ou d'un sélecteur : fond `lux-ink`, halo or au focus.
const BO_FRAME =
  "rounded-[10px] border-lux-cream/12 bg-lux-ink px-3 text-[13px] font-medium text-lux-cream focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-ink"

// `InputField` : le champ de saisie, son libellé, l'astérisque, l'aide et l'erreur.
export const BO_FIELD = {
  className: `h-10 md:text-[13px] placeholder:font-normal placeholder:text-lux-text-dim ${BO_FRAME}`,
  labelClassName: "text-xs font-medium text-lux-muted",
  requiredClassName: "text-lux-gold",
  hintClassName: "text-[11px] leading-[13px] text-lux-muted",
  errorClassName: "text-lux-alert-soft",
}

// `SelectField` : le bouton du sélecteur et sa liste.
export const BO_SELECT = {
  labelClassName: BO_FIELD.labelClassName,
  requiredClassName: BO_FIELD.requiredClassName,
  errorClassName: BO_FIELD.errorClassName,
  triggerClassName: `data-[size=default]:h-10 data-placeholder:font-normal data-placeholder:text-lux-text-dim hover:bg-lux-surface-3 aria-expanded:border-lux-gold/50 dark:hover:bg-lux-surface-3 ${BO_FRAME}`,
  contentClassName: "theme-lux ring-lux-cream/12",
}

// `ComboboxField` : le champ de saisie à liste (type de propriété, catégorie). Le cadre est celui du
// `InputGroup` qui porte le champ, le chevron et la croix ; le texte saisi se règle par
// `*:data-[slot=input-group-control]:`.
export const BO_COMBOBOX = {
  labelClassName: BO_FIELD.labelClassName,
  requiredClassName: BO_FIELD.requiredClassName,
  errorClassName: BO_FIELD.errorClassName,
  inputClassName:
    "h-10 w-full rounded-[10px] border-lux-cream/12 bg-lux-ink dark:bg-lux-ink has-[[data-slot=input-group-control]:focus-visible]:border-lux-gold/50 has-[[data-slot=input-group-control]:focus-visible]:shadow-lux-focus has-[[data-slot=input-group-control]:focus-visible]:ring-0 has-[[data-slot][aria-invalid=true]]:border-lux-alert-soft has-[[data-slot][aria-invalid=true]]:ring-0 *:data-[slot=input-group-control]:text-[13px] *:data-[slot=input-group-control]:font-medium *:data-[slot=input-group-control]:text-lux-cream *:data-[slot=input-group-control]:placeholder:font-normal *:data-[slot=input-group-control]:placeholder:text-lux-text-dim",
  contentClassName: "theme-lux ring-lux-cream/12",
}

// `MultiComboboxField` : le champ à choix multiples (taxes). Le cadre est celui qui porte les jetons et le champ
// de saisie ; un jeton est une pastille or. Le texte saisi se règle par `*:data-[slot=combobox-chip-input]:`.
export const BO_MULTI_COMBOBOX = {
  labelClassName: BO_FIELD.labelClassName,
  requiredClassName: BO_FIELD.requiredClassName,
  hintClassName: BO_FIELD.hintClassName,
  errorClassName: BO_FIELD.errorClassName,
  chipsClassName:
    "min-h-10 w-full gap-1.5 rounded-[10px] border-lux-cream/12 bg-lux-ink px-2 py-1 focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0 has-aria-invalid:border-lux-alert-soft has-aria-invalid:ring-0 dark:bg-lux-ink *:data-[slot=combobox-chip-input]:text-[13px] *:data-[slot=combobox-chip-input]:font-medium *:data-[slot=combobox-chip-input]:text-lux-cream *:data-[slot=combobox-chip-input]:placeholder:font-normal *:data-[slot=combobox-chip-input]:placeholder:text-lux-text-dim",
  chipClassName:
    "h-6 rounded-md bg-lux-gold/16 px-2 text-[12px] font-semibold text-lux-gold [&_[data-slot=combobox-chip-remove]]:text-lux-gold [&_[data-slot=combobox-chip-remove]]:hover:bg-lux-gold/20",
  overflowClassName: "text-[12px] font-semibold text-lux-gold",
  contentClassName: "theme-lux ring-lux-cream/12",
}

// Le cadre d'un champ numérique, sans sa hauteur (40 px pour une coordonnée, 44 px pour un prix).
const NUMBER_FRAME =
  "gap-2.5 rounded-[10px] border-lux-cream/12 bg-lux-ink pr-1 pl-3.5 focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0 data-[invalid]:border-lux-alert-soft data-[invalid]:ring-0"

// `NumberField` : le champ numérique (coordonnées X / Y). Lettre ou symbole collé à gauche (`prefix`),
// flèches haut / bas à droite (`steppers`).
export const BO_NUMBER = {
  labelClassName: BO_FIELD.labelClassName,
  requiredClassName: BO_FIELD.requiredClassName,
  hintClassName: BO_FIELD.hintClassName,
  errorClassName: BO_FIELD.errorClassName,
  className: `h-10 ${NUMBER_FRAME}`,
  inputClassName:
    "text-[13px] font-medium text-lux-cream placeholder:font-normal placeholder:text-lux-text-dim",
  prefixClassName: "text-[13px] font-semibold text-lux-muted",
  stepperClassName: "w-[26px] text-lux-muted hover:text-lux-cream",
}

// `NumberField` pour un prix (étape 3) : un champ de 44 px, valeur 15 px en gras, `$` collé à gauche.
export const BO_PRICE = {
  ...BO_NUMBER,
  className: `h-11 ${NUMBER_FRAME} data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45`,
  inputClassName:
    "text-[15px] font-semibold text-lux-cream placeholder:font-normal placeholder:text-lux-text-dim",
  prefixClassName: "text-[15px] font-semibold text-lux-muted",
}

// `TextareaField` : la zone de texte (rédaction de la description).
export const BO_TEXTAREA = {
  className: `min-h-32 py-2.5 md:text-[13px] font-normal placeholder:text-lux-text-dim ${BO_FRAME}`,
  labelClassName: BO_FIELD.labelClassName,
  errorClassName: BO_FIELD.errorClassName,
}

// `SwitchField` : la ligne à interrupteur (« Bien meublé »), titre 13,5 px et explication 12 px.
export const BO_SWITCH = {
  size: "lg" as const,
  className:
    "items-center rounded-xl border-lux-cream/12 bg-lux-ink px-3.5 py-3",
  labelClassName: "text-[13.5px] leading-4 font-semibold text-lux-cream",
  hintClassName: "text-xs leading-[15px] text-lux-muted",
}

// `ChoiceCardsField` : les cartes-choix. Choisie : fond or discret, contour, rond et titre or.
export const BO_CHOICE = {
  labelClassName: BO_FIELD.labelClassName,
  requiredClassName: BO_FIELD.requiredClassName,
  errorClassName: BO_FIELD.errorClassName,
  cardClassName:
    "border-lux-cream/12 bg-lux-ink has-[[data-checked]]:border-lux-gold has-[[data-checked]]:bg-lux-gold/16 has-[:focus-visible]:shadow-lux-focus",
  titleClassName:
    "text-[13px] leading-4 text-lux-cream group-has-[[data-checked]]/card:text-lux-gold",
  descriptionClassName: "text-[11.5px] leading-3.5 text-lux-muted",
  indicatorClassName:
    "border-lux-cream/20 group-has-[[data-checked]]/card:border-lux-gold",
  indicatorDotClassName:
    "bg-lux-gold group-has-[[data-checked]]/card:scale-100",
}

// `ChoiceCardsField` en cartes à icône (mode de commercialisation) : l'icône et le titre passent à l'or
// une fois la carte choisie, et une coche or se pose à droite du titre au lieu du rond.
export const BO_CHOICE_MODE = {
  ...BO_CHOICE,
  indicator: "check" as const,
  iconClassName: "text-lux-muted group-has-[[data-checked]]/card:text-lux-gold",
  checkClassName: "text-lux-gold",
}

// `PhotoUploader` (étape « Photos », maquette `ldTRd`) : la zone de dépôt de 168 px au contour or sur fond
// `lux-ink`, puis la galerie en 3 colonnes de vignettes **carrées** (1:1, de 176 px au plus, demandé le 05/11/2026 :
// la maquette les avait à 124 px de haut), la première cernée d'or avec sa
// pastille « Couverture », et la croix de retrait ronde de 26 px (même habillage que les boutons de la
// carte : fond `lux-ink` 85 %, contour `lux-cream` 18 %).
export const BO_PHOTOS = {
  dropzone:
    "h-[168px] gap-[7px] rounded-[12px] border-solid border-lux-gold bg-lux-ink p-4 hover:bg-lux-gold/8 focus-visible:shadow-lux-focus focus-visible:ring-0 data-[dragging]:bg-lux-gold/16 data-[invalid]:border-lux-alert-soft",
  dropIcon: "size-7 text-lux-gold",
  dropTitle: "text-[14.5px] leading-[18px] font-semibold text-lux-cream",
  dropPaste: "text-xs leading-[15px] text-lux-muted",
  dropFormats: "text-[11px] leading-[14px] text-lux-muted",
  rejections: "text-lux-alert-soft",
  // Le message d'erreur du champ : un bloc « Empty » à contour pointillé rouge, icône dans un médaillon.
  error: "rounded-xl border-lux-alert-soft/40 bg-lux-alert-soft/8 p-4",
  errorMedia:
    "size-9 rounded-[10px] bg-lux-alert-soft/16 text-lux-alert-soft [&_svg:not([class*='size-'])]:size-[18px]",
  errorText: "text-[13px] leading-4 font-medium text-lux-alert-soft",
  meta: "leading-[14px] text-lux-muted",
  pagerButton:
    "border-lux-cream/12 bg-lux-ink text-lux-muted hover:bg-lux-surface-3 hover:text-lux-cream focus-visible:shadow-lux-focus focus-visible:ring-0 disabled:opacity-45 dark:border-lux-cream/12 dark:bg-lux-ink dark:hover:bg-lux-surface-3",
  // Des colonnes de 11 rem (176 px) à partir de `sm` : deux rangées de vignettes carrées tiennent alors dans l'écran, sous la
  // zone de dépôt (demandé le 05/11/2026). **Autant de colonnes que la largeur de la galerie en laisse passer, toujours de
  // 11 rem** (11/11/2026 : elles n'étaient que trois et laissaient un vide à droite) : la vignette ne change pas de taille, une
  // colonne s'ajoute quand elle tient. La largeur restante est répartie entre les colonnes (`justify-between` : la première
  // vignette à gauche, la dernière à droite) ; `PhotoGrid` mesure cet écart et le pose en `--photo-gap`, que les rangées
  // reprennent (`row-gap`), **plafonné à 1,5 rem** : à égale distance en largeur comme en hauteur tant que l'écart reste
  // modéré, sans éloigner les rangées quand la largeur laisse un grand vide entre trois colonnes (0,75 rem sans écart mesuré).
  // - **Dès 46,25 rem de large (quatre colonnes et leurs écarts, `@min-[46.25rem]`, requête de conteneur : la section de
  //   `PhotoGrid` est un `@container`)** : `auto-fill`, quatre colonnes, puis cinq…
  // - **En deçà** (`@max-[46.25rem]`) : trois colonnes de 11 rem au plus, comme avant, qui rétrécissent quand la galerie est
  //   plus étroite (`minmax(0, 11rem)`). Sans cela, une galerie de 526 px n'aurait que deux colonnes séparées de 174 px.
  // Les deux règles s'excluent (`@max` / `@min`) : le CSS généré range les requêtes de conteneur avant celles de la fenêtre
  // (`sm:`), qui l'emporteraient sinon. Sous `sm`, la grille garde ses deux colonnes.
  // La grille garde la hauteur de ses deux rangées, même avec une seule photo : la carte qui la contient ne rétrécit pas quand
  // on retire des photos. `content-start` : les rangées ne s'étirent pas.
  grid: "content-start sm:min-h-[calc(2*11rem+min(var(--photo-gap,0.75rem),1.5rem))] sm:grid-cols-[repeat(3,minmax(0,11rem))] sm:justify-between sm:[row-gap:min(var(--photo-gap,0.75rem),1.5rem)] @min-[46.25rem]:grid-cols-[repeat(auto-fill,minmax(0,11rem))]",
  slot: "aspect-square rounded-[10px] data-[swapy-highlighted]:ring-lux-gold/60",
  tile: "rounded-[10px] border-lux-cream/12 bg-lux-surface-2 focus-visible:shadow-lux-focus focus-visible:ring-0",
  tileCover: "border-lux-gold",
  coverPill: "bg-lux-gold text-lux-ink",
  remove:
    "border-lux-cream/18 bg-lux-ink/85 text-lux-cream hover:bg-lux-ink focus-visible:shadow-lux-focus focus-visible:ring-0",
}

// `PhotoCropperField` (une seule photo recadrée : décorateur, puis employé et profil) : la zone de dépôt de
// `BO_PHOTOS`, mêmes dimensions, mêmes textes et mêmes états, mais au contour **pointillé** (celui de l'éditeur
// de bien est plein).
export const BO_PHOTO_DROPZONE = {
  ...BO_PHOTOS,
  dropzone:
    "h-[168px] gap-[7px] rounded-[12px] border-dashed border-lux-gold bg-lux-ink p-4 hover:bg-lux-gold/8 focus-visible:shadow-lux-focus focus-visible:ring-0 data-[dragging]:bg-lux-gold/16 data-[invalid]:border-lux-alert-soft",
}
