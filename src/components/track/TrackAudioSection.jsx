import { useState, useEffect, useRef } from "react";
import { Upload, Loader2, RotateCcw, Trash2, Plus, FileAudio } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getAudioDuration } from "@/lib/bpmDetector";
import WaveformPlayer from "@/components/WaveformPlayer";
import StemRow from "@/components/track/StemRow";
import StemUploader from "@/components/track/StemUploader";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";

const ACCEPT = "audio/*,.mp3,.wav,.aiff,.flac,.m4a,.aac";

export default function TrackAudioSection({ track, onUpdated }) {
  const [stems, setStems] = useState([]);
  const [loadingStems, setLoadingStems] = useState(true);
  const [showUploader, setShowUploader] = useState(false);
  const [mainUploading, setMainUploading] = useState(false);
  const [mainDragOver, setMainDragOver] = useState(false);
  const [confirmRemoveMain, setConfirmRemoveMain] = useState(false);
  const mainInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingStems(true);
    (async () => {
      const all = await base44.entities.TrackFile.filter({ track_id: track.id });
      if (!active) return;
      all.sort((a, b) => (a.order || 0) - (b.order || 0));
      setStems(all);
      setLoadingStems(false);
    })();
    return () => { active = false; };
  }, [track.id]);

  async function uploadMain(file) {
    if (!file || !file.type.includes("audio")) return;
    setMainUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      let duration = track.duration_seconds;
      try { duration = await getAudioDuration(file); } catch {}
      await base44.entities.Track.update(track.id, { audio_file: file_url, duration_seconds: duration });
      onUpdated?.();
    } finally {
      setMainUploading(false);
    }
  }

  async function removeMain() {
    setConfirmRemoveMain(false);
    await base44.entities.Track.update(track.id, { audio_file: "" });
    onUpdated?.();
  }

  async function addStem(data) {
    await base44.entities.TrackFile.create({
      track_id: track.id,
      label: data.label,
      category: data.category,
      file_url: data.file_url,
      file_name: data.file_name,
      order: stems.length,
    });
    setShowUploader(false);
    const all = await base44.entities.TrackFile.filter({ track_id: track.id });
    all.sort((a, b) => (a.order || 0) - (b.order || 0));
    setStems(all);
  }

  async function deleteStem(id) {
    await base44.entities.TrackFile.delete(id);
    setStems(prev => prev.filter(s => s.id !== id));
  }

  return (
    <section className="space-y-5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Audio</h3>

      {/* Main recording */}
      {track.audio_file ? (
        <div className="bg-card/40 border border-border/30 rounded-2xl p-4 space-y-3">
          <WaveformPlayer track={track} />
          <div className="flex items-center gap-2 pt-2 border-t border-border/20">
            <FileAudio className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground truncate flex-1">Hlavní nahrávka</span>
            <input ref={mainInputRef} type="file" accept={ACCEPT} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadMain(f); e.target.value = ""; }} />
            <button onClick={() => mainInputRef.current?.click()} disabled={mainUploading} className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1 rounded-md hover:bg-muted/40 transition-colors">
              {mainUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />} Nahradit
            </button>
            <button onClick={() => setConfirmRemoveMain(true)} className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1 px-2 py-1 rounded-md hover:bg-muted/40 transition-colors">
              <Trash2 className="w-3 h-3" /> Odebrat
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={e => { e.preventDefault(); setMainDragOver(true); }}
          onDragLeave={() => setMainDragOver(false)}
          onDrop={e => { e.preventDefault(); setMainDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) uploadMain(f); }}
          onClick={() => !mainUploading && mainInputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all",
            mainDragOver ? "border-primary bg-primary/5" : "border-border/50 hover:border-border"
          )}
        >
          <input ref={mainInputRef} type="file" accept={ACCEPT} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadMain(f); e.target.value = ""; }} />
          {mainUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Nahrávám hlavní nahrávku…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                <Upload className="w-4 h-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">Nahrát hlavní nahrávku</p>
              <p className="text-[11px] text-muted-foreground">MP3 nebo WAV — bude se přehrávat v přehrávači</p>
            </div>
          )}
        </div>
      )}

      {/* Stems */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Stopy</span>
            {stems.length > 0 && <span className="text-[10px] text-muted-foreground/60 tabular-nums">{stems.length}</span>}
          </div>
          <button onClick={() => setShowUploader(v => !v)} className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-2 py-1 rounded-md hover:bg-muted/40 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Přidat stopu
          </button>
        </div>

        {showUploader && <StemUploader onAdded={addStem} onCancel={() => setShowUploader(false)} />}

        {loadingStems ? (
          <div className="flex items-center justify-center py-6"><Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /></div>
        ) : stems.length === 0 && !showUploader ? (
          <p className="text-[11px] text-muted-foreground/50 text-center py-4">Žádné další stopy. Přidej vokály, beat, instrumentál…</p>
        ) : (
          <div className="space-y-1.5">
            {stems.map(s => <StemRow key={s.id} stem={s} track={track} onDelete={deleteStem} />)}
          </div>
        )}
      </div>

      <AlertDialog open={confirmRemoveMain} onOpenChange={setConfirmRemoveMain}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Odebrat hlavní nahrávku?</AlertDialogTitle>
            <AlertDialogDescription>Skladba přestane přehrávat tento soubor.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction onClick={removeMain} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Odebrat</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}