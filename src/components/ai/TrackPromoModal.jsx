import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Megaphone, Loader2, Image, Wand2, Disc3, CalendarPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CopyButton from "@/components/promo/CopyButton";
import PromoHooks from "@/components/promo/PromoHooks";
import PromoReels from "@/components/promo/PromoReels";
import SongReadCard from "@/components/promo/SongReadCard";
import SchedulePostDialog from "@/components/social/SchedulePostDialog";
import { Link } from "react-router-dom";

const PLATFORMS = [
  { key: "instagram", label: "Instagram" },
  { key: "tiktok", label: "TikTok" },
  { key: "twitter", label: "Twitter / X" },
  { key: "facebook", label: "Facebook" },
];

export default function TrackPromoModal({ track, onClose }) {
  const [platform, setPlatform] = useState("instagram");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(() => {
    try { return track.ai_tool_data ? JSON.parse(track.ai_tool_data) : {}; } catch { return {}; }
  });
  const [genImageLoading, setGenImageLoading] = useState(false);
  const [album, setAlbum] = useState(null);
  const [useAlbum, setUseAlbum] = useState(true);
  const [scheduling, setScheduling] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const result = data.promo?.[platform] || null;
  const imageUrl = data.promo_image || null;

  useEffect(() => {
    if (!track.album_id) return;
    let cancelled = false;
    (async () => {
      const [albumRecord, albumTracks] = await Promise.all([
        base44.entities.Album.get(track.album_id).catch(() => null),
        base44.entities.Track.filter({ album_id: track.album_id }),
      ]);
      if (cancelled || !albumRecord) return;
      const list = Array.isArray(albumTracks) ? albumTracks : albumTracks?.items || [];
      setAlbum({ ...albumRecord, tracks: list });
    })();
    return () => { cancelled = true; };
  }, [track.album_id]);

  async function persist(patch) {
    const merged = { ...data, ...patch };
    setData(merged);
    await base44.entities.Track.update(track.id, { ai_tool_data: JSON.stringify(merged) });
  }

  async function generate() {
    setLoading(true);
    setSavedNotice(false);
    const albumPayload = useAlbum && album ? {
      title: album.title,
      description: album.description || "",
      release_date: album.release_date || "",
      tracks: (album.tracks || [])
        .filter(t => t.id !== track.id)
        .map(t => ({ title: t.title, bpm: t.bpm, genre: t.genre || [] })),
    } : null;

    const res = await base44.functions.invoke("trackPromo", {
      operation: "text",
      platform,
      track: {
        title: track.title,
        bpm: track.bpm,
        key: track.key,
        genre: track.genre || [],
        lyrics: track.lyrics || "",
        ai_brief: track.ai_brief || "",
        rating: track.rating,
        track_status: track.track_status,
        release_date: track.release_date,
        album: albumPayload,
      },
    });
    await persist({ promo: { ...(data.promo || {}), [platform]: res.data } });
    setLoading(false);
  }

  async function generateCoverImage() {
    setGenImageLoading(true);
    const res = await base44.functions.invoke("trackPromo", {
      operation: "image",
      track: { title: track.title, genre: track.genre || [], cover_image: track.cover_image || "" },
    });
    await persist({ promo_image: res.data.url });
    setGenImageLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-4 h-4 text-primary shrink-0" />
            <h2 className="font-semibold truncate">Promo materiály — {track.title}</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Platform picker */}
          <div className="flex gap-2 flex-wrap">
            {PLATFORMS.map(p => (
              <button key={p.key} onClick={() => setPlatform(p.key)}
                className={cn("text-xs px-3 py-1.5 rounded-full border transition-colors",
                  platform === p.key ? "bg-primary/20 border-primary/40 text-primary" : "border-border/50 text-muted-foreground hover:text-foreground")}>
                {p.label}
              </button>
            ))}
          </div>

          {/* Album context toggle */}
          {album && (
            <button
              type="button"
              onClick={() => setUseAlbum(v => !v)}
              className={cn(
                "w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
                useAlbum ? "border-primary/40 bg-primary/5" : "border-border/50 bg-muted/20"
              )}
            >
              <Disc3 className={cn("w-4 h-4 shrink-0", useAlbum ? "text-primary" : "text-muted-foreground")} />
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-medium truncate">{album.title}</span>
                <span className="block text-[10px] text-muted-foreground">
                  {useAlbum ? "Kontext alba zapnutý" : "Kontext alba vypnutý"} · {(album.tracks || []).length} skladeb
                </span>
              </span>
              <span className={cn("w-8 h-[18px] rounded-full relative shrink-0 transition-colors", useAlbum ? "bg-primary" : "bg-muted-foreground/30")}>
                <span className={cn("absolute top-[2px] w-3.5 h-3.5 rounded-full bg-card transition-all", useAlbum ? "left-[16px]" : "left-[2px]")} />
              </span>
            </button>
          )}

          <Button onClick={generate} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
            {loading ? "Generuji..." : `Generovat promo pro ${PLATFORMS.find(p => p.key === platform)?.label}`}
          </Button>
          <p className="text-[10px] text-muted-foreground text-center">
            Kontext: celý text skladby · emoce a nejsilnější verše · BPM · tónina · žánr{useAlbum && album ? " · album" : ""}
          </p>

          {result && (
            <div className="space-y-4">
              <SongReadCard read={result.song_read} />

              {savedNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-xs">
                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="flex-1">Příspěvek je v kalendáři.</span>
                  <Link to="/calendar" className="text-primary hover:underline shrink-0">Kalendář</Link>
                </div>
              )}

              {/* Captions */}
              {(result.captions || []).map((c, i) => (
                <div key={i} className="bg-muted/30 border border-border/30 rounded-xl p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-primary/80">{c.label}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setScheduling({ caption: c.text, hook: "", videoConcept: null, postType: "foto" })}
                        className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
                      >
                        <CalendarPlus className="w-3 h-3" /> Naplánovat
                      </button>
                      <CopyButton text={c.text} />
                    </div>
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">{c.text}</p>
                </div>
              ))}

              <PromoHooks hooks={result.hooks} />
              <PromoReels
                reels={result.reels}
                onSchedule={(reel) => setScheduling({
                  caption: (result.captions || [])[0]?.text || "",
                  hook: reel.hook || "",
                  videoConcept: reel,
                  postType: reel.format === "story" ? "story" : reel.format === "tiktok" ? "video_15s" : "reel",
                })}
              />

              {/* Hashtags */}
              {result.hashtags?.length > 0 && (
                <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hashtags</span>
                    <CopyButton text={result.hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' ')} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags.map((h, i) => (
                      <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        {h.startsWith('#') ? h : `#${h}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {result.best_time && (
                  <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Nejlepší čas</p>
                    <p className="text-sm">{result.best_time}</p>
                  </div>
                )}
                {result.visual_tip && (
                  <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Vizuál tip</p>
                    <p className="text-sm">{result.visual_tip}</p>
                  </div>
                )}
              </div>

              {result.strategy_note && (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                  <p className="text-sm text-foreground/70 leading-relaxed">{result.strategy_note}</p>
                </div>
              )}
            </div>
          )}

          {/* Cover image generation */}
          <div className="border-t border-border/20 pt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Promo vizuál</p>
            </div>
            {imageUrl ? (
              <div className="space-y-2">
                <img src={imageUrl} alt="Generated cover" className="w-full rounded-xl border border-border/30" />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={generateCoverImage} disabled={genImageLoading}>
                    {genImageLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    Znovu generovat
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { const a = document.createElement('a'); a.href = imageUrl; a.download = `${track.title}-cover.jpg`; a.click(); }}>
                    Stáhnout
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="w-full gap-2" onClick={generateCoverImage} disabled={genImageLoading}>
                {genImageLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
                {genImageLoading ? "Generuji vizuál..." : "Generovat promo vizuál (AI)"}
              </Button>
            )}
          </div>
        </div>

        {scheduling && (
          <SchedulePostDialog
            title={track.title}
            draft={{
              track_id: track.id,
              album_id: track.album_id || null,
              platform,
              post_type: scheduling.postType,
              caption: scheduling.caption,
              hook: scheduling.hook,
              video_concept: scheduling.videoConcept ? JSON.stringify(scheduling.videoConcept) : null,
              hashtags: result?.hashtags || [],
            }}
            onClose={() => setScheduling(null)}
            onSaved={() => { setScheduling(null); setSavedNotice(true); }}
          />
        )}
      </div>
    </div>
  );
}