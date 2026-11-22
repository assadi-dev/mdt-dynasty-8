// Habillage « lux » (thème des pages d'authentification et du catalogue) pour `InputField` :
// le composant reste neutre, on lui passe les classes du thème.
//   <InputField control={form.control} name="email" label="Email" {...LUX_FIELD} />
export const LUX_FIELD = {
  // Input h-44, bordure crème discrète, halo or au focus.
  className:
    "h-11 rounded-md border-foreground/12 bg-card px-3.5 text-foreground placeholder:text-meta focus-visible:border-ring/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-card",
  labelClassName: "text-fg-2",
  // Corail : le rouge `destructive` du thème manque de contraste sur fond sombre.
  errorClassName: "text-danger-text",
}

// Même habillage pour `RadioGroupField` : carte sombre à bordure crème, or une fois cochée.
export const LUX_RADIO = {
  labelClassName: "text-fg-2",
  errorClassName: "text-danger-text",
  optionClassName:
    "border-foreground/12 bg-card text-foreground hover:bg-surface-warm has-[[data-checked]]:border-primary/50 has-[[data-checked]]:bg-primary/12 has-[:focus-visible]:shadow-lux-focus",
}

// Même habillage pour `SelectField` : bouton comme un champ de saisie, liste sombre.
export const LUX_SELECT = {
  labelClassName: "text-fg-2",
  errorClassName: "text-danger-text",
  triggerClassName:
    "rounded-md border-foreground/12 bg-card px-3.5 text-foreground data-[size=default]:h-11 data-placeholder:text-meta hover:bg-surface-warm focus-visible:border-ring/50 focus-visible:shadow-lux-focus focus-visible:ring-0 aria-expanded:border-primary/50 dark:bg-card dark:hover:bg-surface-warm",
  contentClassName: "ring-foreground/12",
}

// Même habillage pour `MultiComboboxField` : le cadre des jetons comme un champ de saisie, un jeton est une pastille or,
// liste sombre.
export const LUX_MULTI_COMBOBOX = {
  labelClassName: "text-fg-2",
  hintClassName: "text-meta",
  errorClassName: "text-danger-text",
  chipsClassName:
    "min-h-11 w-full gap-1.5 rounded-md border-foreground/12 bg-card px-2 py-1 focus-within:border-ring/50 focus-within:shadow-lux-focus focus-within:ring-0 has-aria-invalid:border-danger-text has-aria-invalid:ring-0 dark:bg-card *:data-[slot=combobox-chip-input]:text-foreground *:data-[slot=combobox-chip-input]:placeholder:text-meta",
  chipClassName:
    "h-6 rounded-md bg-primary/16 px-2 text-[12px] font-semibold text-gold [&_[data-slot=combobox-chip-remove]]:text-gold [&_[data-slot=combobox-chip-remove]]:hover:bg-primary/20",
  overflowClassName: "text-[12px] font-semibold text-gold",
  contentClassName: "ring-foreground/12",
}

// Même habillage pour `TextareaField` : zone de texte comme un champ de saisie.
export const LUX_TEXTAREA = {
  className:
    "min-h-28 rounded-md border-foreground/12 bg-card px-3.5 py-3 text-foreground placeholder:text-meta focus-visible:border-ring/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-card",
  labelClassName: "text-fg-2",
  errorClassName: "text-danger-text",
}

// Même habillage pour `RichTextEditor` (`classNames`) : cadre comme un champ de saisie, bouton enfoncé en or.
export const LUX_RICH_TEXT = {
  root: "border-foreground/12 bg-card text-foreground focus-within:border-ring/50 focus-within:shadow-lux-focus focus-within:ring-0 dark:bg-card",
  toolbar: "border-foreground/12",
  button:
    "text-fg-2 hover:bg-foreground/8 hover:text-foreground aria-pressed:bg-primary/16 aria-pressed:text-gold dark:hover:bg-foreground/8",
  // Le sélecteur de style : un bouton sans cadre comme ceux de la barre, une liste sombre (`` : la liste est rendue
  // hors de la fenêtre, donc hors du thème).
  select:
    "border-transparent bg-transparent text-fg-2 hover:bg-foreground/8 hover:text-foreground focus-visible:border-ring/50 focus-visible:ring-0 aria-expanded:bg-foreground/8 aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-foreground/8",
  selectContent: "ring-foreground/12",
  footer: "border-foreground/12 text-meta",
}

// Même habillage pour `SwitchField` : carte sombre à bordure crème.
export const LUX_SWITCH = {
  className: "border-foreground/12 bg-card",
  labelClassName: "text-foreground",
  hintClassName: "text-meta",
}

// Même habillage pour `DatePickerField` : bouton comme un champ de saisie, sélecteur sombre.
export const LUX_DATE_PICKER = {
  labelClassName: "text-fg-2",
  errorClassName: "text-danger-text",
  triggerClassName:
    "h-11 rounded-md border-foreground/12 bg-card px-3.5 text-foreground hover:bg-surface-warm hover:text-foreground aria-expanded:border-primary/50 aria-expanded:bg-card aria-expanded:shadow-lux-focus focus-visible:border-ring/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:border-foreground/12 dark:bg-card dark:hover:bg-surface-warm",
  contentClassName: "ring-foreground/12",
}
