import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { FamilyChallenge } from "../modules/games";

/** Route #/quiz (HA-7) : quiz famille à deux équipes (OU-4). « Quitter » ramène à l'accueil. */
export function QuizRoute({ services }: { services: AppServices }) {
  return <FamilyChallenge services={services} onExit={() => navigate({ name: "home" })} />;
}
