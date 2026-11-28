// Centralized status config for lyrics and track production stages

export const LYRICS_STATUS = {
  draft:        { label: "Draft",            color: "bg-muted/40 text-muted-foreground border-border/50" },
  in_progress:  { label: "Rozpracováno",     color: "bg-amber-500/15 text-amber-700 border-amber-500/30" },
  needs_work:   { label: "Potřebuje práci",  color: "bg-red-500/15 text-red-700 border-red-500/30" },
  good:         { label: "Dobré",            color: "bg-teal-500/15 text-teal-700 border-teal-500/30" },
  done:         { label: "Hotovo",           color: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" },
};

export const TRACK_STATUS = {
  idea:         { label: "Nápad",       color: "bg-muted/40 text-muted-foreground border-border/50" },
  in_progress:  { label: "Ve výrobě",   color: "bg-amber-500/15 text-amber-700 border-amber-500/30" },
  recording:    { label: "Nahrávání",   color: "bg-purple-500/15 text-purple-700 border-purple-500/30" },
  mixing:       { label: "Mixing",      color: "bg-blue-500/15 text-blue-700 border-blue-500/30" },
  done:         { label: "Hotovo",      color: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" },
  released:     { label: "Vydáno",      color: "bg-red-500/15 text-red-700 border-red-500/30" },
};

// Solid accent color (hsl/tailwind bg-*) for subtle left-edge indicators — no badge chrome.
export const TRACK_STATUS_DOT = {
  idea:         "bg-muted-foreground/40",
  in_progress:  "bg-amber-400",
  recording:    "bg-purple-400",
  mixing:       "bg-blue-400",
  done:         "bg-emerald-400",
  released:     "bg-primary",
};

export function getScoreColor(score) {
  if (score == null) return "text-muted-foreground border-border/50";
  if (score < 40) return "text-red-700 border-red-500/40";
  if (score < 60) return "text-amber-700 border-amber-500/40";
  if (score < 80) return "text-teal-700 border-teal-500/40";
  return "text-emerald-700 border-emerald-500/40";
}