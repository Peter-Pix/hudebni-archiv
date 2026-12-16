import { useEffect, useState } from "react";
import { Sparkles, Loader2, Save, RefreshCw, Check, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import SourceSelector from "./SourceSelector";
import HookPicker from "./HookPicker";
import PostSettings from "./PostSettings";
import PostPreviewCard from "./PostPreviewCard";
import VideoConceptCard from "./VideoConceptCard";
import { analyzeSongContext, generateCaption, generateVideoConcept } from "@/lib/agents/socialAgents";
import VisualGenerator from "./VisualGenerator";
import SongBriefCard from "./SongBriefCard";
import SchedulePostDialog from "./SchedulePostDialog";

function parseBrief(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function PostGeneratorTab({ preselectTrackId }) {
  const [source, setSource] = useState({ type: "track", refId: null, title: "", lyrics: "" });
  const [hook, setHook] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [postType, setPostType] = useState("foto");

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [videoConcept, setVideoConcept] = useState(null);
  const [saved, setSaved] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [songBrief, setSongBrief] = useState(null);
  const [voice, setVoice] = useState(null);

  const showVideo = postType === "video_15s" || postType === "reel";
  const canGenerate = hook && source.type;

  useEffect(() => {
    base44.entities.ArtistVoice.list("-created_date", 1).then(items => setVoice(items[0] || null));
  }, []);

  useEffect(() => {
    setSongBrief(parseBrief(source.ai_brief));
  }, [source.refId, source.type, source.lyrics]);

  async function runGenerate() {
    setGenerating(true);
    setSaved(false);

    const lyrics = source.lyrics || "";
    let brief = songBrief;
    if (!brief && lyrics.trim()) {
      brief = await analyzeSongContext(lyrics, source.title || "Skladba");
      setSongBrief(brief);
      if (brief && source.type === "track" && source.refId) {
        await base44.entities.Track.update(source.refId, { ai_brief: JSON.stringify(brief) });
      }
    }

    const context = {
      title: source.title || "Skladba",
      lyrics,
      brief,
      voice,
      bpm: source.bpm,
      genre: source.genre || [],
    };

    const tasks = [generateCaption(hook, platform, postType, context)];
    if (showVideo) tasks.push(generateVideoConcept(hook, source.title || "Skladba", context));
    const [captionRes, videoRes] = await Promise.all(tasks);
    setResult(captionRes);
    setVideoConcept(videoRes || null);
    setGenerating(false);
  }

  async function saveDraft() {
    if (!result) return;
    await base44.entities.ContentPost.create({
      track_id: source.type === "track" ? source.refId : null,
      album_id: source.type === "album" ? source.refId : null,
      platform,
      post_type: postType,
      caption: result.caption,
      hashtags: result.hashtags || [],
      hook,
      video_concept: videoConcept ? JSON.stringify(videoConcept) : null,
      status: "draft"
    });
    setSaved(true);
  }

  function setCaption(c) { setResult({ ...result, caption: c }); }
  function setHashtags(h) { setResult({ ...result, hashtags: h }); }

  return (
    <div className="space-y-6">
      <Step n={1} title="Zdroj">
        <SourceSelector value={source} onChange={setSource} preselectTrackId={preselectTrackId} />
        {!voice && (
          <p className="text-xs text-muted-foreground/70 mt-3">
            Charakter umělce ještě není analyzovaný. Udělej to v záložce Umělec a obsah bude znít jako ty.
          </p>
        )}
      </Step>

      {source.lyrics && (
        <Step n={2} title="Hook">
          <HookPicker source={source} hook={hook} setHook={setHook} />
        </Step>
      )}

      {hook && (
        <Step n={3} title="Nastavení">
          <PostSettings platform={platform} setPlatform={setPlatform} postType={postType} setPostType={setPostType} />
        </Step>
      )}

      {hook && (
        <div className="pt-2">
          <Button
            onClick={runGenerate}
            disabled={!canGenerate || generating}
            className="w-full gap-2 h-11"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="animate-pulse">Generuji obsah...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generovat post
              </>
            )}
          </Button>
        </div>
      )}

      {songBrief && <SongBriefCard brief={songBrief} />}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PostPreviewCard
              platform={platform}
              caption={result.caption || ""}
              setCaption={setCaption}
              hashtags={result.hashtags || []}
              setHashtags={setHashtags}
              callToAction={result.callToAction}
            />
            {showVideo && <VideoConceptCard concept={videoConcept} />}
          </div>

          <VisualGenerator
            hook={hook}
            trackTitle={source.title || "Skladba"}
            emotion={songBrief?.emotion || ""}
            postType={postType}
          />

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setScheduling(true)} className="gap-1.5">
              <CalendarPlus className="w-3.5 h-3.5" />
              Naplánovat
            </Button>
            <Button variant="outline" onClick={saveDraft} disabled={saved} className="gap-1.5">
              {saved ? <><Check className="w-3.5 h-3.5" /> Uloženo</> : <><Save className="w-3.5 h-3.5" /> Uložit jako draft</>}
            </Button>
            <Button variant="ghost" onClick={runGenerate} disabled={generating} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Generovat znovu
            </Button>
          </div>
        </div>
      )}

      {scheduling && result && (
        <SchedulePostDialog
          title={source.title || "Skladba"}
          draft={{
            track_id: source.type === "track" ? source.refId : null,
            album_id: source.type === "album" ? source.refId : null,
            platform,
            post_type: postType,
            caption: result.caption,
            hashtags: result.hashtags || [],
            hook,
            video_concept: videoConcept ? JSON.stringify(videoConcept) : null,
          }}
          onClose={() => setScheduling(false)}
          onSaved={() => setScheduling(false)}
        />
      )}
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center">{n}</span>
        <h3 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}