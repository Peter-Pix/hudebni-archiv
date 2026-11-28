import { useState, useMemo } from "react";
import { Copy, Check, Sparkles, Music, ListChecks, Wand2, MessageSquare } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { findRhymes, improveFlow, formatLyricsText, annotateSyllables } from "@/lib/agents/textAgents";
import { generateVariants, reviewLyrics, suggestBetterPhrasing } from "@/lib/agents/lyricsAgents";
import { createAbortableAI } from "@/lib/aiAbort";
import ThinkingIndicator from "@/components/ai/ThinkingIndicator";
import StopButton from "@/components/ai/StopButton";
import AIErrorState from "@/components/ai/AIErrorState";
import VariantPicker from "@/components/ai/VariantPicker";
import PromptModeSwitcher from "@/components/studio/PromptModeSwitcher";

function RhymeChip({ text }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }
  return (
    <button
      onClick={copy}
      className={cn(
        "text-xs px-2.5 py-1.5 rounded-full border transition-all",
        copied ? "bg-primary/20 border-primary/40 text-primary" : "bg-card/60 border-border/40 hover:bg-card hover:border-primary/40"
      )}
    >
      {copied ? <Check className="w-3 h-3 inline mr-1" /> : <Copy className="w-3 h-3 inline mr-1 opacity-50" />}
      {text}
    </button>
  );
}

// Tracks loading + abort + error state for a single async AI op
function useAIOp() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [abortCtrl, setAbortCtrl] = useState(null);

  async function run(fn) {
    setError(null);
    setLoading(true);
    try {
      const result = await fn();
      return result;
    } catch (err) {
      setError(err.message || "Něco se nepovedlo");
      return null;
    } finally {
      setLoading(false);
      setAbortCtrl(null);
    }
  }

  return { loading, error, setError, abortCtrl, setAbortCtrl, run };
}

export default function AIAssistantPanel({ section, allSections, selection, onApplySection, onApplyAll, onReplaceSelection }) {
  const [tab, setTab] = useState("edit");

  // Rhymes
  const [rhymeWord, setRhymeWord] = useState("");
  const [rhymes, setRhymes] = useState([]);
  const rhymesOp = useAIOp();

  // Flow
  const annotated = useMemo(() => annotateSyllables(section?.text || ""), [section?.text]);
  const avgSyllables = useMemo(() => {
    const lines = annotated.filter(a => a.syllables > 0);
    if (lines.length === 0) return 8;
    return Math.round(lines.reduce((s, l) => s + l.syllables, 0) / lines.length);
  }, [annotated]);
  const [targetSyllables, setTargetSyllables] = useState(avgSyllables);
  const [flowVariants, setFlowVariants] = useState(null);
  const flowOp = useAIOp();

  // Edit (variants on selection or whole section)
  const [editInstruction, setEditInstruction] = useState("");
  const [editVariants, setEditVariants] = useState(null);
  const editOp = useAIOp();

  // Review
  const [review, setReview] = useState(null);
  const reviewOp = useAIOp();

  // Format
  const [fmtOpts, setFmtOpts] = useState({ capitalize: true, stripPunct: true, stripSpaces: true });
  const [fmtPreview, setFmtPreview] = useState(null);

  // What's selected for "edit"
  const selectedText = (selection && selection.text) || section?.text || "";
  const selectionScope = selection ? "vybraný úryvek" : "celou sekci";

  // Helpers ----------------------------------------------------------
  function stopOp(op) { op.abortCtrl?.controller.abort(); }

  async function runRhymes() {
    const word = rhymeWord.trim();
    if (!word) return;
    setRhymes([]);
    await rhymesOp.run(async () => {
      const result = await findRhymes(word, section?.text || "");
      setRhymes(result);
    });
  }

  async function runFlow() {
    if (!section?.text) return;
    setFlowVariants(null);
    const ai = createAbortableAI();
    flowOp.setAbortCtrl(ai);
    await flowOp.run(async () => {
      // We use improveFlow once + ask for 2 alt phrasings via variants for richer choice
      const main = await improveFlow(section.text, section.type, targetSyllables);
      if (ai.isAborted()) return;
      const alts = await generateVariants({
        original: section.text,
        scope: `sekci (${section.type})`,
        instruction: `Uprav tak, aby řádky měly cca ${targetSyllables} slabik. Zachovej smysl a styl.`,
        count: 2,
        context: section.text
      });
      if (ai.isAborted()) return;
      setFlowVariants([main.trim(), ...alts].filter(Boolean));
    });
  }

  async function runEdit() {
    if (!selectedText) return;
    setEditVariants(null);
    const ai = createAbortableAI();
    editOp.setAbortCtrl(ai);
    await editOp.run(async () => {
      const variants = await generateVariants({
        original: selectedText,
        scope: selectionScope,
        instruction: editInstruction || "Navrhni lepší obraty, zachovej smysl a styl.",
        count: 3,
        context: section?.text
      });
      if (ai.isAborted()) return;
      setEditVariants(variants);
    });
  }

  async function runReview() {
    if (!section?.text) return;
    setReview(null);
    const ai = createAbortableAI();
    reviewOp.setAbortCtrl(ai);
    await reviewOp.run(async () => {
      const result = await reviewLyrics(section.text, `Typ: ${section.type}`);
      if (ai.isAborted()) return;
      setReview(result);
    });
  }

  async function runQuickBetter() {
    if (!selectedText) return;
    setEditVariants(null);
    editOp.run(async () => {
      const variants = await suggestBetterPhrasing(selectedText, section?.text);
      setEditVariants(variants);
    });
  }

  function applyEdit(text) {
    if (selection && onReplaceSelection) onReplaceSelection(text);
    else onApplySection(text);
    setEditVariants(null);
    setEditInstruction("");
  }

  function applyFlow(text) {
    onApplySection(text);
    setFlowVariants(null);
  }

  function previewFormat(target) {
    if (target === "section") {
      setFmtPreview({
        scope: "section",
        before: section.text,
        after: formatLyricsText(section.text, fmtOpts)
      });
    } else {
      const beforeAll = allSections.map(s => s.text).join("\n---\n");
      const afterAll = allSections.map(s => formatLyricsText(s.text, fmtOpts)).join("\n---\n");
      setFmtPreview({ scope: "all", before: beforeAll, after: afterAll });
    }
  }

  function applyFormat() {
    if (!fmtPreview) return;
    if (fmtPreview.scope === "section") {
      onApplySection(formatLyricsText(section.text, fmtOpts));
    } else {
      onApplyAll(allSections.map(s => ({ ...s, text: formatLyricsText(s.text, fmtOpts) })));
    }
    setFmtPreview(null);
  }

  return (
    <div className="bg-card/30 border border-border/30 rounded-xl p-4">
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">AI Asistent</h3>
        </div>
        <PromptModeSwitcher />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-4 w-full mb-3">
          <TabsTrigger value="edit" className="text-[11px]">Upravit</TabsTrigger>
          <TabsTrigger value="rhymes" className="text-[11px]">Rýmy</TabsTrigger>
          <TabsTrigger value="flow" className="text-[11px]">Flow</TabsTrigger>
          <TabsTrigger value="format" className="text-[11px]">Formát</TabsTrigger>
        </TabsList>

        {/* EDIT — selection-aware variants */}
        <TabsContent value="edit" className="space-y-3 mt-0">
          <div className="bg-card/40 rounded-lg p-2.5 text-[11px]">
            <p className="text-muted-foreground">
              Cíl úpravy: <span className="text-foreground font-medium">{selectionScope}</span>
            </p>
            {selection && (
              <p className="text-foreground/70 mt-1 italic line-clamp-2 font-mono">
                "{selection.text.slice(0, 100)}{selection.text.length > 100 ? "…" : ""}"
              </p>
            )}
            {!selection && (
              <p className="text-muted-foreground/60 mt-1 text-[10px]">
                Tip: označ řádku nebo část textu v editoru, AI ji přepíše cíleně.
              </p>
            )}
          </div>

          <div className="flex gap-1.5">
            <Input
              value={editInstruction}
              onChange={(e) => setEditInstruction(e.target.value)}
              placeholder="Co s tím? (volitelné)"
              className="h-8 text-xs"
            />
            {editOp.loading ? (
              <StopButton onStop={() => stopOp(editOp)} compact />
            ) : (
              <Button size="sm" onClick={runEdit} disabled={!selectedText} className="h-8 text-xs gap-1">
                <Wand2 className="w-3 h-3" /> 3 návrhy
              </Button>
            )}
          </div>

          <Button size="sm" variant="outline" onClick={runQuickBetter} disabled={editOp.loading || !selectedText} className="h-7 text-xs w-full">
            Navrhni lepší obraty
          </Button>

          {editOp.loading && <ThinkingIndicator />}
          {editOp.error && <AIErrorState message={editOp.error} onRetry={runEdit} compact />}
          {editVariants && (
            <VariantPicker
              title={selection ? "Náhrada vybraného" : "Náhrada sekce"}
              variants={editVariants}
              onApply={applyEdit}
              onRetry={runEdit}
              onDiscard={() => setEditVariants(null)}
              loading={editOp.loading}
            />
          )}

          {/* Review */}
          <div className="pt-2 border-t border-border/30">
            {!reviewOp.loading ? (
              <Button size="sm" variant="ghost" onClick={runReview} disabled={!section?.text} className="h-7 text-xs gap-1 w-full justify-start">
                <MessageSquare className="w-3 h-3" /> Zhodnoť text
              </Button>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <ThinkingIndicator />
                <StopButton onStop={() => stopOp(reviewOp)} compact />
              </div>
            )}
            {reviewOp.error && <AIErrorState message={reviewOp.error} onRetry={runReview} compact />}
            {review && (
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-2.5 text-xs leading-relaxed mt-2">
                {review}
              </div>
            )}
          </div>
        </TabsContent>

        {/* RHYMES */}
        <TabsContent value="rhymes" className="space-y-3 mt-0">
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Slovo pro rým</label>
            <div className="flex gap-2">
              <Input
                value={rhymeWord}
                onChange={(e) => setRhymeWord(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runRhymes()}
                placeholder="např. láska"
                className="h-8 text-xs"
              />
              <Button size="sm" onClick={runRhymes} disabled={rhymesOp.loading || !rhymeWord.trim()} className="h-8 text-xs">
                {rhymesOp.loading ? "..." : "Najít"}
              </Button>
            </div>
          </div>
          {rhymesOp.loading && <ThinkingIndicator />}
          {rhymesOp.error && <AIErrorState message={rhymesOp.error} onRetry={runRhymes} compact />}
          {rhymes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {rhymes.map((r, i) => <RhymeChip key={i} text={r} />)}
            </div>
          )}
          {!rhymesOp.loading && rhymes.length === 0 && !rhymesOp.error && (
            <p className="text-[11px] text-muted-foreground/60">Klikni na rým pro zkopírování.</p>
          )}
        </TabsContent>

        {/* FLOW */}
        <TabsContent value="flow" className="space-y-3 mt-0">
          <div className="bg-card/40 rounded-lg p-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Průměr slabik / řádek</span>
              <span className="font-mono font-semibold">{avgSyllables}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Řádků</span>
              <span className="font-mono">{annotated.filter(a => a.syllables > 0).length}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Cílový počet slabik</label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={targetSyllables}
                onChange={(e) => setTargetSyllables(Number(e.target.value))}
                min={4}
                max={24}
                className="h-8 text-xs"
              />
              {flowOp.loading ? (
                <StopButton onStop={() => stopOp(flowOp)} compact />
              ) : (
                <Button size="sm" onClick={runFlow} disabled={!section?.text} className="h-8 text-xs whitespace-nowrap gap-1">
                  <Music className="w-3 h-3" /> Vyladit
                </Button>
              )}
            </div>
          </div>

          {flowOp.loading && <ThinkingIndicator />}
          {flowOp.error && <AIErrorState message={flowOp.error} onRetry={runFlow} compact />}
          {flowVariants && (
            <VariantPicker
              title="Vyladěné flow"
              variants={flowVariants}
              onApply={applyFlow}
              onRetry={runFlow}
              onDiscard={() => setFlowVariants(null)}
              loading={flowOp.loading}
            />
          )}
        </TabsContent>

        {/* FORMAT */}
        <TabsContent value="format" className="space-y-3 mt-0">
          <div className="space-y-2">
            {[
              { key: "capitalize", label: "Velké první písmeno" },
              { key: "stripPunct", label: "Odstranit tečky/čárky na konci" },
              { key: "stripSpaces", label: "Odstranit dvojité mezery" },
            ].map(opt => (
              <label key={opt.key} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={fmtOpts[opt.key]}
                  onChange={(e) => setFmtOpts(o => ({ ...o, [opt.key]: e.target.checked }))}
                  className="accent-primary"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Button size="sm" variant="outline" onClick={() => previewFormat("section")} className="h-7 text-xs justify-start">
              <ListChecks className="w-3.5 h-3.5 mr-2" />
              Formátovat tuto část
            </Button>
            <Button size="sm" variant="outline" onClick={() => previewFormat("all")} className="h-7 text-xs justify-start">
              <ListChecks className="w-3.5 h-3.5 mr-2" />
              Formátovat celý text
            </Button>
          </div>

          {fmtPreview && (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground">Náhled změn ({fmtPreview.scope === "all" ? "vše" : "tato sekce"}):</p>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div className="bg-rose-500/5 border border-rose-500/20 rounded p-2 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  <p className="text-rose-400 text-[9px] mb-1 uppercase">Před</p>
                  {fmtPreview.before || "—"}
                </div>
                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded p-2 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  <p className="text-emerald-700 text-[9px] mb-1 uppercase">Po</p>
                  {fmtPreview.after || "—"}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={applyFormat} className="h-7 text-xs flex-1">Použít</Button>
                <Button size="sm" variant="outline" onClick={() => setFmtPreview(null)} className="h-7 text-xs">Zahodit</Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}