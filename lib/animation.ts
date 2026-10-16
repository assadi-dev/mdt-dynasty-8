// Courbe « expo out » partagée : départ vif, arrivée douce, cohérent avec le ton sobre du
// thème lux. Motion la prend telle quelle ; côté GSAP, l'équivalent est `expo.out`.
export const EASE_OUT = [0.22, 1, 0.36, 1] as const

// Calendrier d'entrée des pages d'authentification, en secondes. Deux bibliothèques se
// relaient :
//   - GSAP (`IntroStage`) : lueur, médaillon, panneau, note, puis halo qui pulse ;
//   - Motion (`AnimatedForm`) : champs en cascade, erreurs, secousse, micro-interactions.
// Le formulaire démarre quand le panneau a presque fini d'apparaître : si l'un de ces
// temps change, vérifier l'enchaînement à l'écran.
export const INTRO_CARD_AT = 0.55
export const INTRO_CARD_DURATION = 0.9
export const FORM_REVEAL_DELAY = INTRO_CARD_AT + INTRO_CARD_DURATION - 0.35
export const FORM_STAGGER = 0.08
