import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Sparkles, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import CampaignTimeline from "./CampaignTimeline";
import SaveAsTemplate from "./SaveAsTemplate";
import { planCampaign } from "@/lib/agents/socialAgents";

export default function CampaignCreator({ onSaved, onCancel }) {
  const [name, setName] = useState("");
  const [sourceType, setSourceType] = useState("track");
  const [refId, setRefId] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [weeks, setWeeks] = useState(4);
  const [goal, setGoal] = useState("");
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState("none");

  useEffect(() => {
    base44.entities.Track.list("-created_date", 200).then(setTracks);
    base44.entities.Album.list("-created_date", 100).then(setAlbums);
    base44.entities.CampaignTemplate.list("-created_date").then(setTemplates).catch(() => setTemplates([]));
  }, []);

  const sourceTitle =
    sourceType === "track" ? tracks.find(t => t.id === refId)?.title :
    albums.find(a => a.id === refId)?.title;

  function applyTemplate(id) {
    setTemplateId(id);
    if (id === "none") return;
    const t = templates.find(x => x.id === id);
    if (!t) return;
    setWeeks(t.duration_weeks || 4);
    setGoal(t.goal || "");
    let parsed = null;
    try { parsed = JSON.parse(t.campaign_data || "null"); } catch { parsed = null; }
    if (parsed) {
      setPlan(parsed);
      if (!name && parsed.campaign_name) setName(parsed.campaign_name);
    }
  }

  async function generate() {
    if (!sourceTitle || !releaseDate || !goal) return;
    setLoading(true);
    const result = await planCampaign(sourceTitle, releaseDate, weeks, goal);
    setPlan(result);
    if (!name && result.campaign_name) setName(result.campaign_name);
    setLoading(false);
  }

  async function save() {
    if (!plan || !name) return;
    setSaving(true);
    const created = await base44.entities.ContentCampaign.create({
      name,
      track_id: sourceType === "track" ? refId : null,
      album_id: sourceType === "album" ? refId : null,
      release_date: releaseDate,
      duration_weeks: weeks,
      goal,
      campaign_data: JSON.stringify(plan),
      status: "planning"
    });
    setSaving(false);
    onSaved(created);
  }

  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Nová kampaň</h3>
        <button onClick={onCancel} className="text-xs text-muted-foreground hover:text-foreground">Zrušit</button>
      </div>

      {templates.length > 0 && (
        <div>
          <Label className="text-xs text-muted-foreground">Začít ze šablony</Label>
          <Select value={templateId} onValueChange={applyTemplate}>
            <SelectTrigger className="mt-1.5 bg-card/30 border-border/50">
              <SelectValue placeholder="Prázdná kampaň" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Prázdná kampaň (od nuly)</SelectItem>
              {templates.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div>
        <Label className="text-xs text-muted-foreground">Název kampaně</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="Nazev kampane..." className="mt-1.5 bg-card/30 border-border/50" />
      </div>

      <div>
        <Label className="text-xs text-muted-foreground">Zdroj</Label>
        <div className="flex gap-2 mt-1.5 mb-2">
          {["track", "album"].map(t => (
            <button
              key={t}
              onClick={() => { setSourceType(t); setRefId(""); }}
              className={`text-xs px-3 py-1.5 rounded-full border ${sourceType === t ? "bg-primary/20 border-primary/40 text-primary" : "bg-card/30 border-border/50 text-muted-foreground"}`}
            >
              {t === "track" ? "Skladba" : "Album"}
            </button>
          ))}
        </div>
        <Select value={refId} onValueChange={setRefId}>
          <SelectTrigger className="bg-card/30 border-border/50">
            <SelectValue placeholder={`Vyberte ${sourceType === "track" ? "skladbu" : "album"}...`} />
          </SelectTrigger>
          <SelectContent>
            {(sourceType === "track" ? tracks : albums).map(x => (
              <SelectItem key={x.id} value={x.id}>{x.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label className="text-xs text-muted-foreground">Datum vydání</Label>
          <Input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Délka kampaně: {weeks} {weeks === 1 ? "týden" : weeks < 5 ? "týdny" : "týdnů"}</Label>
          <div className="mt-3">
            <Slider value={[weeks]} onValueChange={v => setWeeks(v[0])} min={2} max={8} step={2} />
          </div>
        </div>
      </div>

      <div>
        <Label className="text-xs text-muted-foreground">Cíl kampaně</Label>
        <Textarea value={goal} onChange={e => setGoal(e.target.value)} placeholder="např. maximalizovat stream při vydání..." className="mt-1.5 bg-card/30 border-border/50" />
      </div>

      <Button onClick={generate} disabled={loading || !sourceTitle || !releaseDate || !goal} className="w-full gap-2">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        Vygenerovat plán kampaně
      </Button>

      {plan && (
        <div className="space-y-4 pt-2 border-t border-border/30">
          <CampaignTimeline plan={plan} />
          <Button onClick={save} disabled={saving || !name} className="w-full gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Uložit kampaň
          </Button>
          <SaveAsTemplate
            durationWeeks={weeks}
            goal={goal}
            plan={plan}
            defaultName={plan.campaign_name || ""}
            onSaved={(t) => setTemplates(prev => [t, ...prev])}
          />
        </div>
      )}
    </div>
  );
}