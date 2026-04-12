import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Sparkles, Loader2, Copy, Check, Image, Wand2, PenLine, Lightbulb, FileText, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-muted-foreground hover:text-foreground transition-colors p-1">
      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

const TABS = [
  { key: "names", label: "Název alba", icon: Lightbulb },
  { key: "promo", label: "Promo strategie", icon: Sparkles },
  { key: "summary", label: "Souhrn alba", icon: FileText },
  { key: "social", label: "Social popis", icon: Palette },
  { key: "visual", label: "Vizuální styl", icon: Palette },
  { key: "song", label: "Napsat píseň", icon: PenLine },
  { key: "cover", label: "Cover art", icon: Image },
];

export default function AlbumAIPanel({ album, tracks, onClose }) {
  const [tab, setTab] = useState("names");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`album_ai_${album.id}`) || '{}'); } catch { return {}; }
  });
  const [songStyle, setSongStyle] = useState("");
  const [coverStyle, setCoverStyle] = useState("");
  const [imageUrl, setImageUrl] = useState(null);

  function saveResult(key, val) {
    setResult(r => {
      const updated = { ...r, [key]: val };
      localStorage.setItem(`album_ai_${album.id}`, JSON.stringify(updated));
      return updated;
    });
  }

  const lyricsContext = tracks.slice(0, 3).map(t => (t.lyrics || '').slice(0, 300)).filter(Boolean).join('\n---\n');
  const genreList = [...new Set(tracks.flatMap(t => t.genre || []))].join(', ');

  async function generateNames() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Jsi hudební A&R konzultant. Navrhni 8 různých nápadů na název pro album.

Stávající název: "${album.title}"
Žánry: ${genreList || 'neuvedeno'}
Počet tracků: ${tracks.length}
Ukázky textů:
${lyricsContext || '(bez textů)'}

Pro každý návrh uveď krátké odůvodnění. Navrhni různé styly: poetický, úderný, tajemný, jednoduchý, výrazný. Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          suggestions: { type: "array", items: { type: "object", properties: { name: { type: "string" }, rationale: { type: "string" }, style: { type: "string" } } } }
        }
      }
    });
    saveResult('names', res);
    setLoading(false);
  }

  async function generatePromo() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Jsi expert na hudební marketing. Vytvoř kompletní promo strategii pro album.

Album: "${album.title}"
Datum vydání: ${album.release_date || 'neplánováno'}
Žánry: ${genreList || 'neuvedeno'}
Počet tracků: ${tracks.length}

Navrhni: pre-release strategii (co dělat 4–6 týdnů před vydáním), release day akce, post-release aktivity, ideální singly k vydání, distribuční strategie, tip na vizuální identitu alba. Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          pre_release: { type: "array", items: { type: "string" } },
          release_day: { type: "array", items: { type: "string" } },
          post_release: { type: "array", items: { type: "string" } },
          singles_recommendation: { type: "string" },
          distribution_tip: { type: "string" },
          visual_identity: { type: "string" }
        }
      }
    });
    saveResult('promo', res);
    setLoading(false);
  }

  async function generateSong() {
    setLoading(true);
    const style = songStyle.trim() || `styl alba "${album.title}"`;
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Napiš originální píseň v ${style}. 
Žánry: ${genreList || 'neuvedeno'}
Referenční texty (pouze pro styl, nikoli kopírování):
${lyricsContext || '(žádné)'}

Napiš: název písně, intro (pokud sedí), verse 1, chorus, verse 2, chorus, bridge, outro. Použij strukturu [Verse 1], [Chorus] apod. Respondi pouze textem písně v českém nebo anglickém jazyce (dle stylu).`,
      response_json_schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          lyrics: { type: "string" }
        }
      },
      model: "claude_sonnet_4_6"
    });
    saveResult('song', res);
    setLoading(false);
  }

  async function generateCover() {
    setLoading(true);
    const styleHint = coverStyle.trim() || `${genreList || 'music'} album art`;
    const res = await base44.integrations.Core.GenerateImage({
      prompt: `High quality album cover art for "${album.title}". Style: ${styleHint}. Dark moody aesthetic, artistic composition, no text, cinematic lighting, professional album artwork.`,
      existing_image_urls: album.cover_image ? [album.cover_image] : undefined
    });
    setImageUrl(res.url);
    saveResult('cover', res.url);
    setLoading(false);
  }

  async function generateSummary() {
    setLoading(true);
    const tracklist = tracks.map((t, i) => `${i+1}. ${t.title}${t.bpm ? ` (${Math.round(t.bpm)} BPM)` : ''}${t.key ? `, ${t.key}` : ''}`).join('\n');
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Napiš krátký textový souhrn alba pro tiskovou zprávu a promo materiály.\n\nAlbum: "${album.title}"\nŽánry: ${genreList || 'neuvedeno'}\nPočet tracků: ${tracks.length}\nTracklist:\n${tracklist}\nUkázky textů:\n${lyricsContext || '(bez textů)'}\n\nSouhrn by měl být 2–3 odstavce: hudební styl a nálada, příběh alba, doporučení pro fanoušky. Odpovídej česky.`,
      response_json_schema: { type: "object", properties: { summary: { type: "string" }, tagline: { type: "string" }, mood_keywords: { type: "array", items: { type: "string" } } } }
    });
    saveResult('summary', res);
    setLoading(false);
  }

  async function generateSocialDesc() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Vytvoř popisky skladeb pro sociální sítě na základě analýzy nálady a textů.\n\nAlbum: "${album.title}"\nŽánry: ${genreList}\n\nPro každý track vytvoř krátký popis (1–2 věty) pro Instagram/TikTok bio.\n\nTracky a texty:\n${tracks.map(t => `- "${t.title}": ${(t.lyrics || '').slice(0, 200) || '(bez textu)'}`).join('\n')}\n\nOdpovídej česky.`,
      response_json_schema: { type: "object", properties: { track_descriptions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, mood: { type: "string" } } } } } }
    });
    saveResult('social', res);
    setLoading(false);
  }

  async function generateVisualStyle() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Navrhni vizuální styl pro promo materiály alba na základě nálady hudby a textů.\n\nAlbum: "${album.title}"\nŽánry: ${genreList}\nUkázky textů:\n${lyricsContext || '(bez textů)'}\n\nNavrhni: barevnou paletu (5 konkrétních hex barev), typografický styl, náladu vizuálů, doporučení pro fotky, tip na video styl, referenční umělce/vizuály. Odpovídej česky.`,
      response_json_schema: { type: "object", properties: { color_palette: { type: "array", items: { type: "string" } }, typography: { type: "string" }, mood_description: { type: "string" }, photo_tips: { type: "array", items: { type: "string" } }, video_style: { type: "string" }, references: { type: "array", items: { type: "string" } } } }
    });
    saveResult('visual', res);
    setLoading(false);
  }

  function handleAction() {
    if (tab === 'names') generateNames();
    else if (tab === 'promo') generatePromo();
    else if (tab === 'song') generateSong();
    else if (tab === 'cover') generateCover();
    else if (tab === 'summary') generateSummary();
    else if (tab === 'social') generateSocialDesc();
    else if (tab === 'visual') generateVisualStyle();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">AI Studio — {album.title}</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-4 pt-3 pb-0 flex-shrink-0 overflow-x-auto">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={cn("flex items-center gap-1.5 text-xs px-3 py-2 rounded-t-lg border-b-2 transition-colors whitespace-nowrap",
                  tab === t.key ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground")}>
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="h-px bg-border/30 flex-shrink-0" />

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Tab: Names */}
          {tab === 'names' && (
            <>
              <p className="text-sm text-muted-foreground">AI navrhne 8 různých variant názvu alba na základě textů a žánrů.</p>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
                {loading ? "Generuji..." : "Navrhnout názvy alba"}
              </Button>
              {result.names?.suggestions?.map((s, i) => (
                <div key={i} className="flex items-start gap-3 bg-muted/20 border border-border/30 rounded-xl p-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{s.name}</p>
                      <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{s.style}</span>
                      <CopyBtn text={s.name} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{s.rationale}</p>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Tab: Promo */}
          {tab === 'promo' && (
            <>
              <p className="text-sm text-muted-foreground">Kompletní plán pro vydání a propagaci alba.</p>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? "Generuji..." : "Vytvořit promo strategii"}
              </Button>
              {result.promo && (() => {
                const p = result.promo;
                return (
                  <div className="space-y-3">
                    {p.singles_recommendation && (
                      <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                        <p className="text-xs font-semibold text-primary mb-1">Doporučené singly</p>
                        <p className="text-sm">{p.singles_recommendation}</p>
                      </div>
                    )}
                    {[
                      { key: 'pre_release', label: '4–6 týdnů před vydáním' },
                      { key: 'release_day', label: 'Den vydání' },
                      { key: 'post_release', label: 'Po vydání' },
                    ].map(({ key, label }) => p[key]?.length > 0 && (
                      <div key={key} className="bg-muted/20 border border-border/30 rounded-xl p-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
                        <ul className="space-y-1.5">
                          {p[key].map((item, i) => (
                            <li key={i} className="text-sm flex gap-2"><span className="text-primary mt-0.5">•</span>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {p.distribution_tip && (
                      <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Distribuce</p>
                        <p className="text-sm">{p.distribution_tip}</p>
                      </div>
                    )}
                    {p.visual_identity && (
                      <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Vizuální identita</p>
                        <p className="text-sm">{p.visual_identity}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}

          {/* Tab: Song */}
          {tab === 'song' && (
            <>
              <p className="text-sm text-muted-foreground">AI napíše novou píseň v stylu tohoto alba.</p>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Upřesni styl nebo téma (volitelné)</label>
                <input
                  value={songStyle}
                  onChange={e => setSongStyle(e.target.value)}
                  placeholder={`styl alba "${album.title}", téma: láska, temná nálada...`}
                  className="w-full px-3 py-2 text-sm bg-muted/30 border border-border/50 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenLine className="w-4 h-4" />}
                {loading ? "Píšu píseň..." : "Napsat píseň"}
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">Používá pokročilý AI model · více kreditů</p>
              {result.song && (
                <div className="bg-muted/20 border border-border/30 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-semibold">{result.song.title}</p>
                    <CopyBtn text={`${result.song.title}\n\n${result.song.lyrics}`} />
                  </div>
                  <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-inter leading-7">{result.song.lyrics}</pre>
                </div>
              )}
            </>
          )}

          {/* Tab: Summary */}
          {tab === 'summary' && (
            <>
              <p className="text-sm text-muted-foreground">Krátký textový souhrn alba pro tiskové zprávy a promo materiály.</p>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                {loading ? "Generuji..." : "Vygenerovat souhrn"}
              </Button>
              {result.summary && (
                <div className="space-y-3">
                  {result.summary.tagline && (
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-start gap-2">
                      <p className="text-sm font-semibold italic">"{result.summary.tagline}"</p>
                      <CopyBtn text={result.summary.tagline} />
                    </div>
                  )}
                  {result.summary.mood_keywords?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {result.summary.mood_keywords.map((k, i) => (
                        <span key={i} className="text-xs bg-muted px-2.5 py-1 rounded-full text-muted-foreground">{k}</span>
                      ))}
                    </div>
                  )}
                  <div className="bg-muted/20 border border-border/30 rounded-xl p-4 flex gap-2">
                    <p className="text-sm text-foreground/80 leading-relaxed flex-1 whitespace-pre-line">{result.summary.summary}</p>
                    <CopyBtn text={result.summary.summary} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Tab: Social descriptions */}
          {tab === 'social' && (
            <>
              <p className="text-sm text-muted-foreground">AI vygeneruje popis každé skladby pro sociální sítě na základě textu a nálady.</p>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Palette className="w-4 h-4" />}
                {loading ? "Generuji..." : "Generovat popisky"}
              </Button>
              {result.social?.track_descriptions?.map((td, i) => (
                <div key={i} className="bg-muted/20 border border-border/30 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-semibold">{td.title}</p>
                    <div className="flex items-center gap-2">
                      {td.mood && <span className="text-[10px] text-primary/70 bg-primary/10 px-2 py-0.5 rounded-full">{td.mood}</span>}
                      <CopyBtn text={td.description} />
                    </div>
                  </div>
                  <p className="text-sm text-foreground/70">{td.description}</p>
                </div>
              ))}
            </>
          )}

          {/* Tab: Visual Style */}
          {tab === 'visual' && (
            <>
              <p className="text-sm text-muted-foreground">Návrh vizuálního stylu pro promo materiály alba na základě nálady a textů.</p>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Palette className="w-4 h-4" />}
                {loading ? "Generuji..." : "Navrhnout vizuální styl"}
              </Button>
              {result.visual && (
                <div className="space-y-3">
                  {result.visual.color_palette?.length > 0 && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Barevná paleta</p>
                      <div className="flex gap-2 flex-wrap">
                        {result.visual.color_palette.map((color, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-full border border-border/30" style={{ backgroundColor: color }} />
                            <span className="text-xs text-muted-foreground font-mono">{color}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.visual.mood_description && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Nálada vizuálů</p>
                      <p className="text-sm">{result.visual.mood_description}</p>
                    </div>
                  )}
                  {result.visual.typography && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Typografie</p>
                      <p className="text-sm">{result.visual.typography}</p>
                    </div>
                  )}
                  {result.visual.photo_tips?.length > 0 && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tipy na fotky</p>
                      <ul className="space-y-1">{result.visual.photo_tips.map((tip, i) => <li key={i} className="text-sm flex gap-2"><span className="text-primary">•</span>{tip}</li>)}</ul>
                    </div>
                  )}
                  {result.visual.video_style && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Video styl</p>
                      <p className="text-sm">{result.visual.video_style}</p>
                    </div>
                  )}
                  {result.visual.references?.length > 0 && (
                    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Reference</p>
                      <div className="flex flex-wrap gap-1.5">{result.visual.references.map((r, i) => <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{r}</span>)}</div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Tab: Cover */}
          {tab === 'cover' && (
            <>
              <p className="text-sm text-muted-foreground">Generuj AI cover art nebo promo vizuály.</p>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Popis stylu (volitelné)</label>
                <input
                  value={coverStyle}
                  onChange={e => setCoverStyle(e.target.value)}
                  placeholder="dark cyberpunk, minimalistický, fotografický, ilustrace..."
                  className="w-full px-3 py-2 text-sm bg-muted/30 border border-border/50 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <Button onClick={handleAction} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
                {loading ? "Generuji vizuál..." : "Generovat cover art"}
              </Button>
              {imageUrl && (
                <div className="space-y-2">
                  <img src={imageUrl} alt="Cover art" className="w-full rounded-xl border border-border/30" />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={handleAction} disabled={loading}>
                      <Wand2 className="w-3.5 h-3.5 mr-1.5" />Znovu
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => { const a = document.createElement('a'); a.href = imageUrl; a.download = `${album.title}-cover.jpg`; a.click(); }}>
                      Stáhnout
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}