import type { Listener, Services, Unsubscribe } from "../../../shared/contracts";

/**
 * Sons générés (ME-8). Types LOCAUX en attendant le contrat de Hayaty (src/shared/contracts/sound.ts) :
 * même forme que celle proposée, donc rien ne changera ici quand AppServices.sound existera.
 */
export type SoundName = "portal" | "correct" | "wrong" | "tunnel";

export interface SoundService {
  isEnabled(): boolean;
  /** Appelé depuis un clic : c'est ce geste qui débloque l'audio du navigateur. */
  setEnabled(on: boolean): void;
  /** Ne fait rien tant que le son est coupé (coupé par défaut). */
  play(name: SoundName): void;
  subscribe(l: Listener<boolean>): Unsubscribe;
}

/** Services reçus par les jeux : le son est facultatif (absent = jeux silencieux). */
export type GameServices = Services & { sound?: SoundService };
