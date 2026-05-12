import { useSyncExternalStore } from "react";
import { subscribe, getState, actions } from "./playerStore";

/**
 * Subscribe to the full player state.
 * Use selectors below for granular re-renders.
 */
export function usePlayer() {
  const state = useSyncExternalStore(subscribe, getState, getState);
  return { ...state, ...actions };
}

/**
 * Returns playback context for a specific track id:
 *   { isCurrent, isPlaying }
 * Re-renders only when those two flags flip.
 */
export function useTrackPlayback(trackId) {
  const isCurrent = useSyncExternalStore(
    subscribe,
    () => {
      const s = getState();
      return s.queue[s.index]?.id === trackId;
    },
    () => false
  );
  const isPlaying = useSyncExternalStore(
    subscribe,
    () => {
      const s = getState();
      return s.queue[s.index]?.id === trackId && s.isPlaying;
    },
    () => false
  );
  return { isCurrent, isPlaying, ...actions };
}

export { actions as playerActions };