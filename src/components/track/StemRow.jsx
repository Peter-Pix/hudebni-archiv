import { useState } from "react";
import { Play, Pause, Download, Trash2 } from "lucide-react";
import { useTrackPlayback } from "@/lib/player/usePlayer";
import { getStemCategory } from "@/lib/stemCategories";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";

export default function StemRow({ stem, track, onDelete }) {
  const { isCurrent, isPlaying, playTrack, togglePlay } = useTrackPlayback(stem.id);
  const [confirmDel, setConfirmDel] = useState(false);
  const cat = getStemCategory(stem.category);

  function handlePlay() {
    if (isCurrent) togglePlay();
    else playTrack({ id: stem.id, title: `${track.title} — ${stem.label}`, audio_file: stem.file_url, cover_image: track.cover_image });
  }

  return (
    <>
      <div className="flex items-center gap-3 bg-card/30 border border-border/25 rounded-xl px-3 py-2 hover:bg-card/50 transition-colors">
        <button onClick={handlePlay} className="w-8 h-8 shrink-0 rounded-full bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-colors">
          {isCurrent && isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
        </button>
        <span className={cn("text-[10px] px-2 py-0.5 rounded-full border shrink-0", cat.color)}>{cat.label}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate">{stem.label}</p>
          <p className="text-[10px] text-muted-foreground/70 truncate">{stem.file_name}</p>
        </div>
        <a href={stem.file_url} target="_blank" rel="noreferrer" download={stem.file_name} className="p-1.5 text-muted-foreground/50 hover:text-foreground rounded-md hover:bg-muted/40 transition-colors" title="Stáhnout">
          <Download className="w-3.5 h-3.5" />
        </a>
        <button onClick={() => setConfirmDel(true)} className="p-1.5 text-muted-foreground/50 hover:text-destructive rounded-md hover:bg-muted/40 transition-colors" title="Smazat">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Smazat stopu?</AlertDialogTitle>
            <AlertDialogDescription>Stopa „{stem.label}" bude odstraněna.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDelete(stem.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Smazat</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}