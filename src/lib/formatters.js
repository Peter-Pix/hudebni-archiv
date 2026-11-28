export function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(seconds) {
  if (!seconds || seconds <= 0) return '0 min';
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}min`;
  return `${mins} min`;
}

export function formatBpm(bpm) {
  if (!bpm) return '—';
  return Number.isInteger(bpm) ? bpm.toString() : bpm.toFixed(1);
}

const GENRE_COLORS = {
  'Hip-Hop': 'bg-purple-500/20 text-purple-700',
  'Pop': 'bg-pink-500/20 text-pink-700',
  'Rock': 'bg-red-500/20 text-red-700',
  'Electronic': 'bg-cyan-500/20 text-cyan-700',
  'R&B': 'bg-amber-500/20 text-amber-700',
  'Jazz': 'bg-yellow-500/20 text-yellow-700',
  'Classical': 'bg-indigo-500/20 text-indigo-700',
  'Country': 'bg-orange-500/20 text-orange-700',
  'Metal': 'bg-zinc-500/20 text-zinc-700',
  'Reggae': 'bg-green-500/20 text-green-700',
  'Blues': 'bg-blue-500/20 text-blue-700',
  'Folk': 'bg-emerald-500/20 text-emerald-700',
  'Punk': 'bg-rose-500/20 text-rose-700',
  'Soul': 'bg-violet-500/20 text-violet-700',
  'Trap': 'bg-fuchsia-500/20 text-fuchsia-700',
  'Drill': 'bg-slate-500/20 text-slate-700',
  'House': 'bg-teal-500/20 text-teal-700',
  'Techno': 'bg-sky-500/20 text-sky-700',
  'Lo-Fi': 'bg-lime-500/20 text-lime-700',
};

export function getGenreColor(genre) {
  return GENRE_COLORS[genre] || 'bg-muted text-muted-foreground';
}

export const GENRE_OPTIONS = [
  'Hip-Hop', 'Pop', 'Rock', 'Electronic', 'R&B', 'Jazz', 'Classical',
  'Country', 'Metal', 'Reggae', 'Blues', 'Folk', 'Punk', 'Soul',
  'Trap', 'Drill', 'House', 'Techno', 'Lo-Fi'
];

export const KEY_OPTIONS = [
  'C Major', 'C Minor', 'C# Major', 'C# Minor',
  'D Major', 'D Minor', 'D# Major', 'D# Minor',
  'E Major', 'E Minor',
  'F Major', 'F Minor', 'F# Major', 'F# Minor',
  'G Major', 'G Minor', 'G# Major', 'G# Minor',
  'A Major', 'A Minor', 'A# Major', 'A# Minor',
  'B Major', 'B Minor'
];