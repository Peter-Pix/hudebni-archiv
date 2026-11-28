import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Sparkles, Loader2, Save, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeArtistVoice, analyzeTrackBriefs } from "@/lib/agents/socialAgents";
import ArtistVoiceFields from "./ArtistVoiceFields";

const EMPTY = { summary: "", themes: [], tone: "", signature_phrases: [], attitude: "", visual_style: "", avoid: "" };
const FIELDS = Object.keys(EMPTY);
const CHUNK = 3;

// Z formuláře bere jen pole charakteru, ne technické údaje záznamu.
function pickFields(src = {}) {
  return FIELDS.reduce((acc, key) => {
    acc[key] = src[key] ?? EMPTY[key];
    return acc;
  }, {});
}

export default function ArtistVoicePanel() {
  const [voice, setVoice] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [tracks, setTracks] = useState([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    base44.entities.ArtistVoice.list("-created_date", 1).then(items => {
      if (items[0]) {
        setVoice(items[0]);
        setForm(pickFields(items[0]));
      }
    });
    base44.entities.Track.list("-created_date", 200).then(setTracks);
  }, []);

  const withLyrics = tracks.filter(t => (t.lyrics || "").trim());

  async function analyze() {
    setRunning(true);
    setSaved(false);
    const briefs = [];

    try {
      for (let i = 0; i < withLyrics.length; i += CHUNK) {
        const chunk = withLyrics.slice(i, i + CHUNK);
        setProgress(`Čtu texty ${i + 1}–${i + chunk.length} z ${withLyrics.length}`);
        const result = await analyzeTrackBriefs(chunk);
        const pairs = result.slice(0, chunk.length).map((b, idx) => ({
          ...b,
          id: chunk[idx].id,
          title: chunk[idx].title,
        }));
        if (pairs.length) {
          await base44.entities.Track.bulkUpdate(
            pairs.map(p => ({ id: p.id, ai_brief: JSON.stringify(p) }))
          );
        }
        briefs.push(...pairs);
      }

      if (!briefs.length) {
        setProgress("Nenašel jsem texty k analýze");
        return;
      }

      setProgress("Sestavuji charakter umělce…");
      const result = await analyzeArtistVoice(briefs);
      if (result) {
        const payload = { ...pickFields(result), tracks_analyzed: briefs.length };
        const stored = voice
          ? await base44.entities.ArtistVoice.update(voice.id, payload)
          : await base44.entities.ArtistVoice.create(payload);
        setVoice(stored);
        setForm(pickFields(payload));
      }
      setProgress("");
    } finally {
      setRunning(false);
    }
  }

  async function save() {
    setSaved(false);
    const payload = { ...pickFields(form), tracks_analyzed: voice?.tracks_analyzed || 0 };
    const stored = voice
      ? await base44.entities.ArtistVoice.update(voice.id, payload)
      : await base44.entities.ArtistVoice.create(payload);
    setVoice(stored);
    setSaved(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-muted-foreground max-w-[52ch] leading-relaxed">
            Charakter se čte z textů všech skladeb. Z něj vychází popisky, hooky i videokoncepty, aby obsah zněl jako umělec, ne jako reklama.
          </p>
          <p className="text-xs text-muted-foreground/70 mt-2">
            {voice?.tracks_analyzed
              ? `Analyzováno z ${voice.tracks_analyzed} skladeb · ${withLyrics.length} skladeb s textem`
              : `${withLyrics.length} skladeb s textem`}
          </p>
        </div>
        <Button onClick={analyze} disabled={running || !withLyrics.length} className="gap-1.5">
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {running ? "Analyzuji…" : voice ? "Přeanalyzovat" : "Analyzovat katalog"}
        </Button>
      </div>

      {progress && <p className="text-xs text-primary">{progress}</p>}

      <div className="bg-card/40 border border-border/50 rounded-xl p-4">
        <ArtistVoiceFields form={form} setForm={setForm} />
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={!form.summary?.trim()} variant="outline" className="gap-1.5">
          {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          {saved ? "Uloženo" : "Uložit charakter"}
        </Button>
        <span className="text-xs text-muted-foreground">Úpravy platí pro všechno, co se vygeneruje dál.</span>
      </div>
    </div>
  );
}