import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Music, Disc3, X, GripVertical, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PlannerStepSetup({
  mode, setMode,
  albums, tracks,
  albumId, setAlbumId,
  trackId, setTrackId,
  singles, setSingles,
  releaseDate, setReleaseDate,
  weeks, setWeeks,
  goal, setGoal,
  budget, setBudget,
}) {
  const albumTracks = albumId ? tracks.filter(t => t.album_id === albumId) : [];
  const availableSingles = albumId
    ? albumTracks.filter(t => !singles.includes(t.id))
    : tracks.filter(t => t.id !== trackId && !singles.includes(t.id));

  function addSingle(id) {
    if (id && !singles.includes(id)) setSingles([...singles, id]);
  }
  function removeSingle(id) {
    setSingles(singles.filter(s => s !== id));
  }
  function moveSingle(idx, dir) {
    const next = [...singles];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setSingles(next);
  }

  return (
    <div className="space-y-5">
      {/* Mode toggle */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setMode("album")}
          className={cn(
            "flex items-center gap-2 p-3 rounded-lg border text-left transition-colors",
            mode === "album" ? "border-primary bg-primary/10" : "border-border/40 hover:bg-card/60"
          )}
        >
          <Disc3 className="w-4 h-4 text-primary" />
          <div>
            <p className="text-sm font-medium">Album release</p>
            <p className="text-[11px] text-muted-foreground">3+ singly před albem</p>
          </div>
        </button>
        <button
          onClick={() => setMode("single")}
          className={cn(
            "flex items-center gap-2 p-3 rounded-lg border text-left transition-colors",
            mode === "single" ? "border-primary bg-primary/10" : "border-border/40 hover:bg-card/60"
          )}
        >
          <Music className="w-4 h-4 text-primary" />
          <div>
            <p className="text-sm font-medium">Singl release</p>
            <p className="text-[11px] text-muted-foreground">Jeden track, kratší kampaň</p>
          </div>
        </button>
      </div>

      {/* Album/track picker */}
      {mode === "album" ? (
        <Field label="Album">
          <Select value={albumId} onValueChange={setAlbumId}>
            <SelectTrigger><SelectValue placeholder="Vyber album..." /></SelectTrigger>
            <SelectContent>
              {albums.map(a => <SelectItem key={a.id} value={a.id}>{a.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      ) : (
        <Field label="Singl">
          <Select value={trackId} onValueChange={setTrackId}>
            <SelectTrigger><SelectValue placeholder="Vyber skladbu..." /></SelectTrigger>
            <SelectContent>
              {tracks.map(t => {
                const album = t.album_id ? albums.find(a => a.id === t.album_id) : null;
                return (
                  <SelectItem key={t.id} value={t.id}>
                    {t.title}{album ? ` · ${album.title}` : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </Field>
      )}

      {/* Singles order (album mode only) */}
      {mode === "album" && albumId && (
        <Field label={`Pre-release singly v pořadí (${singles.length})`} hint="Drop order: první nahoře = první vydaný singl. Doporučujeme 2-3.">
          {singles.length > 0 && (
            <div className="space-y-1 mb-2">
              {singles.map((sid, i) => {
                const t = tracks.find(x => x.id === sid);
                if (!t) return null;
                return (
                  <div key={sid} className="flex items-center gap-2 p-2 bg-card/40 border border-border/40 rounded-lg">
                    <div className="flex flex-col">
                      <button onClick={() => moveSingle(i, -1)} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none text-xs">▲</button>
                      <button onClick={() => moveSingle(i, 1)} disabled={i === singles.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none text-xs">▼</button>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-primary font-semibold w-12">Single {i + 1}</span>
                    <span className="text-sm flex-1 truncate">{t.title}</span>
                    <button onClick={() => removeSingle(sid)} className="text-muted-foreground hover:text-destructive">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {availableSingles.length > 0 && (
            <Select value="" onValueChange={addSingle}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="+ Přidat singl" />
              </SelectTrigger>
              <SelectContent>
                {availableSingles.map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      )}

      {/* Date + duration */}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Datum vydání">
          <Input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} />
        </Field>
        <Field label="Délka kampaně (týdnů)">
          <Input type="number" min={2} max={16} value={weeks} onChange={e => setWeeks(Number(e.target.value))} />
        </Field>
      </div>

      {/* Goal + budget */}
      <Field label="Cíl kampaně" hint="Co chceš vydáním dosáhnout? (volitelné)">
        <Input value={goal} onChange={e => setGoal(e.target.value)} placeholder="streamy, playlist pickup, dosah, fans..." />
      </Field>

      <Field label="Ad budget (Kč)" hint="Celkový rozpočet na reklamy (volitelné)">
        <Input type="number" min={0} value={budget} onChange={e => setBudget(Number(e.target.value))} placeholder="0" />
      </Field>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">{label}</label>
      {children}
      {hint && <p className="text-[10px] text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}