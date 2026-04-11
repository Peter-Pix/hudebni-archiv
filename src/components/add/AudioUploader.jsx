import { useState, useRef } from "react";
import { Upload, FileAudio, Loader2, Check } from "lucide-react";
import { analyzeAudio, getAudioDuration } from "@/lib/bpmDetector";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function AudioUploader({ onFileProcessed, isProcessing, setIsProcessing, onTitleDetected }) {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [status, setStatus] = useState(null); // 'analyzing' | 'uploading' | 'done'
  const inputRef = useRef(null);

  async function processFile(file) {
    if (!file || !file.type.includes('audio')) return;
    
    setFileName(file.name);
    
    // Auto-fill title from filename (strip extension)
    if (onTitleDetected) {
      const nameWithoutExt = file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ').trim();
      onTitleDetected(nameWithoutExt);
    }

    // Step 1: Get duration
    setStatus('analyzing');
    const duration = await getAudioDuration(file);

    // Step 2: Analyze BPM + Key
    let bpm = 120;
    let key = null;
    try {
      const result = await analyzeAudio(file);
      bpm = result.bpm;
      key = result.key;
    } catch (e) {
      console.warn('Audio analysis failed', e);
    }

    // Step 3: Upload file
    setStatus('uploading');
    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    setStatus('done');
    setIsProcessing(false);
    onFileProcessed({ bpm, duration, fileUrl: file_url, key });
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  }

  function handleChange(e) {
    const file = e.target.files[0];
    processFile(file);
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => !isProcessing && inputRef.current?.click()}
      className={cn(
        "relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200",
        dragOver ? "border-primary bg-primary/5" : "border-border/50 hover:border-border",
        isProcessing && "pointer-events-none"
      )}
    >
      <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={handleChange} />
      
      {!fileName ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">Přetáhněte MP3 soubor</p>
            <p className="text-xs text-muted-foreground mt-1">nebo klikněte pro výběr</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <FileAudio className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium truncate max-w-[200px]">{fileName}</span>
          {status === 'analyzing' && (
            <div className="flex items-center gap-1.5 text-xs text-amber-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analyzuji BPM & tóninu...
            </div>
          )}
          {status === 'uploading' && (
            <div className="flex items-center gap-1.5 text-xs text-blue-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Nahrávám...
            </div>
          )}
          {status === 'done' && (
            <div className="flex items-center gap-1.5 text-xs text-primary">
              <Check className="w-3.5 h-3.5" />
              Hotovo
            </div>
          )}
        </div>
      )}
    </div>
  );
}