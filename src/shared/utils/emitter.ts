import type { Listener, Unsubscribe } from "../contracts";

/** Petit émetteur partagé par les mocks. */
export function createEmitter<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    emit(value: T): void {
      listeners.forEach((l) => l(value));
    },
    subscribe(l: Listener<T>): Unsubscribe {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}
