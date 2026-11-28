import { Music2 } from "lucide-react";
import SurfaceCard from "@/components/ui/surface-card";

const TYPE_LABEL = {
  single: "Singl",
  album: "Album",
  ep: "EP",
  mixtape: "Mixtape",
  beat: "Beat",
  other: "Ostatní",
};

function fmtDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString("cs-CZ", { year: "numeric", month: "short" });
}

export default function WorkCard({ work }) {
  return (
    <SurfaceCard padded={false} className="overflow-hidden flex flex-col">
      <div className="aspect-square bg-muted/30">
        {work.cover_url ? (
          <img src={work.cover_url} alt={work.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
            <Music2 className="w-10 h-10" />
          </div>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-primary/30 bg-primary/10 text-primary">
            {TYPE_LABEL[work.work_type] || "Singl"}
          </span>
          {work.release_date && <span className="text-[10px] text-muted-foreground">{fmtDate(work.release_date)}</span>}
        </div>
        <h3 className="text-sm font-semibold truncate">{work.title}</h3>
        {work.description && <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{work.description}</p>}
        {work.audio_url && (
          <audio controls src={work.audio_url} preload="none" className="w-full mt-2 h-9" />
        )}
      </div>
    </SurfaceCard>
  );
}