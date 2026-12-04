// API publique du module games (ARCHITECTURE §4) : ({ services, onExit }).
// OU-3 : TreasureHunt (#/hunt). OU-4 : FamilyChallenge (#/quiz). ME-6 : FaceOffDuel (#/duel).
// ME-8 : sons générés, coupés par défaut (createSoundService + SoundToggle) ; les jeux lisent services.sound s'il existe.
// ME-11 : PartyGames (#/party, HA-17), jeux à deux : Mémoire du musée, Course sous la Manche (RaceGame) et But dans
// le tunnel (GoalGame), tous deux internes et repris par Khadije le 04/12. Remplace la Lampe torche (ME-7, retirée).
export { TreasureHunt, type TreasureHuntProps } from "./TreasureHunt";
export { FamilyChallenge, type FamilyChallengeProps } from "./FamilyChallenge";
export { FaceOffDuel, type FaceOffDuelProps } from "./FaceOffDuel";
export { PartyGames, type PartyGamesProps } from "./PartyGames";
export { SoundToggle, type SoundToggleProps } from "./SoundToggle";
export {
  createSoundService,
  createWebAudioEngine,
  MAX_VOLUME,
  type SoundEngine,
  type SoundServiceOptions,
} from "./sound/createSoundService";
export type { GameServices, SoundName, SoundService } from "./sound/soundTypes";
