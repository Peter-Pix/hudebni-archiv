import { cn } from "@/lib/utils";
import { PLATFORMS, POST_TYPES } from "@/lib/agents/socialAgents";

export default function PostSettings({ platform, setPlatform, postType, setPostType }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-muted-foreground mb-2">Platforma</p>
        <div className="flex gap-2 flex-wrap">
          {PLATFORMS.map(p => {
            const active = platform === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPlatform(p.id)}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-full border transition-all",
                  active ? p.color : "bg-card/30 border-border/50 text-muted-foreground hover:text-foreground"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="text-xs text-muted-foreground mb-2">Typ postu</p>
        <div className="flex gap-2 flex-wrap">
          {POST_TYPES.map(t => {
            const active = postType === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setPostType(t.id)}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-full border transition-all",
                  active
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "bg-card/30 border-border/50 text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}