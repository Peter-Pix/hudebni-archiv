import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Megaphone, ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import SurfaceCard from "@/components/ui/surface-card";
import CampaignCreator from "./CampaignCreator";
import CampaignTimeline from "./CampaignTimeline";
import CampaignSeriesGenerator from "./CampaignSeriesGenerator";
import CampaignWorkList from "./CampaignWorkList";
import SaveAsTemplate from "./SaveAsTemplate";
import { campaignItems, campaignProgress, CAMPAIGN_STATUS_LABELS } from "@/lib/campaignProgress";

const STATUS_COLORS = {
  planning: "bg-muted/40 text-muted-foreground border-border/50",
  active: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  completed: "bg-primary/10 text-primary border-primary/20"
};

export default function CampaignsTab() {
  const [campaigns, setCampaigns] = useState([]);
  const [posts, setPosts] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  async function load() {
    const [ca, po, mi] = await Promise.all([
      base44.entities.ContentCampaign.list("-created_date"),
      base44.entities.ContentPost.list("-created_date"),
      base44.entities.ReleaseMilestone.list("-created_date"),
    ]);
    setCampaigns(ca);
    setPosts(po);
    setMilestones(mi);
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(id) {
    if (!confirm("Smazat kampaň?")) return;
    await base44.entities.ContentCampaign.delete(id);
    if (selectedId === id) setSelectedId(null);
    load();
  }

  function onSaved(c) {
    setCreating(false);
    setSelectedId(c.id);
    load();
  }

  const selected = selectedId ? campaigns.find(c => c.id === selectedId) : null;

  // Detail view
  if (selected) {
    const items = campaignItems(posts, milestones, selected.id);
    const progress = campaignProgress(items);
    let plan = null;
    try { plan = JSON.parse(selected.campaign_data || "null"); } catch { plan = null; }

    return (
      <div className="space-y-5">
        <button onClick={() => setSelectedId(null)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-3.5 h-3.5" /> Zpět na seznam
        </button>

        <SurfaceCard padded className="p-5">
          <div className="flex items-start justify-between mb-4 gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold tracking-tight truncate">{selected.name}</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Vydání: {selected.release_date || "—"} · {selected.duration_weeks} týdnů
              </p>
            </div>
            <span className={cn("text-[10px] uppercase px-2 py-1 rounded-full border shrink-0", STATUS_COLORS[progress.status] || STATUS_COLORS.planning)}>
              {CAMPAIGN_STATUS_LABELS[progress.status]}
            </span>
          </div>
          {selected.goal && <p className="text-sm text-foreground/70 italic mb-4">"{selected.goal}"</p>}

          <CampaignWorkList
            campaign={selected}
            posts={items.posts}
            milestones={items.milestones}
            onChanged={load}
          />

          {plan && (
            <div className="pt-5 mt-5 border-t border-border/30">
              <CampaignTimeline plan={plan} />
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-border/30">
            <SaveAsTemplate
              durationWeeks={selected.duration_weeks}
              goal={selected.goal}
              plan={plan}
              defaultName={`${selected.name} (šablona)`}
            />
          </div>
        </SurfaceCard>

        <SurfaceCard padded className="p-5">
          <h3 className="text-sm font-semibold mb-3">Generovat sérii postů</h3>
          <CampaignSeriesGenerator campaign={selected} />
        </SurfaceCard>
      </div>
    );
  }

  // Creator view
  if (creating) {
    return <CampaignCreator onSaved={onSaved} onCancel={() => setCreating(false)} />;
  }

  // List view
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {campaigns.length} {campaigns.length === 1 ? "kampaň" : campaigns.length < 5 ? "kampaně" : "kampaní"}
        </p>
        <Button size="sm" onClick={() => setCreating(true)} className="gap-1.5 rounded-full">
          <Plus className="w-3.5 h-3.5" />
          Nová kampaň
        </Button>
      </div>

      {campaigns.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border/50 rounded-xl">
          <Megaphone className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Žádné kampaně zatím nejsou</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {campaigns.map(c => {
            const progress = campaignProgress(campaignItems(posts, milestones, c.id));
            return (
              <SurfaceCard key={c.id} className="group">
                <button onClick={() => setSelectedId(c.id)} className="text-left w-full">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-sm font-semibold flex-1 min-w-0 truncate">{c.name}</h3>
                    <span className={cn("text-[9px] uppercase px-1.5 py-0.5 rounded border ml-2 shrink-0", STATUS_COLORS[progress.status] || STATUS_COLORS.planning)}>
                      {CAMPAIGN_STATUS_LABELS[progress.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    {c.release_date || "—"} · {c.duration_weeks} týdnů
                  </p>
                  <div className="w-full h-1.5 bg-muted/30 rounded-full overflow-hidden">
                    <div className="h-full bg-primary/40" style={{ width: `${progress.percent}%` }} />
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1.5">
                    {progress.done} z {progress.total} hotovo
                  </p>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(c.id); }}
                  className="mt-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity text-xs text-destructive hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Smazat
                </button>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}