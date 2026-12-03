import type { AppServices, Category } from "../shared/contracts";
import { navigate } from "../app/router";
import { Timeline } from "../modules/museum";

/** Route #/timeline?year=…&cat=… (HA-4) : l'année et le filtre vivent dans l'adresse. */
export function TimelineRoute({
  services,
  year,
  cat,
}: {
  services: AppServices;
  year?: number;
  cat?: Category;
}) {
  return (
    <Timeline
      services={services}
      year={year}
      cat={cat}
      onChange={(next) => navigate({ name: "timeline", ...next })}
    />
  );
}
