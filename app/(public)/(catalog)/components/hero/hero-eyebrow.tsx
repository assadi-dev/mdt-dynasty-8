import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { enterDelay } from "@/app/(public)/catalog/lib/catalog-entrance"

import { HERO_ENTRANCE } from "./hero-entrance"
import styles from "./hero-entrance.module.css"

// Les filets et le libellé s'ouvrent depuis le centre. `Eyebrow` sert aussi au pied de page :
// c'est son enveloppe qui s'anime, lui ne change pas.
export function HeroEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.unfold} style={enterDelay(HERO_ENTRANCE.eyebrow)}>
      <Eyebrow rule="both">{children}</Eyebrow>
    </div>
  )
}
