import { Calendar, Megaphone, Mic, Target, Disc3, Sparkles } from "lucide-react";
import { formatDateShort } from "@/lib/calendarUtils";

const CATEGORY_ICONS = {
  release: Disc3,
  pr: Megaphone,
  ads: Target,
  press: Mic,
  playlist: Sparkles,
  interview: Mic,
  production: Disc3,
  other: Calendar,
};

const PLATFORM_COLORS = {
  tiktok: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  instagram: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  facebook: "bg-blue-500/15 text-blue-300 border-blue-500/30",
};

export default function PlannerStepPreview({ plan, tracks }) {
  if (!plan) return null;

  // Group by week
  const weekGroups = {};
  const allItems = [
    ...plan.posts.map(p => ({ ...p, kind: "post" })),
    ...plan.milestones.map(m => ({ ...m, kind: "milestone" })),
  ].sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));

  allItems.forEach(item => {
    const d = new Date(item.scheduled_date + "T00:00:00");
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay() + 1);
    const key = weekStart.toISOString().split("T")[0];
    if (!weekGroups[key]) weekGroups[key] = [];
    weekGroups[key].push(item);
  });

  const sortedWeeks = Object.keys(weekGroups).sort();

  return (
    <div className="space-y-4">
      {/* Summary */}
      {plan.summary && (
        <div className="bg-primary/5 border border-primary/30 rounded-lg p-3">
          <p className="text-xs text-foreground/90">{plan.summary}</p>
        </div>
      )}

      {/* Phases */}
      {plan.phases?.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {plan.phases.map((ph, i) => (
            <div key={i} className="bg-card/40 border border-border/40 rounded-lg p-2.5">
              <p className="text-[10px] uppercase tracking-wider text-primary font-semibold">{ph.name}</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{ph.focus}</p>
            </div>
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <Stat label="Posty" value={plan.posts.length} />
        <Stat label="Milníky" value={plan.milestones.length} />
        <Stat label="Reklamy" value={plan.ad_plan?.length || 0} />
        <Stat label="Týdny" value={sortedWeeks.length} />
      </div>

      {/* Ad plan */}
      {plan.ad_plan?.length > 0 && (
        <div>
          <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Ad rozpočet</h4>
          <div className="space-y-1.5">
            {plan.ad_plan.map((ad, i) => (
              <div key={i} className="flex items-center gap-2 text-xs bg-card/30 border border-border/30 rounded-md px-2.5 py-1.5">
                <Target className="w-3 h-3 text-primary shrink-0" />
                <span className="font-medium">{ad.phase}</span>
                <span className="text-muted-foreground">· {ad.platform}</span>
                <span className="text-muted-foreground">· {ad.objective}</span>
                <span className="ml-auto tabular-nums text-foreground/80">{ad.budget} Kč</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline by week */}
      <div>
        <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Timeline</h4>
        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          {sortedWeeks.map(wk => (
            <div key={wk}>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 sticky top-0 bg-background py-0.5">
                Týden od {formatDateShort(wk)}
              </div>
              <div className="space-y-1">
                {weekGroups[wk].map((item, i) => (
                  <TimelineItem key={i} item={item} tracks={tracks} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TimelineItem({ item, tracks }) {
  if (item.kind === "post") {
    const trackTitle = item.track_index != null ? tracks[item.track_index]?.title : "";
    return (
      <div className="flex items-start gap-2 p-2 bg-card/30 border border-border/30 rounded-md text-xs">
        <span className="text-[10px] text-muted-foreground tabular-nums w-12 mt-0.5">{formatDateShort(item.scheduled_date)}</span>
        <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${PLATFORM_COLORS[item.platform] || ""}`}>
          {item.platform}
        </span>
        <span className="text-[10px] text-muted-foreground uppercase">{item.post_type}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{item.hook}</p>
          {trackTitle && <p className="text-[10px] text-muted-foreground truncate">{trackTitle}</p>}
        </div>
      </div>
    );
  }

  const Icon = CATEGORY_ICONS[item.category] || Calendar;
  return (
    <div className="flex items-start gap-2 p-2 bg-amber-500/5 border border-amber-500/30 rounded-md text-xs">
      <span className="text-[10px] text-muted-foreground tabular-nums w-12 mt-0.5">{formatDateShort(item.scheduled_date)}</span>
      <Icon className="w-3 h-3 text-amber-400 mt-0.5 shrink-0" />
      <span className="text-[9px] uppercase font-bold text-amber-400">{item.category}</span>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{item.title}</p>
        {item.description && <p className="text-[10px] text-muted-foreground truncate">{item.description}</p>}
      </div>
      {item.budget > 0 && <span className="text-[10px] text-muted-foreground tabular-nums">{item.budget} Kč</span>}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-card/40 border border-border/40 rounded-lg p-2">
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}