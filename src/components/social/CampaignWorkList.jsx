import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Flag, Share2, CalendarDays, ListChecks, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { campaignProgress, isMilestoneDone, isPostDone, CAMPAIGN_STATUS_LABELS } from "@/lib/campaignProgress";

const MILESTONE_STATUS = {
  todo: "Úkol",
  in_progress: "Probíhá",
  done: "Hotovo",
  skipped: "Přeskočeno",
};

const POST_STATUS = {
  draft: "Draft",
  approved: "Schváleno",
  scheduled: "Naplánováno",
  published: "Publikováno",
};

const CATEGORY_LABELS = {
  release: "Vydání",
  pr: "PR",
  ads: "Reklamy",
  press: "Tisk",
  playlist: "Playlisty",
  interview: "Rozhovor",
  production: "Produkce",
  other: "Jiné",
};

export default function CampaignWorkList({ campaign, posts, milestones, onChanged }) {
  const [busy, setBusy] = useState(null);
  const progress = campaignProgress({ posts, milestones });

  const rows = [
    ...milestones.map(m => ({
      kind: "milestone",
      id: m.id,
      date: m.scheduled_date,
      title: m.title,
      done: isMilestoneDone(m),
      meta: CATEGORY_LABELS[m.category] || "Jiné",
      statusLabel: MILESTONE_STATUS[m.status] || MILESTONE_STATUS.todo,
      raw: m,
    })),
    ...posts.map(p => ({
      kind: "post",
      id: p.id,
      date: p.scheduled_date,
      title: p.hook || p.caption || "Příspěvek",
      done: isPostDone(p),
      meta: p.platform || "",
      statusLabel: POST_STATUS[p.status] || POST_STATUS.draft,
      raw: p,
    })),
  ].sort((a, b) => (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99"));

  async function toggleMilestone(row) {
    if (busy) return;
    setBusy(row.id);
    await base44.entities.ReleaseMilestone.update(row.id, {
      status: row.done ? "todo" : "done",
    });
    setBusy(null);
    onChanged();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ListChecks className="w-3.5 h-3.5" />
          <span>
            {progress.done} z {progress.total} hotovo · {CAMPAIGN_STATUS_LABELS[progress.status]}
          </span>
        </div>
        <Link
          to={`/calendar?campaign=${campaign.id}`}
          className="flex items-center gap-1.5 text-xs text-primary hover:underline"
        >
          <CalendarDays className="w-3.5 h-3.5" />
          Zobrazit v kalendáři
        </Link>
      </div>

      <div className="w-full h-1.5 bg-muted/40 rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all" style={{ width: `${progress.percent}%` }} />
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground py-3">
          Kampaň zatím nemá žádné položky. Vygeneruj plán nebo sérii postů.
        </p>
      ) : (
        <div className="divide-y divide-border/30 border border-border/40 rounded-xl overflow-hidden">
          {rows.map(row => (
            <div key={`${row.kind}-${row.id}`} className="flex items-center gap-3 px-3 py-2.5 bg-card/30">
              <span className="text-[10px] font-mono text-muted-foreground w-16 shrink-0">
                {row.date ? row.date.slice(5) : "—"}
              </span>
              {row.kind === "milestone" ? (
                <Flag className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className={cn("text-xs truncate", row.done && "line-through text-muted-foreground")}>
                  {row.title}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {row.kind === "milestone" ? `Milník · ${row.meta}` : row.meta}
                </p>
              </div>
              <span
                className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded border shrink-0",
                  row.done
                    ? "bg-teal-500/10 text-teal-700 border-teal-500/30"
                    : "bg-muted/40 text-muted-foreground border-border/50"
                )}
              >
                {row.statusLabel}
              </span>
              {row.kind === "milestone" && (
                <button
                  onClick={() => toggleMilestone(row)}
                  disabled={busy === row.id}
                  title={row.done ? "Vrátit mezi úkoly" : "Označit hotovo"}
                  className={cn(
                    "w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                    row.done
                      ? "bg-primary border-primary text-primary-foreground"
                      : "border-border/60 text-muted-foreground hover:border-primary/60"
                  )}
                >
                  {busy === row.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}