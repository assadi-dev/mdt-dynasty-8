import type {
  ActivityPage,
  ActivitySummary,
  ActivitySummaryDto,
  ListMyActivitiesDto,
} from "../dto/schema"

export type AuditServices = {
  // Activités de l'utilisateur connecté, de la plus récente à la plus ancienne, par page.
  // Chacun voit les siennes : pas de permission. Lève ValidationError, UnauthenticatedError.
  listMyActivities(dto?: ListMyActivitiesDto): Promise<ActivityPage>
  // Indicateurs de l'utilisateur connecté sur une période.
  getMyActivitySummary(dto?: ActivitySummaryDto): Promise<ActivitySummary>
}
