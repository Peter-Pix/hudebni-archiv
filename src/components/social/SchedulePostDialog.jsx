import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarPlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const PLATFORM_OPTIONS = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "facebook", label: "Facebook" },
  { id: "twitter", label: "X / Twitter" },
];

const TYPE_OPTIONS = [
  { id: "reel", label: "Reel" },
  { id: "video_15s", label: "Video 15 s" },
  { id: "story", label: "Story" },
  { id: "foto", label: "Foto / statický post" },
];

const NO_CAMPAIGN = "__none__";

export default function SchedulePostDialog({ draft, title, defaultDate, onClose, onSaved }) {
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState(draft.campaign_id || NO_CAMPAIGN);
  const [date, setDate] = useState(defaultDate || draft.scheduled_date || "");
  const [platform, setPlatform] = useState(draft.platform || "instagram");
  const [postType, setPostType] = useState(draft.post_type || "foto");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    base44.entities.ContentCampaign.list("-created_date").then(list => {
      setCampaigns(list);
      if (!draft.campaign_id) {
        const match = list.find(
          c => (draft.track_id && c.track_id === draft.track_id) || (draft.album_id && c.album_id === draft.album_id)
        );
        if (match) {
          setCampaignId(match.id);
          setDate(prev => prev || match.release_date || "");
        }
      }
    });
  }, []);

  function pickCampaign(id) {
    setCampaignId(id);
    const c = campaigns.find(x => x.id === id);
    if (c?.release_date) setDate(prev => prev || c.release_date);
  }

  async function save() {
    if (!date || saving) return;
    setSaving(true);
    await base44.entities.ContentPost.create({
      ...draft,
      campaign_id: campaignId === NO_CAMPAIGN ? null : campaignId,
      platform,
      post_type: postType,
      status: "scheduled",
      scheduled_date: date,
    });
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card border border-border/60 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Naplánovat příspěvek</p>
            <h3 className="text-base font-semibold leading-snug truncate">{title || "Příspěvek"}</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {draft.caption && (
          <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-line">{draft.caption}</p>
        )}

        <div>
          <p className="text-[11px] text-muted-foreground mb-1.5">Kampaň</p>
          <Select value={campaignId} onValueChange={pickCampaign}>
            <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_CAMPAIGN}>Bez kampaně</SelectItem>
              {campaigns.map(c => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}{c.release_date ? ` · ${c.release_date}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <p className="text-[11px] text-muted-foreground mb-1.5">Datum</p>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-[11px] text-muted-foreground mb-1.5">Platforma</p>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLATFORM_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-1.5">Typ</p>
            <Select value={postType} onValueChange={setPostType}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>Zrušit</Button>
          <Button className="flex-1 gap-1.5" onClick={save} disabled={!date || saving}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarPlus className="w-3.5 h-3.5" />}
            Do kalendáře
          </Button>
        </div>
      </div>
    </div>
  );
}