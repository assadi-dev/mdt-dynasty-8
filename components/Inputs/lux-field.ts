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
