import type { AppServices } from "../shared/contracts";
import { LivingMuseum } from "../modules/living";

/** Route #/living (HA-7) : Living Museum de Khadije (KH-4). */
export function LivingRoute({ services }: { services: AppServices }) {
  return <LivingMuseum services={services} />;
}
