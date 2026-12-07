import { renderToString } from "react-dom/server"
import { expect, test } from "vitest"

import { HeroSection } from "../components/hero/hero-section"

// L'entrée du Hero est en CSS : un état de départ écrit en ligne (`opacity: 0`) ne serait levé qu'après le chargement du
// JavaScript, et le haut de l'accueil resterait vide pendant ce temps.
test("le HTML du serveur n'envoie aucun texte masqué en attendant le JavaScript", () => {
  const html = renderToString(<HeroSection />)

  expect(html).toContain("Bienvenue")
  expect(html).toContain("Chaque adresse devient une expérience.")
  // Les seuls styles en ligne sont les délais de l'animation CSS.
  const styles = [...html.matchAll(/style="([^"]*)"/g)].map((match) => match[1])
  expect(styles.length).toBeGreaterThan(0)
  expect(styles.filter((style) => !style.startsWith("--enter-delay:"))).toEqual(
    []
  )
})
