import { useEffect, useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { Copy, Check, Trash2, Calendar, Download, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { PLATFORMS } from "@/lib/agents/socialAgents";

const STATUS = [
  { id: "draft", label: "Draft", color: "bg-muted/40 text-muted-foreground border-border/50" },
  { id: "approved", label: "Schváleno", color: "bg-teal-500/15 text-teal-300 border-teal-500/30" },
  { id: "scheduled", label: "Naplánováno", color: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  { id: "published", label: "Publikováno", color: "bg-red-500/15 text-red-300 border-red-500/30" }
];

export default function ContentBankTab() {
  const [posts, setPosts] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [filterPlatform, setFilterPlatform] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterTrack, setFilterTrack] = useState("all");
  const [selected, setSelected] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [scheduleId, setScheduleId] = useState(null);
  const [scheduleDate, setScheduleDate] = useState("");

  async function load() {
    const data = await base44.entities.ContentPost.list("-created_date");
    setPosts(data);
  }

  useEffect(() => {
    load();
    base44.entities.Track.list("-created_date", 200).then(setTracks);
  }, []);

  const filtered = useMemo(() => posts.filter(p => {
    if (filterPlatform !== "all" && p.platform !== filterPlatform) return false;
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    if (filterTrack !== "all" && p.track_id !== filterTrack) return false;
    return true;
  }), [posts, filterPlatform, filterStatus, filterTrack]);

  async function approve(p) {
    await base44.entities.ContentPost.update(p.id, { status: "approved" });
    load();
  }

  async function confirmSchedule(p) {
    if (!scheduleDate) return;
    await base44.entities.ContentPost.update(p.id, { status: "scheduled", scheduled_date: scheduleDate });
    setScheduleId(null);
    setScheduleDate("");
    load();
  }

  async function remove(p) {
    if (!confirm("Smazat post?")) return;
    await base44.entities.ContentPost.delete(p.id);
    load();
  }

  function copyText(p) {
    const text = `${p.caption}\n\n${(p.hashtags || []).join(" ")}`;
    navigator.clipboard.writeText(text);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  function toggleSelect(id) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }

  function exportTxt() {
    const chosen = posts.filter(p => selected.has(p.id));
    if (chosen.length === 0) return;
    const text = chosen.map(p =>
      `=== ${p.platform.toUpperCase()} / ${p.post_type} ===\n${p.caption}\n\n${(p.hashtags || []).join(" ")}\n`
    ).join("\n---\n\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `social-posts-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Select value={filterPlatform} onValueChange={setFilterPlatform}>
          <SelectTrigger className="h-8 w-36 bg-card/30 border-border/50 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Všechny platformy</SelectItem>
            {PLATFORMS.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 w-36 bg-card/30 border-border/50 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Všechny stavy</SelectItem>
            {STATUS.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterTrack} onValueChange={setFilterTrack}>
          <SelectTrigger className="h-8 w-44 bg-card/30 border-border/50 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Všechny skladby</SelectItem>
            {tracks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
          </SelectContent>
        </Select>

        {selected.size > 0 && (
          <Button size="sm" variant="outline" onClick={exportTxt} className="ml-auto gap-1.5 h-8">
            <Download className="w-3.5 h-3.5" />
            Export ({selected.size}) jako TXT
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border/50 rounded-xl">
          <Inbox className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Žádné posty zatím nejsou</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(p => {
            const platform = PLATFORMS.find(pl => pl.id === p.platform);
            const status = STATUS.find(s => s.id === p.status) || STATUS[0];
            const isSelected = selected.has(p.id);
            return (
              <div key={p.id} className={cn(
                "bg-card/40 border rounded-xl p-3 space-y-2 transition-all",
                isSelected ? "border-primary/50 ring-1 ring-primary/30" : "border-border/50 hover:border-border"
              )}>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(p.id)} className="accent-primary" />
                  <span className={cn("text-[10px] uppercase px-1.5 py-0.5 rounded border", platform?.color)}>
                    {platform?.label}
                  </span>
                  <span className={cn("text-[10px] uppercase px-1.5 py-0.5 rounded border", status.color)}>
                    {status.label}
                  </span>
                </div>

                {p.hook && (
                  <p className="text-xs font-semibold text-foreground/90 line-clamp-1">"{p.hook}"</p>
                )}
                <p className="text-xs text-muted-foreground line-clamp-2">{p.caption}</p>

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span># {(p.hashtags || []).length}</span>
                  {p.scheduled_date && <span>· 📅 {p.scheduled_date}</span>}
                </div>

                {scheduleId === p.id ? (
                  <div className="flex gap-1.5">
                    <Input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="h-7 text-xs bg-card/30 border-border/50" />
                    <Button size="sm" className="h-7 text-xs" onClick={() => confirmSchedule(p)}>OK</Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 pt-1 border-t border-border/30">
                    {p.status !== "approved" && (
                      <button onClick={() => approve(p)} className="text-[10px] text-teal-400 hover:underline">Schválit</button>
                    )}
                    <button onClick={() => setScheduleId(p.id)} className="text-[10px] text-amber-400 hover:underline flex items-center gap-0.5">
                      <Calendar className="w-2.5 h-2.5" /> Naplánovat
                    </button>
                    <button onClick={() => copyText(p)} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                      {copiedId === p.id ? <><Check className="w-2.5 h-2.5" /> OK</> : <><Copy className="w-2.5 h-2.5" /> Kopírovat</>}
                    </button>
                    <button onClick={() => remove(p)} className="text-[10px] text-destructive hover:underline ml-auto flex items-center gap-0.5">
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}