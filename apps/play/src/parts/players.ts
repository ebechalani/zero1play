import { useEffect } from 'react';
import { AVATAR_COLORS, AVATAR_IDS } from '@zero1/art';
import type { Profile } from '@zero1/core';
import type { PlayerSettings } from '@zero1/player';
import { prefersReducedMotion, useActiveProfile, useApp, useSettings } from '@zero1/runtime';
import { useShallow } from 'zustand/shallow';

const oneOf = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** A face for somebody who has not chosen one yet. */
export const randomAvatar = (): Profile['avatar'] => ({ id: oneOf(AVATAR_IDS), color: oneOf(AVATAR_COLORS), accessory: null });

let guest: Promise<Profile> | null = null;
/** The active child. Somebody can always play at once: without a chosen player, a guest does. */
export function usePlayer(): Profile | null {
  const app = useApp();
  const profile = useActiveProfile();
  useEffect(() => {
    if (profile || guest) return;
    guest = app.profiles.playAsGuest(randomAvatar()).finally(() => (guest = null));
    guest.catch((error: unknown) => console.error('No guest could be created.', error));
  }, [app, profile]);
  return profile;
}

/** How somebody prefers to play, from the settings of this device. */
export function usePlayerSettings(): PlayerSettings {
  return useSettings(
    useShallow((settings) => ({
      tapMode: settings.tapMode,
      showWords: settings.showWords,
      speed: settings.speed,
      reducedMotion: prefersReducedMotion(settings),
    })),
  );
}

export function useMuted(): [boolean, (muted: boolean) => void] {
  const app = useApp();
  const muted = useSettings((settings) => settings.muted);
  return [muted, (value) => app.settings.update({ muted: value })];
}
