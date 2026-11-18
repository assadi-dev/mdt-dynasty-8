// Habillage « lux » (thème des pages d'authentification et du catalogue) pour `InputField` :
// le composant reste neutre, on lui passe les classes du thème.
//   <InputField control={form.control} name="email" label="Email" {...LUX_FIELD} />
export const LUX_FIELD = {
  // Input h-44, bordure crème discrète, halo or au focus.
  className:
    "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1",
  labelClassName: "text-lux-text-soft",
  // Corail : le rouge `destructive` du thème manque de contraste sur fond sombre.
  errorClassName: "text-lux-alert-soft",
}

// Même habillage pour `RadioGroupField` : carte sombre à bordure crème, or une fois cochée.
export const LUX_RADIO = {
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
  optionClassName:
    "border-lux-cream/12 bg-lux-surface-1 text-lux-cream hover:bg-lux-surface-3 has-[[data-checked]]:border-lux-gold/50 has-[[data-checked]]:bg-lux-gold/12 has-[:focus-visible]:shadow-lux-focus",
}

// Même habillage pour `SelectField` : bouton comme un champ de saisie, liste sombre.
export const LUX_SELECT = {
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
  triggerClassName:
    "rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream data-[size=default]:h-11 data-placeholder:text-lux-text-dim hover:bg-lux-surface-3 focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 aria-expanded:border-lux-gold/50 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3",
  contentClassName: "theme-lux ring-lux-cream/12",
}

// Même habillage pour `MultiComboboxField` : le cadre des jetons comme un champ de saisie, un jeton est une pastille or,
// liste sombre.
export const LUX_MULTI_COMBOBOX = {
  labelClassName: "text-lux-text-soft",
  hintClassName: "text-lux-text-dim",
  errorClassName: "text-lux-alert-soft",
  chipsClassName:
    "min-h-11 w-full gap-1.5 rounded-md border-lux-cream/12 bg-lux-surface-1 px-2 py-1 focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0 has-aria-invalid:border-lux-alert-soft has-aria-invalid:ring-0 dark:bg-lux-surface-1 *:data-[slot=combobox-chip-input]:text-lux-cream *:data-[slot=combobox-chip-input]:placeholder:text-lux-text-dim",
  chipClassName:
    "h-6 rounded-md bg-lux-gold/16 px-2 text-[12px] font-semibold text-lux-gold [&_[data-slot=combobox-chip-remove]]:text-lux-gold [&_[data-slot=combobox-chip-remove]]:hover:bg-lux-gold/20",
  overflowClassName: "text-[12px] font-semibold text-lux-gold",
  contentClassName: "theme-lux ring-lux-cream/12",
}

// Même habillage pour `TextareaField` : zone de texte comme un champ de saisie.
export const LUX_TEXTAREA = {
  className:
    "min-h-28 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1",
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
}

// Même habillage pour `RichTextEditor` (`classNames`) : cadre comme un champ de saisie, bouton enfoncé en or.
export const LUX_RICH_TEXT = {
  root: "border-lux-cream/12 bg-lux-surface-1 text-lux-cream focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0 dark:bg-lux-surface-1",
  toolbar: "border-lux-cream/12",
  button:
    "text-lux-text-soft hover:bg-lux-cream/8 hover:text-lux-cream aria-pressed:bg-lux-gold/16 aria-pressed:text-lux-gold dark:hover:bg-lux-cream/8",
  // Le sélecteur de style : un bouton sans cadre comme ceux de la barre, une liste sombre (`theme-lux` : la liste est rendue
  // hors de la fenêtre, donc hors du thème).
  select:
    "border-transparent bg-transparent text-lux-text-soft hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:border-lux-gold/50 focus-visible:ring-0 aria-expanded:bg-lux-cream/8 aria-expanded:text-lux-cream dark:bg-transparent dark:hover:bg-lux-cream/8",
  selectContent: "theme-lux ring-lux-cream/12",
  footer: "border-lux-cream/12 text-lux-text-dim",
}

// Même habillage pour `SwitchField` : carte sombre à bordure crème.
export const LUX_SWITCH = {
  className: "border-lux-cream/12 bg-lux-surface-1",
  labelClassName: "text-lux-cream",
  hintClassName: "text-lux-text-dim",
}

// Même habillage pour `DatePickerField` : bouton comme un champ de saisie, sélecteur sombre.
export const LUX_DATE_PICKER = {
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
  triggerClassName:
    "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream hover:bg-lux-surface-3 hover:text-lux-cream aria-expanded:border-lux-gold/50 aria-expanded:bg-lux-surface-1 aria-expanded:shadow-lux-focus focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3",
  contentClassName: "theme-lux ring-lux-cream/12",
}
