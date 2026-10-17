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

// Même habillage pour `DatePickerField` : bouton comme un champ de saisie, sélecteur sombre.
export const LUX_DATE_PICKER = {
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
  triggerClassName:
    "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream hover:bg-lux-surface-3 hover:text-lux-cream aria-expanded:border-lux-gold/50 aria-expanded:bg-lux-surface-1 aria-expanded:shadow-lux-focus focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3",
  contentClassName: "theme-lux ring-lux-cream/12",
}
