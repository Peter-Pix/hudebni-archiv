import { cn } from "@/lib/utils";
import { LYRICS_STATUS, TRACK_STATUS } from "@/lib/statusConfig";

export default function TrackStatusBadge({ status, kind = "lyrics", className }) {
  if (!status) return null;
  const map = kind === "track" ? TRACK_STATUS : LYRICS_STATUS;
  const info = map[status];
  if (!info) return null;

  return (
    <span className={cn(
      "inline-flex items-center text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded-md border whitespace-nowrap",
      info.color,
      className
    )}>
      {info.label}
    </span>
  );
}