import { useRef, useState } from "react";
import { Upload, Loader2, Mic, Drum, Music, Disc3, Sliders, FileAudio } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { STEM_CATEGORIES } from "@/lib/stemCategories";
import { cn } from "@/lib/utils";

const ACCEPT = "audio/*,.mp3,.wav,.aiff,.flac,.m4a,.aac";
const ICONS = { Mic, Drum, Music, Disc3, Sliders, FileAudio };

export default function StemUploader({ onAdded, onCancel }) {
  const [file, setFile] = useState(null);
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState("vocals");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  function pick(f) {
    if (!f || !f.type.includes("audio")) return;
    setFile(f);
    if (!label.trim()) {
      setLabel(f.name.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ").trim());
    }
  }

  async function submit() {
    if (!file || !label.trim() || uploading) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await onAdded({ label: label.trim(), category, file_url, file_name: file.name });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="bg-card/40 border border-border/30 rounded-xl p-3 space-y-3">
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files?.[0]); }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all",
          dragOver ? "border-primary bg-primary/5" : "border-border/40 hover:border-border"
        )}
      >
        <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <p className="text-xs text-muted-foreground">{file ? <span className="text-foreground font-medium truncate">{file.name}</span> : "Přetáhni audio soubor nebo klikni"}</p>
      </div>

      <input
        value={label}
        onChange={e => setLabel(e.target.value)}
        placeholder="Název stopy (např. Vokály, Beat…)"
        className="w-full h-8 text-xs bg-muted/30 border border-border/40 rounded-lg px-2.5 focus:outline-none focus:border-primary/40"
      />

      <div className="flex flex-wrap gap-1.5">
        {STEM_CATEGORIES.map(c => {
          const Icon = ICONS[c.icon];
          const active = c.id === category;
          return (
            <button key={c.id} onClick={() => setCategory(c.id)} className={cn("flex items-center gap-1 px-2 py-1 rounded-full border text-[11px] transition-colors", active ? c.color : "border-border/40 text-muted-foreground hover:text-foreground")}>
              <Icon className="w-3 h-3" /> {c.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button onClick={onCancel} className="text-[11px] text-muted-foreground hover:text-foreground px-2 py-1.5 rounded-md hover:bg-muted/40 transition-colors">Zrušit</button>
        <button onClick={submit} disabled={!file || !label.trim() || uploading} className="flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors">
          {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Nahrát stopu
        </button>
      </div>
    </div>
  );
}