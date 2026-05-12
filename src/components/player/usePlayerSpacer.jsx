import { usePlayer } from "@/lib/player/usePlayer";

/**
 * Returns Tailwind classes for bottom padding that adapts to player visibility.
 * Use on the outer main container so content never gets covered.
 */
export function usePlayerSpacer() {
  const { isOpen, isMinimized } = usePlayer();
  // The Layout already adds pb-20 on mobile (for the bottom nav) and pb-0 on desktop.
  // We add EXTRA padding on top of that for the player itself.
  if (!isOpen) return "";
  if (isMinimized) return "!pb-32 md:!pb-24"; // small bubble
  return "!pb-44 md:!pb-28"; // full bar — mobile: nav(64) + player(~110), desktop: player(~110)
}