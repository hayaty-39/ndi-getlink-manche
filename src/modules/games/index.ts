// API publique du module games (ARCHITECTURE §4) : ({ services, onExit }).
// OU-3 : TreasureHunt (#/hunt). OU-4 : FamilyChallenge (#/quiz). ME-6 : FaceOffDuel (#/duel). ME-7 : TorchHunt (#/torch).
// ME-8 : sons générés, coupés par défaut (createSoundService + SoundToggle) ; les jeux lisent services.sound s'il existe.
// Fête dans le tunnel : PartyGames (route #/party à ajouter par Hayaty), jeux à deux ; d'abord Mémoire du musée.
export { TreasureHunt, type TreasureHuntProps } from "./TreasureHunt";
export { FamilyChallenge, type FamilyChallengeProps } from "./FamilyChallenge";
export { FaceOffDuel, type FaceOffDuelProps } from "./FaceOffDuel";
export { TorchHunt, type TorchHuntProps } from "./TorchHunt";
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
