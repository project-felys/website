const listeners = new Set<() => void>();

let isVoiceActive = false;

export const setVoiceActive = (active: boolean): void => {
  if (active === isVoiceActive) return;
  isVoiceActive = active;
  for (const listener of listeners) listener();
};

export const getIsVoiceActive = (): boolean => isVoiceActive;

export const subscribeMusicDucking = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
