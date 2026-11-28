import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Save, Loader2, PanelRightClose, PanelRightOpen, Check, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseSections, sectionsToText, relabelSections } from "@/utils/sectionParser";
import SectionList from "@/components/studio/SectionList";
import SectionEditor from "@/components/studio/SectionEditor";
import AIAssistantPanel from "@/components/studio/AIAssistantPanel";
import Advisor from "@/components/Advisor.jsx";
import UndoButton from "@/components/ai/UndoButton";
import TrackPickerModal from "@/components/studio/TrackPickerModal";
import TemplatePicker from "@/components/studio/TemplatePicker";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { useHistory } from "@/hooks/useHistory";
import { recordRecent } from "@/lib/recentTracks.js";
import { cn } from "@/lib/utils";

export default function LyricStudio() {
  const { trackId } = useParams();
  const navigate = useNavigate();
  const isNew = !trackId || trackId === "new";

  const [track, setTrack] = useState(null);
  const [title, setTitle] = useState("");
  const [sections, setSections] = useState([{ type: "Sloka", label: "Sloka 1", text: "" }]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(true);
  const [selection, setSelection] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmPick, setConfirmPick] = useState(null);
  const [pendingTemplate, setPendingTemplate] = useState(null);
  const history = useHistory(30);

  // Load track (resets state when switching between songs)
  useEffect(() => {
    setUnsavedChanges(false);
    setSelection(null);
    history.clear();
    if (isNew) {
      setTrack(null);
      setTitle("Nový text");
      setSections([{ type: "Sloka", label: "Sloka 1", text: "" }]);
      setActiveIndex(0);
      return;
    }
    setLoading(true);
    (async () => {
      const tracks = await base44.entities.Track.filter({ id: trackId });
      if (tracks.length > 0) {
        const t = tracks[0];
        setTrack(t);
        setTitle(t.title);
        setSections(parseSections(t.lyrics || ""));
        setActiveIndex(0);
        recordRecent(t.id, t.title, "track");
      } else {
        setTrack(null);
        setTitle("");
        setSections([{ type: "Sloka", label: "Sloka 1", text: "" }]);
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId, isNew]);

  const activeSection = sections[activeIndex] || sections[0];

  // Lightweight context for inline verse completion (title + other sections)
  const aiContext = useMemo(() => {
    const others = sections.filter((_, i) => i !== activeIndex).map(s => s.text).filter(Boolean).join("\n");
    return [title, others].filter(Boolean).join("\n").slice(0, 400);
  }, [sections, activeIndex, title]);

  function snapshot(label) {
    history.push({ sections, activeIndex }, label);
  }

  function markChanged() {
    setUnsavedChanges(true);
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    setSections(prev.value.sections);
    setActiveIndex(Math.min(prev.value.activeIndex, prev.value.sections.length - 1));
    setSelection(null);
    markChanged();
  }

  function updateSectionText(text) {
    setSections(prev => {
      const next = [...prev];
      next[activeIndex] = { ...next[activeIndex], text };
      return next;
    });
    markChanged();
  }

  // Variants/AI applied to whole active section
  function applyAIToSection(text) {
    snapshot(`úprava: ${activeSection.label}`);
    updateSectionText(text);
    setSelection(null);
  }

  // Replace just the current selection range in active section
  function replaceSelection(newText) {
    if (!selection) return;
    snapshot(`náhrada: "${selection.text.slice(0, 20)}…"`);
    const t = activeSection.text;
    const updated = t.slice(0, selection.start) + newText + t.slice(selection.end);
    setSections(prev => {
      const next = [...prev];
      next[activeIndex] = { ...next[activeIndex], text: updated };
      return next;
    });
    markChanged();
    setSelection(null);
  }

  function updateSectionType(newType) {
    snapshot("změna typu sekce");
    setSections(prev => {
      const next = [...prev];
      next[activeIndex] = { ...next[activeIndex], type: newType };
      return relabelSections(next);
    });
    markChanged();
  }

  function addSection(type) {
    snapshot("přidání sekce");
    setSections(prev => {
      const next = [...prev, { type, label: type, text: "" }];
      const relabeled = relabelSections(next);
      setActiveIndex(relabeled.length - 1);
      return relabeled;
    });
    markChanged();
  }

  function deleteSection(index) {
    snapshot(`smazání: ${sections[index]?.label || "sekce"}`);
    setSections(prev => {
      const next = prev.filter((_, i) => i !== index);
      const cleaned = next.length === 0 ? [{ type: "Sloka", label: "Sloka 1", text: "" }] : relabelSections(next);
      setActiveIndex(Math.min(activeIndex, cleaned.length - 1));
      return cleaned;
    });
    markChanged();
  }

  function reorderSections(from, to) {
    snapshot("přesun sekce");
    setSections(prev => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      const relabeled = relabelSections(next);
      if (activeIndex === from) setActiveIndex(to);
      else if (from < activeIndex && to >= activeIndex) setActiveIndex(activeIndex - 1);
      else if (from > activeIndex && to <= activeIndex) setActiveIndex(activeIndex + 1);
      return relabeled;
    });
    markChanged();
  }

  function applyAllSections(newSections) {
    snapshot("formátování celého textu");
    setSections(newSections);
    markChanged();
  }

  function applyTemplate(template) {
    const hasText = sections.some(s => s.text.trim().length > 0);
    if (hasText) {
      setPendingTemplate(template);
    } else {
      doApplyTemplate(template);
    }
  }

  function doApplyTemplate(template) {
    snapshot(`šablona: ${template.name}`);
    const built = relabelSections(template.sections.map(type => ({ type, label: type, text: "" })));
    setSections(built);
    setActiveIndex(0);
    setSelection(null);
    markChanged();
  }

  function openPicker() {
    setPickerOpen(true);
  }

  function handlePick(t) {
    setPickerOpen(false);
    if (t.id === track?.id) return;
    if (unsavedChanges) {
      setConfirmPick(t);
    } else {
      navigate(`/lyric-studio/${t.id}`);
    }
  }

  function confirmSwitch() {
    const t = confirmPick;
    setConfirmPick(null);
    if (t) navigate(`/lyric-studio/${t.id}`);
  }

  async function handleSave() {
    if (!title.trim()) return;
    setSaving(true);
    const lyricsText = sectionsToText(sections);
    try {
      if (isNew) {
        const created = await base44.entities.Track.create({
          title: title.trim(),
          lyrics: lyricsText,
          release_type: "single"
        });
        setLastSaved(new Date());
        setUnsavedChanges(false);
        navigate(`/lyric-studio/${created.id}`, { replace: true });
      } else {
        await base44.entities.Track.update(track.id, {
          title: title.trim(),
          lyrics: lyricsText
        });
        setLastSaved(new Date());
        setUnsavedChanges(false);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const savedAgo = lastSaved
    ? `Uloženo ${lastSaved.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`
    : null;

  return (
    <div className="min-h-screen bg-background relative">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-background/95 border-b border-border/40 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            aria-label="Zpět"
            className="w-8 h-8 -ml-1 shrink-0 rounded-[10px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </button>

          <div className="flex-1 min-w-0">
            <Input
              value={title}
              onChange={(e) => { setTitle(e.target.value); markChanged(); }}
              placeholder="Název skladby"
              className="h-8 text-[15px] font-semibold bg-transparent border-transparent hover:border-border/40 focus:border-border/40 focus-visible:ring-0 px-1 -ml-1"
            />
            {(unsavedChanges || savedAgo) && (
              <p className="text-[10px] text-muted-foreground px-1 -mt-0.5 truncate">
                {unsavedChanges
                  ? <span className="text-amber-700">● Neuložené změny</span>
                  : <span className="text-emerald-700/80 flex items-center gap-1"><Check className="w-2.5 h-2.5" />{savedAgo}</span>
                }
              </p>
            )}
          </div>

          <button
            onClick={openPicker}
            className="w-8 h-8 shrink-0 rounded-[10px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
            title="Načíst z katalogu"
            aria-label="Načíst z katalogu"
          >
            <Music className="w-[18px] h-[18px]" />
          </button>

          <UndoButton
            onUndo={undo}
            lastLabel={history.last?.label}
            disabled={history.count === 0}
            compact
          />

          <button
            onClick={() => setAssistantOpen(v => !v)}
            className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-md hover:bg-muted/40"
          >
            {assistantOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            <span className="hidden lg:inline">AI</span>
          </button>

          <Button size="sm" onClick={handleSave} disabled={saving || !title.trim()} className="h-8 px-2.5 sm:px-3.5 text-xs shrink-0">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Save className="w-3.5 h-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Uložit</span></>}
          </Button>
        </div>
      </div>

      <Advisor context={`Textové studio, sekce: ${activeSection?.type || '-'}, text: ${(activeSection?.text || '').slice(0, 100)}`} />

      {/* Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className={cn(
          "grid gap-5 sm:gap-6",
          assistantOpen
            ? "grid-cols-1 md:grid-cols-[220px_1fr] lg:grid-cols-[220px_1fr_320px]"
            : "grid-cols-1 md:grid-cols-[220px_1fr]"
        )}>
          {/* Left: section list */}
          <div className="md:sticky md:top-32 md:self-start md:max-h-[calc(100vh-9rem)] md:overflow-y-auto md:pr-1">
            <SectionList
              sections={sections}
              activeIndex={activeIndex}
              onSelect={(i) => { setActiveIndex(i); setSelection(null); }}
              onAdd={addSection}
              onDelete={deleteSection}
              onReorder={reorderSections}
              headerAction={<TemplatePicker onApply={applyTemplate} />}
            />
          </div>

          {/* Center: editor */}
          <div className="min-w-0">
            <SectionEditor
              section={activeSection}
              onChange={updateSectionText}
              onTypeChange={updateSectionType}
              onSelectionChange={setSelection}
              context={aiContext}
            />
          </div>

          {/* Right: AI assistant */}
          {assistantOpen && (
            <div className="lg:sticky lg:top-32 lg:self-start lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
              <AIAssistantPanel
                section={activeSection}
                allSections={sections}
                selection={selection}
                onApplySection={applyAIToSection}
                onApplyAll={applyAllSections}
                onReplaceSelection={replaceSelection}
              />
            </div>
          )}
        </div>
      </div>

      <TrackPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={handlePick}
        currentTrackId={track?.id}
      />

      <AlertDialog open={confirmPick !== null} onOpenChange={(o) => !o && setConfirmPick(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Načíst jinou skladbu?</AlertDialogTitle>
            <AlertDialogDescription>
              Máš neuložené změny. Načtením „{confirmPick?.title}" je ztratíš.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSwitch} className="bg-primary text-primary-foreground hover:bg-primary/90">
              Načíst
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={pendingTemplate !== null} onOpenChange={(o) => !o && setPendingTemplate(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Použít šablonu?</AlertDialogTitle>
            <AlertDialogDescription>
              Šablona „{pendingTemplate?.name}" nahradí současnou strukturu. Text, který už máš napsaný, se ztratí (jde vrátit zpět).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { const t = pendingTemplate; setPendingTemplate(null); if (t) doApplyTemplate(t); }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Nahradit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}