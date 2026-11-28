import { useNavigate } from "react-router-dom";
import { X, Pencil, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

const PLATFORM_LABELS = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", twitter: "X / Twitter" };
const TYPE_LABELS = { foto: "Foto", video_15s: "Video 15 s", story: "Story", reel: "Reel" };
const STATUS_LABELS = { draft: "Draft", approved: "Schváleno", scheduled: "Naplánováno", published: "Publikováno" };

export default function PillDetailPopup({ item, albumMap, onClose }) {
  const navigate = useNavigate();
  if (!item) return null;
  const isTrack = item.type === "track";
  const isPost = item.type === "post";
  const d = item.data;
  const albumTitle = isTrack && d.album_id ? albumMap[d.album_id]?.title : null;

  function goEdit() {
    navigate(isPost ? `/track/${d.track_id}` : isTrack ? `/track/${d.id}/edit` : `/album/${d.id}/edit`);
    onClose();
  }
  function goOpen() {
    navigate(isPost ? "/social-studio?tab=bank" : isTrack ? `/track/${d.id}` : `/album/${d.id}`);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-card border border-border/60 rounded-xl p-5 max-w-sm w-full shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              {isPost ? "Příspěvek" : isTrack ? "Track" : "Album"}
            </p>
            <h3 className="text-lg font-semibold tracking-tight line-clamp-2">
              {isPost ? (d.hook || d.caption || "Příspěvek") : item.title}
            </h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5 text-xs mb-4">
          {isPost && (
            <>
              <Row label="Platforma" value={PLATFORM_LABELS[d.platform] || d.platform || "—"} />
              <Row label="Typ" value={TYPE_LABELS[d.post_type] || d.post_type || "—"} />
              <Row label="Datum" value={d.scheduled_date || "nenaplánováno"} />
              <Row label="Stav" value={STATUS_LABELS[d.status] || d.status || "—"} />
              {d.caption && (
                <p className="text-xs text-foreground/70 leading-relaxed whitespace-pre-line line-clamp-5 pt-2">
                  {d.caption}
                </p>
              )}
            </>
          )}
          {isTrack && (
            <>
              <Row label="Stav" value={d.track_status || "—"} />
              {albumTitle && <Row label="Album" value={albumTitle} />}
              {d.bpm && <Row label="BPM" value={d.bpm} />}
              {d.lyrics_score != null && <Row label="Skóre" value={`${d.lyrics_score}/100`} />}
              {d.release_date && <Row label="Vydání" value={d.release_date} />}
            </>
          )}
          {!isTrack && !isPost && (
            <>
              {d.release_date && <Row label="Vydání" value={d.release_date} />}
              {d.description && <Row label="Popis" value={d.description} />}
            </>
          )}
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={goOpen} className="gap-1.5 flex-1">
            <ExternalLink className="w-3.5 h-3.5" /> {isPost ? "Content Bank" : "Otevřít"}
          </Button>
          {isPost ? (
            d.track_id && (
              <Button size="sm" variant="outline" onClick={goEdit} className="gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> Skladba
              </Button>
            )
          ) : (
            <Button size="sm" variant="outline" onClick={goEdit} className="gap-1.5">
              <Pencil className="w-3.5 h-3.5" /> Upravit
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium truncate">{value}</span>
    </div>
  );
}