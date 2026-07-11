export default function QuickStats({ tracks }) {
  const total = tracks.length;
  const done = tracks.filter(t => t.track_status === "done" || t.track_status === "released").length;
  const released = tracks.filter(t => t.track_status === "released").length;
  const scored = tracks.filter(t => typeof t.lyrics_score === "number");
  const avg = scored.length > 0
    ? Math.round(scored.reduce((s, t) => s + t.lyrics_score, 0) / scored.length)
    : 0;

  const stats = [
    { label: "Tracky", value: total },
    { label: "Hotové", value: done },
    { label: "Ø skóre", value: avg || "—" },
    { label: "Vydané", value: released }
  ];

  return (
    <div className="grid grid-cols-4 divide-x divide-border/40 rounded-2xl border border-border/40 bg-card/30">
      {stats.map(s => (
        <div key={s.label} className="px-3 py-4 text-center">
          <p className="text-xl sm:text-2xl font-semibold tabular-nums tracking-tight">{s.value}</p>
          <p className="text-[11px] text-muted-foreground/70 mt-1">{s.label}</p>
        </div>
      ))}
    </div>
  );
}