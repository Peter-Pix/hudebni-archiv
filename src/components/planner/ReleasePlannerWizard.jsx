import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Check, ArrowLeft, ArrowRight, Calendar as CalendarIcon, Rocket } from "lucide-react";
import { generateReleasePlan, materializePlan } from "@/lib/agents/releasePlanner";
import PlannerStepSetup from "./PlannerStepSetup";
import PlannerStepPreview from "./PlannerStepPreview";
import { cn } from "@/lib/utils";

const STEPS = ["setup", "generating", "preview", "saving", "done"];

export default function ReleasePlannerWizard({ defaultReleaseDate = "", defaultAlbumId = "", defaultTrackId = "", onSavedRedirect }) {
  const [albums, setAlbums] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [voice, setVoice] = useState(null);
  const [loading, setLoading] = useState(true);

  // Setup state
  const [mode, setMode] = useState(defaultTrackId ? "single" : "album");
  const [albumId, setAlbumId] = useState(defaultAlbumId);
  const [trackId, setTrackId] = useState(defaultTrackId);
  const [singles, setSingles] = useState([]);
  const [releaseDate, setReleaseDate] = useState(defaultReleaseDate || todayPlus(56));
  const [weeks, setWeeks] = useState(8);
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState(0);

  // Plan state
  const [step, setStep] = useState("setup");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [saveProgress, setSaveProgress] = useState({ done: 0, total: 0 });
  const [savedCampaignId, setSavedCampaignId] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Album.list("-created_date"),
      base44.entities.Track.list("-created_date"),
      base44.entities.ArtistVoice.list("-created_date", 1),
    ]).then(([a, t, v]) => {
      setAlbums(a);
      setTracks(t);
      setVoice(v[0] || null);
      setLoading(false);
    });
  }, []);

  const selectedAlbum = albums.find(a => a.id === albumId);
  const albumTracks = albumId ? tracks.filter(t => t.album_id === albumId) : [];
  const involvedTracks = mode === "album"
    ? albumTracks
    : tracks.filter(t => t.id === trackId);
  const singleTracks = singles.map(sid => tracks.find(t => t.id === sid)).filter(Boolean);

  const canGenerate = mode === "album"
    ? albumId && releaseDate && weeks > 0
    : trackId && releaseDate && weeks > 0;

  async function generate() {
    setStep("generating");
    setError(null);
    try {
      const rawPlan = await generateReleasePlan({
        album: mode === "album" ? selectedAlbum : null,
        tracks: involvedTracks,
        singles: singleTracks,
        releaseDate,
        weeks,
        goal,
        budget,
        voice,
      });
      if (!rawPlan.posts?.length && !rawPlan.milestones?.length) {
        throw new Error("AI nevrátila plán. Zkus to znovu.");
      }
      const materialized = materializePlan(rawPlan, releaseDate);
      setPlan(materialized);
      setStep("preview");
    } catch (e) {
      setError(e.message);
      setStep("setup");
    }
  }

  async function savePlan() {
    setStep("saving");
    const total = 1 + plan.posts.length + plan.milestones.length;
    setSaveProgress({ done: 0, total });

    // 1) Campaign
    const campaign = await base44.entities.ContentCampaign.create({
      name: mode === "album" ? `Release: ${selectedAlbum?.title}` : `Release: ${involvedTracks[0]?.title}`,
      album_id: mode === "album" ? albumId : "",
      track_id: mode === "single" ? trackId : "",
      release_date: releaseDate,
      duration_weeks: weeks,
      goal,
      status: "planning",
      campaign_data: JSON.stringify({
        summary: plan.summary,
        phases: plan.phases,
        ad_plan: plan.ad_plan,
        budget,
      }),
    });
    setSavedCampaignId(campaign.id);
    setSaveProgress({ done: 1, total });

    // 2) Posts (batched)
    if (plan.posts.length > 0) {
      const postsPayload = plan.posts.map(p => ({
        campaign_id: campaign.id,
        track_id: p.track_index != null ? involvedTracks[p.track_index]?.id || "" : "",
        album_id: mode === "album" ? albumId : "",
        platform: p.platform,
        post_type: p.post_type,
        caption: p.caption,
        hashtags: p.hashtags || [],
        hook: p.hook,
        status: "draft",
        scheduled_date: p.scheduled_date,
      }));
      await base44.entities.ContentPost.bulkCreate(postsPayload);
      setSaveProgress({ done: 1 + plan.posts.length, total });
    }

    // 3) Milestones (batched)
    if (plan.milestones.length > 0) {
      const milestonesPayload = plan.milestones.map(m => ({
        campaign_id: campaign.id,
        title: m.title,
        description: m.description || "",
        category: m.category || "release",
        scheduled_date: m.scheduled_date,
        status: "todo",
        budget: m.budget || 0,
      }));
      await base44.entities.ReleaseMilestone.bulkCreate(milestonesPayload);
      setSaveProgress({ done: total, total });
    }

    setStep("done");
  }

  function reset() {
    setStep("setup");
    setPlan(null);
    setError(null);
    setSavedCampaignId(null);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stepper */}
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider">
        <StepDot active={step === "setup"} done={["generating","preview","saving","done"].includes(step)} label="1. Setup" />
        <div className="h-px flex-1 bg-border/40" />
        <StepDot active={step === "preview" || step === "generating"} done={["saving","done"].includes(step)} label="2. AI plán" />
        <div className="h-px flex-1 bg-border/40" />
        <StepDot active={step === "saving" || step === "done"} done={step === "done"} label="3. Uložit" />
      </div>

      {/* Error */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Setup */}
      {step === "setup" && (
        <>
          <PlannerStepSetup
            mode={mode} setMode={setMode}
            albums={albums} tracks={tracks}
            albumId={albumId} setAlbumId={setAlbumId}
            trackId={trackId} setTrackId={setTrackId}
            singles={singles} setSingles={setSingles}
            releaseDate={releaseDate} setReleaseDate={setReleaseDate}
            weeks={weeks} setWeeks={setWeeks}
            goal={goal} setGoal={setGoal}
            budget={budget} setBudget={setBudget}
          />
          <div className="flex justify-end pt-2 border-t border-border/30">
            <Button onClick={generate} disabled={!canGenerate} className="gap-1.5">
              <Sparkles className="w-4 h-4" />
              Vygenerovat plán
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </>
      )}

      {/* Generating */}
      {step === "generating" && (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <div className="text-center">
            <p className="text-sm font-medium">AI plánuje kampaň...</p>
            <p className="text-xs text-muted-foreground mt-1">{weeks} týdnů · {mode === "album" ? `${albumTracks.length} skladeb` : "1 singl"}</p>
          </div>
        </div>
      )}

      {/* Preview */}
      {step === "preview" && plan && (
        <>
          <PlannerStepPreview plan={plan} tracks={involvedTracks} />
          <div className="flex justify-between pt-3 border-t border-border/30">
            <Button variant="ghost" onClick={reset} className="gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />Upravit setup
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={generate} className="gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />Přegenerovat
              </Button>
              <Button onClick={savePlan} className="gap-1.5">
                <Check className="w-4 h-4" />Uložit kampaň
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Saving */}
      {step === "saving" && (
        <div className="py-12 space-y-3">
          <div className="flex items-center gap-2 justify-center text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Ukládám kampaň... <span className="tabular-nums text-muted-foreground">{saveProgress.done}/{saveProgress.total}</span>
          </div>
          <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden max-w-sm mx-auto">
            <div className="h-full bg-primary transition-all" style={{ width: `${(saveProgress.done / Math.max(saveProgress.total, 1)) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Done */}
      {step === "done" && (
        <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center">
            <Rocket className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-base font-semibold">Kampaň naplánována 🎯</p>
            <p className="text-xs text-muted-foreground mt-1">
              {plan.posts.length} postů + {plan.milestones.length} milníků uloženo
            </p>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={reset} className="gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />Naplánovat další
            </Button>
            {onSavedRedirect && (
              <Button onClick={() => onSavedRedirect(savedCampaignId)} className="gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5" />Zobrazit v kalendáři
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StepDot({ active, done, label }) {
  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2 py-1 rounded-md",
      active && "text-primary",
      done && "text-emerald-700",
      !active && !done && "text-muted-foreground"
    )}>
      <span className={cn(
        "w-1.5 h-1.5 rounded-full",
        active && "bg-primary animate-pulse",
        done && "bg-emerald-400",
        !active && !done && "bg-muted-foreground/40"
      )} />
      {label}
    </div>
  );
}

function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}