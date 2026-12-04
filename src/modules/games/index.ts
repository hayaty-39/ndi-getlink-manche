// API publique du module games (ARCHITECTURE §4) : ({ services, onExit }).
// OU-3 : TreasureHunt (#/hunt). OU-4 : FamilyChallenge (#/quiz). ME-6 : FaceOffDuel (#/duel). ME-7 : TorchHunt (#/torch).
// ME-8 : sons générés, coupés par défaut (createSoundService + SoundToggle) ; les jeux lisent services.sound s'il existe.
export { TreasureHunt, type TreasureHuntProps } from "./TreasureHunt";
export { FamilyChallenge, type FamilyChallengeProps } from "./FamilyChallenge";
export { FaceOffDuel, type FaceOffDuelProps } from "./FaceOffDuel";
export { TorchHunt, type TorchHuntProps } from "./TorchHunt";
export { SoundToggle, type SoundToggleProps } from "./SoundToggle";
export {
  createSoundService,
  createWebAudioEngine,
  MAX_VOLUME,
  type SoundEngine,
  type SoundServiceOptions,
} from "./sound/createSoundService";
export type { GameServices, SoundName, SoundService } from "./sound/soundTypes";
