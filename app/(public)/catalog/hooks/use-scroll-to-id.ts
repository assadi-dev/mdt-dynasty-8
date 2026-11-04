"use client"

// Défilement fluide vers un repère de la page (CTA « Prendre rendez-vous » de la navbar →
// pied de page). Respecte `prefers-reduced-motion` : saut direct, sans animation.
export function useScrollToId() {
  return (id: string) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" })
  }
}
