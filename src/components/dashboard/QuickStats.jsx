import { Music, CheckCircle2, Star, Radio } from "lucide-react";

export default function QuickStats({ tracks }) {
  const total = tracks.length;
  const done = tracks.filter(t => t.track_status === "done" || t.track_status === "released").length;
  const released = tracks.filter(t => t.track_status === "released").length;
  const scored = tracks.filter(t => typeof t.lyrics_score === "number");
  const avg = scored.length > 0
    ? Math.round(scored.reduce((s, t) => s + t.lyrics_score, 0) / scored.length)
    : 0;

  const stats = [
    { icon: Music, label: "Tracky celkem", value: total },
    { icon: CheckCircle2, label: "Hotové", value: done },
    { icon: Star, label: "Ø skóre", value: avg || "—" },
    { icon: Radio, label: "Vydané", value: released }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map(s => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="bg-card/40 border border-border/50 rounded-xl p-4">
            <Icon className="w-4 h-4 text-muted-foreground mb-2" />
            <p className="text-2xl font-medium tabular-nums">{s.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        );
      })}
    </div>
  );
}