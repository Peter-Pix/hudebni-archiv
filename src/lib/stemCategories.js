// Category metadata for track stems (additional audio files attached to a track).
// Colors are literal Tailwind classes so the purge step keeps them.
export const STEM_CATEGORIES = [
  { id: "vocals", label: "Vokály", icon: "Mic", color: "bg-pink-500/15 text-pink-700 border-pink-500/30" },
  { id: "beat", label: "Beat", icon: "Drum", color: "bg-amber-500/15 text-amber-700 border-amber-500/30" },
  { id: "instrumental", label: "Instrumentál", icon: "Music", color: "bg-cyan-500/15 text-cyan-700 border-cyan-500/30" },
  { id: "master", label: "Master", icon: "Disc3", color: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" },
  { id: "mixdown", label: "Mixdown", icon: "Sliders", color: "bg-violet-500/15 text-violet-700 border-violet-500/30" },
  { id: "other", label: "Ostatní", icon: "FileAudio", color: "bg-muted/40 text-muted-foreground border-border/50" },
];

export function getStemCategory(id) {
  return STEM_CATEGORIES.find(c => c.id === id) || STEM_CATEGORIES[STEM_CATEGORIES.length - 1];
}