// Les deux petites pièces que toutes les étapes de l'éditeur partagent : le titre de section
// (« IDENTITÉ », 10,5 px, majuscules) et le trait qui sépare deux sections.

export function StepSectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[10.5px] leading-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
      {children}
    </h3>
  )
}

export function StepDivider() {
  return <hr className="border-foreground/12" />
}
