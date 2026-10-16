// Calendrier d'entrée de la page, en secondes. Deux bibliothèques se relaient :
//   - GSAP (`IntroStage`) : lueur, médaillon, panneau, note, puis halo qui pulse ;
//   - Motion (`LoginForm`) : champs en cascade, erreurs, secousse, micro-interactions.
// Le formulaire démarre quand le panneau a presque fini d'apparaître : si l'un de ces
// temps change, vérifier l'enchaînement à l'écran.
export const INTRO_CARD_AT = 0.55
export const INTRO_CARD_DURATION = 0.9
export const FORM_REVEAL_DELAY = INTRO_CARD_AT + INTRO_CARD_DURATION - 0.35
export const FORM_STAGGER = 0.08
