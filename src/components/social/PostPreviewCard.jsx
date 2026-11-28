import { useState } from "react";
import { X, Plus } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import SurfaceCard from "@/components/ui/surface-card";
import { PLATFORMS } from "@/lib/agents/socialAgents";

export default function PostPreviewCard({ platform, caption, setCaption, hashtags, setHashtags, callToAction }) {
  const [newTag, setNewTag] = useState("");
  const platformInfo = PLATFORMS.find(p => p.id === platform);

  function removeTag(tag) {
    setHashtags(hashtags.filter(t => t !== tag));
  }

  function addTag() {
    const t = newTag.trim().replace(/^#?/, "#");
    if (t.length > 1 && !hashtags.includes(t)) {
      setHashtags([...hashtags, t]);
      setNewTag("");
    }
  }

  return (
    <SurfaceCard className="space-y-3">
      {/* Mock header */}
      <div className="flex items-center gap-2 pb-3 border-b border-border/30">
        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", platformInfo?.color)}>
          {platform[0].toUpperCase()}
        </div>
        <div>
          <p className="text-xs font-semibold">@hudebni.archiv</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{platformInfo?.label}</p>
        </div>
      </div>

      {/* Caption (editable) */}
      <Textarea
        value={caption}
        onChange={e => setCaption(e.target.value)}
        className="bg-transparent border-border/30 min-h-[100px] text-sm resize-none"
        placeholder="Popisek..."
      />

      {/* Hashtags */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {hashtags.map(tag => (
            <button
              key={tag}
              onClick={() => removeTag(tag)}
              className="group flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-destructive/20 hover:border-destructive/40 hover:text-destructive transition-colors"
            >
              {tag}
              <X className="w-3 h-3 opacity-100 md:opacity-0 md:group-hover:opacity-100" />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Input
            value={newTag}
            onChange={e => setNewTag(e.target.value)}
            onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())}
            placeholder="#novytag"
            className="h-7 text-xs bg-card/30 border-border/50"
          />
          <button onClick={addTag} className="w-7 h-7 rounded-md bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CTA */}
      {callToAction && (
        <div className="p-2.5 rounded-lg bg-muted/30 border border-border/30">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Call to action</p>
          <p className="text-xs text-foreground/80">{callToAction}</p>
        </div>
      )}
    </SurfaceCard>
  );
}