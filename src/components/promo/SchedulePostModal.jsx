import { useState } from "react";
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

export default function SchedulePostModal({
  track,
  platform,
  caption,
  hook,
  videoConcept,
  hashtags,
  defaultPostType,
  onClose,
  onSaved,
}) {
  const [date, setDate] = useState(track.release_date || "");
  const [postPlatform, setPostPlatform] = useState(platform);
  const [postType, setPostType] = useState(defaultPostType || "foto");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!date || saving) return;
    setSaving(true);
    await base44.entities.ContentPost.create({
      track_id: track.id,
      album_id: track.album_id || null,
      platform: postPlatform,
      post_type: postType,
      caption: caption || "",
      hashtags: hashtags || [],
      hook: hook || null,
      video_concept: videoConcept ? JSON.stringify(videoConcept) : null,
      status: "scheduled",
      scheduled_date: date,
    });
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card border border-border/60 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Naplánovat příspěvek</p>
            <h3 className="text-base font-semibold leading-snug truncate">{track.title}</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {caption && (
          <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-line">{caption}</p>
        )}

        <div>
          <p className="text-[11px] text-muted-foreground mb-1.5">Datum</p>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-[11px] text-muted-foreground mb-1.5">Platforma</p>
            <Select value={postPlatform} onValueChange={setPostPlatform}>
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