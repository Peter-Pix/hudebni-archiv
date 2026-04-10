import { useState, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function CoverUploader({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    onChange(file_url);
    setUploading(false);
  }

  return (
    <div className="relative">
      <div
        onClick={() => inputRef.current?.click()}
        className={cn(
          "w-32 h-32 rounded-xl border-2 border-dashed border-border/50 cursor-pointer overflow-hidden",
          "hover:border-border transition-colors flex items-center justify-center",
          uploading && "opacity-50 pointer-events-none"
        )}
      >
        {value ? (
          <img src={value} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <ImagePlus className="w-6 h-6 text-muted-foreground" />
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={e => { e.stopPropagation(); onChange(''); }}
          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
        >
          <X className="w-3 h-3" />
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
    </div>
  );
}