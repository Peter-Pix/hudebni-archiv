import { Music, Clock, Activity } from "lucide-react";
import { formatDuration, formatTotalDuration, formatBpm } from "@/lib/formatters";

export default function StatsPanel({ tracks, showAdvanced }) {
  const totalTracks = tracks.length;
  const avgDuration = totalTracks > 0
    ? tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0) / totalTracks
    : 0;
  const avgBpm = totalTracks > 0
    ? tracks.filter(t => t.bpm).reduce((sum, t, _, arr) => sum + t.bpm / arr.length, 0)
    : 0;

  // Advanced stats
  const totalDuration = tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0);
  
  const genreMap = {};
  tracks.forEach(t => {
    (t.genre || []).forEach(g => { genreMap[g] = (genreMap[g] || 0) + 1; });
  });
  const topGenres = Object.entries(genreMap).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const keyMap = {};
  tracks.forEach(t => {
    if (t.key) keyMap[t.key] = (keyMap[t.key] || 0) + 1;
  });
  const topKey = Object.entries(keyMap).sort((a, b) => b[1] - a[1])[0];

  const basicStats = [
    { label: "Skladeb", value: totalTracks, icon: Music, color: "text-primary" },
    { label: "Ø Délka", value: formatDuration(avgDuration), icon: Clock, color: "text-blue-400" },
    { label: "Ø BPM", value: formatBpm(avgBpm), icon: Activity, color: "text-amber-400" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {basicStats.map(stat => (
          <div
            key={stat.label}
            className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-4 hover:border-border transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</span>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
          </div>
        ))}
      </div>

      {showAdvanced && totalTracks > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-card/30 border border-border/30 rounded-xl p-4">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Celková délka</span>
            <p className="text-lg font-semibold mt-1">{formatTotalDuration(totalDuration)}</p>
          </div>
          <div className="bg-card/30 border border-border/30 rounded-xl p-4">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Top žánry</span>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {topGenres.map(([genre, count]) => (
                <span key={genre} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {genre} ({count})
                </span>
              ))}
              {topGenres.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
            </div>
          </div>
          <div className="bg-card/30 border border-border/30 rounded-xl p-4">
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Nejčastější tónina</span>
            <p className="text-lg font-semibold mt-1">{topKey ? topKey[0] : '—'}</p>
          </div>
        </div>
      )}
    </div>
  );
}