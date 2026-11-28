import { useSyncExternalStore } from "react";
import { subscribe, getState } from "@/lib/player/playerStore";

/**
 * Returns Tailwind classes for bottom padding that adapts to player visibility.
 * Use on the outer main container so content never gets covered.
 *
 * Uses a primitive selector so the page does NOT re-render on every playback
 * tick — only when the player opens/closes/minimizes.
 */
export function usePlayerSpacer() {
  const mode = useSyncExternalStore(
    subscribe,
    () => {
      const s = getState();
      if (!s.isOpen) return "none";
      return s.isMinimized ? "min" : "full";
    },
    () => "none"
  );
  if (mode === "none") return "";
  if (mode === "min") return "!pb-32 md:!pb-24"; // small bubble
  return "!pb-44 md:!pb-28"; // full bar — mobile: nav(64) + player(~110), desktop: player(~110)
}