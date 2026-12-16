import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Megaphone, ArrowUpRight, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TrackSocialSection({ trackId, releaseDate = "" }) {
  const navigate = useNavigate();
  const [counts, setCounts] = useState({ draft: 0, approved: 0 });

  useEffect(() => {
    if (!trackId) return;
    base44.entities.ContentPost.filter({ track_id: trackId }).then(posts => {
      setCounts({
        draft: posts.filter(p => p.status === "draft").length,
        approved: posts.filter(p => p.status === "approved").length
      });
    });
  }, [trackId]);

  return (
    <div className="mb-6">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Sociální obsah</h3>
      <div className="bg-card/40 border border-border/50 rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
            <Megaphone className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xs">
            <p className="text-foreground/80">
              <span className="font-semibold">{counts.draft}</span> draft · <span className="font-semibold">{counts.approved}</span> schváleno
            </p>
            <p className="text-muted-foreground text-[10px] mt-0.5">Posty napojené na tuto skladbu</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/social-studio?tab=planner&track=${trackId}${releaseDate ? `&release_date=${releaseDate}` : ""}`)}
            className="gap-1.5"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            Naplánovat vydání
          </Button>
          <Button size="sm" onClick={() => navigate(`/social-studio?track=${trackId}`)} className="gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Otevřít Social Studio
          </Button>
        </div>
      </div>
    </div>
  );
}