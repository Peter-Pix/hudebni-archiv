import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Sparkles, CalendarPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import SchedulePostDialog from "./SchedulePostDialog";
import { PLATFORMS, generatePostSeries } from "@/lib/agents/socialAgents";

export default function CampaignSeriesGenerator({ campaign }) {
  const [platform, setPlatform] = useState("instagram");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [series, setSeries] = useState(null);
  const [savedIdx, setSavedIdx] = useState(new Set());
  const [voice, setVoice] = useState(null);
  const [scheduling, setScheduling] = useState(null);

  useEffect(() => {
    base44.entities.ArtistVoice.list("-created_date", 1).then(items => setVoice(items[0] || null));
  }, []);

  async function run() {
    setLoading(true);
    setSavedIdx(new Set());
    const hook = campaign.goal || campaign.name;
    const result = await generatePostSeries(hook, campaign.name, platform, count, voice);
    setSeries(result);
    setLoading(false);
  }

  function draftFor(post) {
    return {
      track_id: campaign.track_id || null,
      album_id: campaign.album_id || null,
      campaign_id: campaign.id,
      platform,
      post_type: post.type === "video" ? "video_15s" : post.type === "story" ? "story" : "foto",
      caption: post.caption,
      hashtags: post.hashtags || [],
      hook: campaign.goal || campaign.name,
      notes: post.note || "",
    };
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-2 flex-wrap">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Platforma</p>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="h-9 w-36 bg-card/30 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORMS.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Počet</p>
          <Select value={String(count)} onValueChange={v => setCount(parseInt(v))}>
            <SelectTrigger className="h-9 w-24 bg-card/30 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[3, 5, 7].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} disabled={loading} className="gap-1.5 h-9">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Generovat sérii postů
        </Button>
      </div>

      {series && (
        <div className="space-y-3">
          {series.series_title && (
            <p className="text-sm font-semibold border-l-2 border-primary/40 pl-3">{series.series_title}</p>
          )}
          {(series.posts || []).map((post, i) => (
            <div key={i} className="bg-card/40 border border-border/50 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider bg-primary/10 text-primary px-2 py-0.5 rounded">Den {post.day}</span>
                  <span className="text-[10px] text-muted-foreground uppercase">{post.type}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setScheduling({ post, idx: i })}
                  disabled={savedIdx.has(i)}
                  className="h-7 gap-1.5"
                >
                  {savedIdx.has(i) ? <><Check className="w-3 h-3" /> Naplánováno</> : <><CalendarPlus className="w-3 h-3" /> Naplánovat</>}
                </Button>
              </div>
              <p className="text-sm">{post.caption}</p>
              {(post.hashtags || []).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {post.hashtags.map((t, j) => <span key={j} className="text-[10px] text-primary">{t}</span>)}
                </div>
              )}
              {post.note && <p className="text-xs text-muted-foreground italic">💡 {post.note}</p>}
            </div>
          ))}
        </div>
      )}

      {scheduling && (
        <SchedulePostDialog
          title={`${campaign.name} · den ${scheduling.post.day}`}
          draft={draftFor(scheduling.post)}
          defaultDate={campaign.release_date || ""}
          onClose={() => setScheduling(null)}
          onSaved={() => {
            setSavedIdx(prev => new Set([...prev, scheduling.idx]));
            setScheduling(null);
          }}
        />
      )}
    </div>
  );
}