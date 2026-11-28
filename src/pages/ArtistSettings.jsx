import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Save, Loader2, ExternalLink, Plus, Trash2, Music2, Disc3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import SurfaceCard from "@/components/ui/surface-card";
import CoverUploader from "@/components/add/CoverUploader";

function slugify(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

const EMPTY = { display_name: "", slug: "", bio: "", location: "", avatar_url: "", instagram_url: "", spotify_url: "", youtube_url: "" };

export default function ArtistSettings() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [works, setWorks] = useState([]);
  const [trackId, setTrackId] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    (async () => {
      const u = await base44.auth.me();
      const profiles = await base44.entities.ArtistProfile.filter({ created_by_id: u.id });
      const p = profiles[0] || null;
      setProfile(p);
      if (p) {
        setForm({
          display_name: p.display_name || "",
          slug: p.slug || "",
          bio: p.bio || "",
          location: p.location || "",
          avatar_url: p.avatar_url || "",
          instagram_url: p.instagram_url || "",
          spotify_url: p.spotify_url || "",
          youtube_url: p.youtube_url || "",
        });
        const w = await base44.entities.ArtistWork.filter({ profile_id: p.id });
        w.sort((a, b) => (a.order || 0) - (b.order || 0));
        setWorks(w);
      }
      const [tr, al] = await Promise.all([
        base44.entities.Track.list("-created_date", 200),
        base44.entities.Album.list("-created_date", 100),
      ]);
      setTracks(tr);
      setAlbums(al);
      setLoading(false);
    })();
  }, []);

  function setField(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function saveProfile() {
    if (!form.display_name.trim()) return;
    setSaving(true);
    try {
      let slug = slugify(form.slug || form.display_name);
      if (!slug) slug = `artist-${Date.now().toString(36)}`;
      const existing = await base44.entities.ArtistProfile.filter({ slug });
      if (existing.some(x => x.id !== profile?.id)) {
        slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
      }
      const payload = { ...form, display_name: form.display_name.trim(), slug };
      if (profile) {
        const updated = await base44.entities.ArtistProfile.update(profile.id, payload);
        setProfile(updated);
      } else {
        const created = await base44.entities.ArtistProfile.create(payload);
        setProfile(created);
      }
      setForm(f => ({ ...f, slug }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function publishTrack() {
    const t = tracks.find(x => x.id === trackId);
    if (!t || !profile) return;
    setPublishing(true);
    try {
      const payload = {
        profile_id: profile.id,
        title: t.title,
        work_type: "single",
        cover_url: t.cover_image || "",
        audio_url: t.audio_file || "",
        order: works.length,
        source_id: t.id,
      };
      if (t.release_date) payload.release_date = t.release_date;
      const created = await base44.entities.ArtistWork.create(payload);
      setWorks(prev => [...prev, created]);
      setTrackId("");
    } finally {
      setPublishing(false);
    }
  }

  async function publishAlbum() {
    const a = albums.find(x => x.id === albumId);
    if (!a || !profile) return;
    setPublishing(true);
    try {
      const payload = {
        profile_id: profile.id,
        title: a.title,
        work_type: "album",
        cover_url: a.cover_image || "",
        description: a.description || "",
        track_count: tracks.filter(t => t.album_id === a.id).length,
        order: works.length,
        source_id: a.id,
      };
      if (a.release_date) payload.release_date = a.release_date;
      const created = await base44.entities.ArtistWork.create(payload);
      setWorks(prev => [...prev, created]);
      setAlbumId("");
    } finally {
      setPublishing(false);
    }
  }

  async function removeWork(id) {
    if (!confirm("Odebrat z profilu?")) return;
    await base44.entities.ArtistWork.delete(id);
    setWorks(prev => prev.filter(w => w.id !== id));
  }

  if (loading) {
    return <div className="flex items-center justify-center h-[60vh]"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  const publicUrl = profile ? `/artist/${profile.slug}` : null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Veřejný profil</h1>
          <p className="text-sm text-muted-foreground mt-1">Tvůj profil pro ostatní producenty a fanoušky.</p>
        </div>
        {publicUrl && (
          <a href={publicUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm" className="gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> Zobrazit profil</Button>
          </a>
        )}
      </div>

      <SurfaceCard className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">Údaje profilu</h2>
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div>
            <Label className="text-xs text-muted-foreground">Profilovka</Label>
            <div className="mt-1.5">
              <CoverUploader value={form.avatar_url} onChange={(v) => setField("avatar_url", v)} />
            </div>
          </div>
          <div className="flex-1 w-full space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">Jméno umělce</Label>
              <Input value={form.display_name} onChange={e => setField("display_name", e.target.value)} placeholder="např. DJ Karel" className="mt-1.5" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Adresa profilu (slug)</Label>
              <Input value={form.slug} onChange={e => setField("slug", e.target.value)} placeholder="dj-karel" className="mt-1.5" />
              <p className="text-[11px] text-muted-foreground mt-1">/artist/{slugify(form.slug || form.display_name) || "..."}</p>
            </div>
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Bio</Label>
          <Textarea value={form.bio} onChange={e => setField("bio", e.target.value)} placeholder="Pár slov o tobě a tvé tvorbě…" className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Lokace</Label>
          <Input value={form.location} onChange={e => setField("location", e.target.value)} placeholder="Praha" className="mt-1.5" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><Label className="text-xs text-muted-foreground">Instagram</Label><Input value={form.instagram_url} onChange={e => setField("instagram_url", e.target.value)} placeholder="https://instagram.com/…" className="mt-1.5" /></div>
          <div><Label className="text-xs text-muted-foreground">Spotify</Label><Input value={form.spotify_url} onChange={e => setField("spotify_url", e.target.value)} placeholder="https://open.spotify.com/…" className="mt-1.5" /></div>
          <div><Label className="text-xs text-muted-foreground">YouTube</Label><Input value={form.youtube_url} onChange={e => setField("youtube_url", e.target.value)} placeholder="https://youtube.com/…" className="mt-1.5" /></div>
        </div>
        <Button onClick={saveProfile} disabled={saving || !form.display_name.trim()} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saved ? "Uloženo" : "Uložit profil"}
        </Button>
      </SurfaceCard>

      {profile ? (
        <SurfaceCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Diskografie na profilu</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Přidat skladbu</Label>
              <div className="flex gap-2">
                <Select value={trackId} onValueChange={setTrackId}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Vyber skladbu…" /></SelectTrigger>
                  <SelectContent>
                    {tracks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={publishTrack} disabled={!trackId || publishing} className="gap-1"><Plus className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Přidat album</Label>
              <div className="flex gap-2">
                <Select value={albumId} onValueChange={setAlbumId}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Vyber album…" /></SelectTrigger>
                  <SelectContent>
                    {albums.map(a => <SelectItem key={a.id} value={a.id}>{a.title}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={publishAlbum} disabled={!albumId || publishing} className="gap-1"><Plus className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          </div>

          {works.length === 0 ? (
            <p className="text-xs text-muted-foreground border border-dashed border-border/50 rounded-xl py-6 text-center">
              Zatím nic zveřejněno. Přidej skladbu nebo album výše.
            </p>
          ) : (
            <div className="space-y-2">
              {works.map(w => (
                <div key={w.id} className="flex items-center gap-3 p-2 rounded-lg bg-card/40 border border-border/40">
                  <div className="w-10 h-10 rounded-md overflow-hidden bg-muted/30 shrink-0">
                    {w.cover_url ? (
                      <img src={w.cover_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
                        {w.work_type === "album" ? <Disc3 className="w-4 h-4" /> : <Music2 className="w-4 h-4" />}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{w.title}</p>
                    <p className="text-[11px] text-muted-foreground">{w.work_type}{w.release_date ? ` · ${w.release_date}` : ""}</p>
                  </div>
                  <button onClick={() => removeWork(w.id)} className="p-1.5 text-muted-foreground/60 hover:text-destructive transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      ) : (
        <p className="text-xs text-muted-foreground">Nejdřív ulož profil, pak můžeš přidávat tvorbu.</p>
      )}
    </div>
  );
}