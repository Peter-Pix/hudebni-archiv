import { useNavigate } from "react-router-dom";
import { X, Pencil, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PillDetailPopup({ item, albumMap, onClose }) {
  const navigate = useNavigate();
  if (!item) return null;
  const isTrack = item.type === "track";
  const d = item.data;
  const albumTitle = isTrack && d.album_id ? albumMap[d.album_id]?.title : null;

  function goEdit() {
    navigate(isTrack ? `/track/${d.id}/edit` : `/album/${d.id}/edit`);
    onClose();
  }
  function goOpen() {
    navigate(isTrack ? `/track/${d.id}` : `/album/${d.id}`);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-card border border-border/60 rounded-xl p-5 max-w-sm w-full shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              {isTrack ? "Track" : "Album"}
            </p>
            <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5 text-xs mb-4">
          {isTrack && (
            <>
              <Row label="Stav" value={d.track_status || "—"} />
              {albumTitle && <Row label="Album" value={albumTitle} />}
              {d.bpm && <Row label="BPM" value={d.bpm} />}
              {d.lyrics_score != null && <Row label="Skóre" value={`${d.lyrics_score}/100`} />}
              {d.release_date && <Row label="Vydání" value={d.release_date} />}
            </>
          )}
          {!isTrack && (
            <>
              {d.release_date && <Row label="Vydání" value={d.release_date} />}
              {d.description && <Row label="Popis" value={d.description} />}
            </>
          )}
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={goOpen} className="gap-1.5 flex-1">
            <ExternalLink className="w-3.5 h-3.5" /> Otevřít
          </Button>
          <Button size="sm" variant="outline" onClick={goEdit} className="gap-1.5">
            <Pencil className="w-3.5 h-3.5" /> Upravit
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}