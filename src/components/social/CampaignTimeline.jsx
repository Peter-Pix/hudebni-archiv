const PHASE_COLORS = {
  teaser: "bg-amber-500/15 border-amber-500/30 text-amber-300",
  drop: "bg-red-500/15 border-red-500/30 text-red-300",
  sustain: "bg-teal-500/15 border-teal-500/30 text-teal-300",
  default: "bg-card/40 border-border/50 text-foreground"
};

function getPhaseColor(name) {
  const key = (name || "").toLowerCase();
  if (key.includes("teaser")) return PHASE_COLORS.teaser;
  if (key.includes("drop") || key.includes("vyd")) return PHASE_COLORS.drop;
  if (key.includes("sustain") || key.includes("udrž")) return PHASE_COLORS.sustain;
  return PHASE_COLORS.default;
}

export default function CampaignTimeline({ plan }) {
  if (!plan) return null;
  return (
    <div className="space-y-4">
      {plan.campaign_name && (
        <h4 className="text-base font-semibold">{plan.campaign_name}</h4>
      )}

      {/* Phases */}
      {(plan.phases || []).length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Fáze</p>
          <div className="space-y-2">
            {plan.phases.map((p, i) => (
              <div key={i} className={`p-3 rounded-lg border ${getPhaseColor(p.name)}`}>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <span className="text-[10px] font-mono opacity-70">týdny {p.weeks}</span>
                </div>
                {p.goal && <p className="text-xs opacity-80 mb-2">{p.goal}</p>}
                <div className="flex items-center gap-2 flex-wrap text-[10px] opacity-70">
                  {(p.post_types || []).map((t, j) => (
                    <span key={j} className="px-1.5 py-0.5 rounded bg-foreground/10">{t}</span>
                  ))}
                  {p.frequency && <span>· {p.frequency}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content pillars */}
      {(plan.content_pillars || []).length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Pilíře obsahu</p>
          <div className="flex flex-wrap gap-1.5">
            {plan.content_pillars.map((p, i) => (
              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">{p}</span>
            ))}
          </div>
        </div>
      )}

      {/* Key dates */}
      {(plan.key_dates || []).length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Klíčové momenty</p>
          <div className="space-y-1">
            {plan.key_dates.map((d, i) => (
              <div key={i} className="flex items-start gap-3 text-xs py-1.5 border-l-2 border-primary/40 pl-3">
                <span className="font-mono font-semibold text-primary shrink-0">T{d.week}</span>
                <div className="flex-1">
                  <p>{d.action}</p>
                  {d.platform && <p className="text-muted-foreground text-[10px]">{d.platform}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}