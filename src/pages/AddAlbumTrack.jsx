import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Upload, FileAudio, Loader2, Check, X, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { analyzeAudio, getAudioDuration } from "@/lib/bpmDetector";
import { cn } from "@/lib/utils";

function FileItem({ item, onTitleChange, onRemove }) {
  return (
    <div className={cn(
      "flex items-center gap-3 p-3 rounded-xl border transition-all",
      item.status === 'done' ? "bg-primary/5 border-primary/20" :
      item.status === 'error' ? "bg-destructive/5 border-destructive/20" :
      "bg-card/40 border-border/40"
    )}>
      <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
        {item.status === 'done'
          ? <Check className="w-4 h-4 text-primary" />
          : item.status === 'error'
            ? <X className="w-4 h-4 text-destructive" />
            : item.status === 'idle'
              ? <Music className="w-4 h-4 text-muted-foreground" />
              : <Loader2 className="w-4 h-4 animate-spin text-primary" />
        }
      </div>

      <div className="flex-1 min-w-0">
        {item.status === 'idle' ? (
          <Input
            value={item.title}
            onChange={e => onTitleChange(item.id, e.target.value)}
            className="h-7 text-sm bg-transparent border-border/40 px-2"
          />
        ) : (
          <p className="text-sm font-medium truncate">{item.title}</p>
        )}
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {item.status === 'analyzing' ? 'Analyzuji BPM & tóninu...' :
           item.status === 'uploading' ? 'Nahrávám soubor...' :
           item.status === 'saving' ? 'Ukládám...' :
           item.status === 'done' ? `Hotovo · ${item.bpm ? Math.round(item.bpm) + ' BPM' : ''}` :
           item.status === 'error' ? 'Chyba při zpracování' :
           item.originalName}
        </p>
      </div>

      {item.status === 'idle' && (
        <button onClick={() => onRemove(item.id)} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default function AddAlbumTrack() {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [existingCount, setExistingCount] = useState(0);
  const [files, setFiles] = useState([]); // { id, file, title, originalName, status, bpm, key, duration }
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);
  const nextId = useRef(0);

  useEffect(() => {
    async function load() {
      const [albums, tracks] = await Promise.all([
        base44.entities.Album.filter({ id: albumId }),
        base44.entities.Track.filter({ album_id: albumId }),
      ]);
      if (albums.length > 0) setAlbum(albums[0]);
      setExistingCount(tracks.length);
    }
    load();
  }, [albumId]);

  function makeTitle(filename) {
    return filename.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ').trim();
  }

  function addFiles(fileList) {
    const audioFiles = Array.from(fileList).filter(f => f.type.includes('audio'));
    const newItems = audioFiles.map(file => ({
      id: nextId.current++,
      file,
      title: makeTitle(file.name),
      originalName: file.name,
      status: 'idle',
      bpm: null,
      key: null,
      duration: null,
    }));
    setFiles(prev => [...prev, ...newItems]);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  }

  function handleChange(e) {
    addFiles(e.target.files);
    e.target.value = '';
  }

  function updateFile(id, patch) {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, ...patch } : f));
  }

  function removeFile(id) {
    setFiles(prev => prev.filter(f => f.id !== id));
  }

  async function saveAll() {
    const idleFiles = files.filter(f => f.status === 'idle');
    if (idleFiles.length === 0) return;
    setSaving(true);

    let trackNum = existingCount + 1;

    for (const item of idleFiles) {
      try {
        // Analyze
        updateFile(item.id, { status: 'analyzing' });
        const duration = await getAudioDuration(item.file);
        let bpm = 120, key = null;
        try {
          const result = await analyzeAudio(item.file);
          bpm = result.bpm;
          key = result.key;
        } catch {}

        // Upload
        updateFile(item.id, { status: 'uploading' });
        const { file_url } = await base44.integrations.Core.UploadFile({ file: item.file });

        // Save
        updateFile(item.id, { status: 'saving' });
        const currentTitle = files.find(f => f.id === item.id)?.title || item.title;
        await base44.entities.Track.create({
          title: currentTitle.trim() || item.title,
          bpm: bpm || null,
          duration_seconds: duration || null,
          key: key || null,
          cover_image: album?.cover_image || null,
          audio_file: file_url,
          release_type: 'album_track',
          album_id: albumId,
          track_number: trackNum++,
        });

        updateFile(item.id, { status: 'done', bpm, key });
      } catch (e) {
        updateFile(item.id, { status: 'error' });
      }
    }

    setSaving(false);
    // Navigate back after short delay
    setTimeout(() => navigate(`/album/${albumId}`), 800);
  }

  const idleCount = files.filter(f => f.status === 'idle').length;
  const allDone = files.length > 0 && files.every(f => f.status === 'done' || f.status === 'error');

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět do alba {album?.title && `"${album.title}"`}
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-2">Přidat skladby do alba</h1>
      <p className="text-sm text-muted-foreground mb-6">Nahrajte jeden nebo více audio souborů najednou</p>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 mb-4",
          dragOver ? "border-primary bg-primary/5" : "border-border/50 hover:border-border"
        )}
      >
        <input ref={inputRef} type="file" accept="audio/*" multiple className="hidden" onChange={handleChange} />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">Přetáhněte audio soubory</p>
            <p className="text-xs text-muted-foreground mt-1">nebo klikněte pro výběr · MP3, WAV, FLAC…</p>
          </div>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2 mb-6">
          {files.map(item => (
            <FileItem
              key={item.id}
              item={item}
              onTitleChange={(id, val) => updateFile(id, { title: val })}
              onRemove={removeFile}
            />
          ))}
        </div>
      )}

      {/* Actions */}
      {files.length > 0 && !allDone && (
        <Button onClick={saveAll} disabled={saving || idleCount === 0} className="w-full">
          {saving
            ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Zpracovávám...</>
            : `Nahrát ${idleCount} ${idleCount === 1 ? 'skladbu' : idleCount < 5 ? 'skladby' : 'skladeb'}`
          }
        </Button>
      )}

      {allDone && (
        <Button onClick={() => navigate(`/album/${albumId}`)} className="w-full">
          Zpět do alba
        </Button>
      )}
    </div>
  );
}