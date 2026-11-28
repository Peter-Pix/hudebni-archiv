import { useState } from "react";
import { Sparkles, Copy, Check, Loader2, Music2, Wand2, LayoutList, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import {
  formatForSpotify,
  polishLyrics,
  proposeStructureRewrite,
  applyStructureRewrite,
  buildCompletionPlan,
} from "@/lib/agents/trackToolAgents";

export default function TrackAITool({ track, onUpdated }) {
  const [tab, setTab] = useState("spotify");
  const [data, setData] = useState(() => {
    try { return track.ai_tool_data ? JSON.parse(track.ai_tool_data) : {}; } catch { return {}; }
  });

  async function persist(patch) {
    const merged = { ...data, ...patch };
    setData(merged);
    await base44.entities.Track.update(track.id, { ai_tool_data: JSON.stringify(merged) });
  }

  if (!track.lyrics) {
    return (
      <div className="bg-card/40 border border-border/50 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="text-base font-medium">AI Asistent skladby</h3>
        </div>
        <p className="text-xs text-muted-foreground">Nejdřív přidej text písně — pak ti pomůžu s formátem, doladěním, strukturou a plánem dokončení.</p>
      </div>
    );
  }

  let rating = null;
  try { rating = track.lyrics_notes ? JSON.parse(track.lyrics_notes) : null; } catch { rating = null; }

  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="text-base font-medium">AI Asistent skladby</h3>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto">
          <TabsTrigger value="spotify" className="text-xs gap-1.5">
            <Music2 className="w-3 h-3" />Spotify
          </TabsTrigger>
          <TabsTrigger value="polish" className="text-xs gap-1.5">
            <Wand2 className="w-3 h-3" />Doladit
          </TabsTrigger>
          <TabsTrigger value="structure" className="text-xs gap-1.5">
            <LayoutList className="w-3 h-3" />Struktura
          </TabsTrigger>
          <TabsTrigger value="plan" className="text-xs gap-1.5">
            <Target className="w-3 h-3" />Plán
          </TabsTrigger>
        </TabsList>

        <TabsContent value="spotify" className="mt-4">
          <SpotifyTab track={track} saved={data.spotify} onSave={v => persist({ spotify: v })} onUpdated={onUpdated} />
        </TabsContent>
        <TabsContent value="polish" className="mt-4">
          <PolishTab track={track} rating={rating} saved={data.polish} onSave={v => persist({ polish: v })} onUpdated={onUpdated} />
        </TabsContent>
        <TabsContent value="structure" className="mt-4">
          <StructureTab track={track} savedProposal={data.structure_proposal} savedApplied={data.structure_applied} onSave={persist} onUpdated={onUpdated} />
        </TabsContent>
        <TabsContent value="plan" className="mt-4">
          <PlanTab track={track} rating={rating} saved={data.plan} onSave={v => persist({ plan: v })} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------------- Spotify Format ---------------- */
function SpotifyTab({ track, saved, onSave, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(saved || null);
  const [copied, setCopied] = useState(false);

  async function run() {
    setLoading(true);
    const out = await formatForSpotify(track.lyrics);
    setResult(out);
    await onSave(out);
    setLoading(false);
  }

  async function copy() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function saveAsV2() {
    await base44.entities.Track.update(track.id, { lyrics_v2: result });
    onUpdated?.();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Vyčistím text pro Spotify Lyrics — sekce v angličtině, bez produkčních poznámek, konzistentní formátování.
      </p>
      <Button size="sm" onClick={run} disabled={loading} className="gap-1.5">
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Music2 className="w-3.5 h-3.5" />}
        {result ? "Vygenerovat znovu" : "Připravit pro Spotify"}
      </Button>
      {result && (
        <>
          <pre className="bg-background/60 border border-border/40 rounded-lg p-3 text-xs whitespace-pre-wrap font-mono max-h-80 overflow-y-auto">
            {result}
          </pre>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={copy} className="gap-1.5">
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? "Zkopírováno" : "Kopírovat"}
            </Button>
            <Button size="sm" variant="outline" onClick={saveAsV2} className="gap-1.5">
              Uložit jako verzi 2
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Polish ---------------- */
function PolishTab({ track, rating, saved, onSave, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(saved || null);
  const [saving, setSaving] = useState(false);

  async function run() {
    setLoading(true);
    const out = await polishLyrics(track.lyrics, rating?.weaknesses || []);
    setResult(out);
    await onSave(out);
    setLoading(false);
  }

  async function applyAsV2() {
    setSaving(true);
    await base44.entities.Track.update(track.id, { lyrics_v2: result });
    setSaving(false);
    onUpdated?.();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Doladím překlepy, slabé výplně a neohrabané rýmy. {rating?.weaknesses?.length ? "Zaměřím se na zjištěné slabiny." : ""}
      </p>
      {rating?.weaknesses?.length > 0 && (
        <div className="text-[11px] text-muted-foreground bg-background/40 rounded-md p-2 border border-border/30">
          <span className="font-medium text-foreground/80">Slabiny z hodnocení: </span>
          {rating.weaknesses.join(" · ")}
        </div>
      )}
      <Button size="sm" onClick={run} disabled={loading} className="gap-1.5">
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
        {result ? "Doladit znovu" : "Doladit text"}
      </Button>
      {result && (
        <>
          <DiffPreview original={track.lyrics} updated={result} />
          <div className="flex gap-2">
            <Button size="sm" onClick={applyAsV2} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              Uložit jako verzi 2
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Structure ---------------- */
function StructureTab({ track, savedProposal, savedApplied, onSave, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [proposal, setProposal] = useState(savedProposal || null);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(savedApplied || null);

  async function propose() {
    setLoading(true);
    setApplied(null);
    const out = await proposeStructureRewrite(track.lyrics, track.title);
    setProposal(out);
    await onSave({ structure_proposal: out, structure_applied: null });
    setLoading(false);
  }

  async function confirmApply() {
    setApplying(true);
    const rewritten = await applyStructureRewrite(track.lyrics, proposal.proposed_changes, track.title);
    setApplied(rewritten);
    await base44.entities.Track.update(track.id, { lyrics_v2: rewritten });
    await onSave({ structure_applied: rewritten });
    setApplying(false);
    onUpdated?.();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Analyzuji strukturu (pořadí sekcí, refrény, bridge) a navrhnu změny. Po potvrzení uložím jako verzi 2.
      </p>
      <Button size="sm" onClick={propose} disabled={loading} className="gap-1.5">
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LayoutList className="w-3.5 h-3.5" />}
        {proposal ? "Navrhnout znovu" : "Analyzovat strukturu"}
      </Button>

      {proposal && !applied && (
        <div className="space-y-3 bg-background/40 border border-border/30 rounded-lg p-3">
          {proposal.current_structure && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Aktuálně</p>
              <p className="text-xs">{proposal.current_structure}</p>
            </div>
          )}
          {proposal.issues?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Problémy</p>
              <ul className="space-y-1">
                {proposal.issues.map((it, i) => (
                  <li key={i} className="text-xs text-foreground/80 border-l-2 border-red-400/40 pl-2">{it}</li>
                ))}
              </ul>
            </div>
          )}
          {proposal.proposed_changes?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Navržené změny</p>
              <ul className="space-y-1">
                {proposal.proposed_changes.map((c, i) => (
                  <li key={i} className="text-xs text-foreground/90 border-l-2 border-primary/50 pl-2">{c}</li>
                ))}
              </ul>
            </div>
          )}
          {proposal.summary && (
            <p className="text-[11px] text-muted-foreground italic">{proposal.summary}</p>
          )}
          <div className="pt-1">
            <Button size="sm" onClick={confirmApply} disabled={applying} className="gap-1.5">
              {applying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              Potvrdit a vytvořit verzi 2
            </Button>
          </div>
        </div>
      )}

      {applied && (
        <div className="space-y-2">
          <p className="text-xs text-emerald-400 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            Uloženo jako verze 2
          </p>
          <pre className="bg-background/60 border border-border/40 rounded-lg p-3 text-xs whitespace-pre-wrap font-mono max-h-80 overflow-y-auto">
            {applied}
          </pre>
        </div>
      )}
    </div>
  );
}

/* ---------------- Completion Plan ---------------- */
function PlanTab({ track, rating, saved, onSave }) {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(saved || null);

  async function run() {
    setLoading(true);
    const out = await buildCompletionPlan({
      lyrics: track.lyrics,
      title: track.title,
      score: track.lyrics_score,
      breakdown: rating?.breakdown,
      weaknesses: rating?.weaknesses,
      strengths: rating?.strengths,
      lyricsStatus: track.lyrics_status,
    });
    setPlan(out);
    await onSave(out);
    setLoading(false);
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {rating
          ? `Použiju hodnocení (${track.lyrics_score ?? '—'}/100) a navrhnu nejrychlejší a nejlepší cestu k dokončení.`
          : "Tip: nejdřív si nech text ohodnotit — plán bude přesnější."}
      </p>
      <Button size="sm" onClick={run} disabled={loading} className="gap-1.5">
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
        {plan ? "Přepočítat plán" : "Vygenerovat plán"}
      </Button>

      {plan && (
        <div className="space-y-3 bg-background/40 border border-border/30 rounded-lg p-3">
          {plan.assessment && (
            <p className="text-xs text-foreground/90">{plan.assessment}</p>
          )}
          <div className="grid sm:grid-cols-2 gap-2">
            {plan.fastest_path && (
              <PathCard label="Nejrychleji" text={plan.fastest_path} tone="amber" />
            )}
            {plan.best_path && (
              <PathCard label="Nejlépe" text={plan.best_path} tone="emerald" />
            )}
          </div>
          {plan.steps?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Kroky</p>
              <ol className="space-y-2">
                {plan.steps.map((s, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      {s.order ?? i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">{s.title}</p>
                      <p className="text-[11px] text-muted-foreground">{s.action}</p>
                      <div className="flex gap-1 mt-1">
                        {s.effort && <Tag label={`úsilí: ${s.effort}`} />}
                        {s.impact && <Tag label={`dopad: ${s.impact}`} />}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {plan.ready_for_release_when && (
            <div className="border-t border-border/30 pt-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Release-ready když</p>
              <p className="text-xs text-foreground/90">{plan.ready_for_release_when}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PathCard({ label, text, tone }) {
  const toneCls = tone === "amber"
    ? "border-amber-400/30 bg-amber-400/5"
    : "border-emerald-400/30 bg-emerald-400/5";
  return (
    <div className={cn("rounded-md border p-2.5", toneCls)}>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <p className="text-xs text-foreground/90 leading-relaxed">{text}</p>
    </div>
  );
}

function Tag({ label }) {
  return <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground uppercase tracking-wider">{label}</span>;
}

function DiffPreview({ original, updated }) {
  return (
    <div className="grid sm:grid-cols-2 gap-2">
      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Původní</p>
        <pre className="bg-background/40 border border-border/30 rounded-md p-2 text-[11px] whitespace-pre-wrap font-mono max-h-60 overflow-y-auto">
          {original}
        </pre>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Doladěné</p>
        <pre className="bg-primary/5 border border-primary/30 rounded-md p-2 text-[11px] whitespace-pre-wrap font-mono max-h-60 overflow-y-auto">
          {updated}
        </pre>
      </div>
    </div>
  );
}