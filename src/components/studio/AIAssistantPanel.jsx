import { useState, useMemo } from "react";
import { Loader2, Copy, Check, Sparkles, Music, ListChecks } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { findRhymes, improveFlow, formatLyricsText, annotateSyllables } from "@/lib/agents/textAgents";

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
        copied
          ? "bg-primary/20 border-primary/40 text-primary"
          : "bg-card/60 border-border/40 hover:bg-card hover:border-primary/40"
      )}
    >
      {copied ? <Check className="w-3 h-3 inline mr-1" /> : <Copy className="w-3 h-3 inline mr-1 opacity-50" />}
      {text}
    </button>
  );
}

export default function AIAssistantPanel({ section, allSections, onApplySection, onApplyAll }) {
  const [tab, setTab] = useState("rhymes");

  // Rhymes
  const [rhymeWord, setRhymeWord] = useState("");
  const [rhymes, setRhymes] = useState([]);
  const [loadingRhymes, setLoadingRhymes] = useState(false);
  const [rhymeError, setRhymeError] = useState(null);

  // Flow
  const annotated = useMemo(() => annotateSyllables(section?.text || ""), [section?.text]);
  const avgSyllables = useMemo(() => {
    const lines = annotated.filter(a => a.syllables > 0);
    if (lines.length === 0) return 8;
    return Math.round(lines.reduce((s, l) => s + l.syllables, 0) / lines.length);
  }, [annotated]);
  const [targetSyllables, setTargetSyllables] = useState(avgSyllables);
  const [flowPreview, setFlowPreview] = useState("");
  const [loadingFlow, setLoadingFlow] = useState(false);
  const [flowError, setFlowError] = useState(null);

  // Format
  const [fmtOpts, setFmtOpts] = useState({ capitalize: true, stripPunct: true, stripSpaces: true });
  const [fmtPreview, setFmtPreview] = useState(null);

  async function handleFindRhymes() {
    if (!rhymeWord.trim()) return;
    setLoadingRhymes(true);
    setRhymes([]);
    setRhymeError(null);
    try {
      const ctx = section?.text || "";
      const result = await findRhymes(rhymeWord.trim(), ctx);
      setRhymes(result);
    } catch (e) {
      setRhymeError("Nepodařilo se najít rýmy. Zkus to znovu.");
    }
    setLoadingRhymes(false);
  }

  async function handleImproveFlow() {
    if (!section?.text) return;
    setLoadingFlow(true);
    setFlowPreview("");
    setFlowError(null);
    try {
      const result = await improveFlow(section.text, section.type, targetSyllables);
      setFlowPreview(result.trim());
    } catch (e) {
      setFlowError("Nepodařilo se vyladit flow. Zkus to znovu.");
    }
    setLoadingFlow(false);
  }

  function applyFlow() {
    if (flowPreview) {
      onApplySection(flowPreview);
      setFlowPreview("");
    }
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
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold">AI Asistent</h3>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-3 w-full mb-3">
          <TabsTrigger value="rhymes" className="text-xs">Rýmy</TabsTrigger>
          <TabsTrigger value="flow" className="text-xs">Flow</TabsTrigger>
          <TabsTrigger value="format" className="text-xs">Formát</TabsTrigger>
        </TabsList>

        {/* RHYMES */}
        <TabsContent value="rhymes" className="space-y-3 mt-0">
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Slovo pro rým</label>
            <div className="flex gap-2">
              <Input
                value={rhymeWord}
                onChange={(e) => setRhymeWord(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleFindRhymes()}
                placeholder="např. láska"
                className="h-8 text-xs"
              />
              <Button size="sm" onClick={handleFindRhymes} disabled={loadingRhymes || !rhymeWord.trim()} className="h-8 text-xs">
                {loadingRhymes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Najít"}
              </Button>
            </div>
          </div>
          {rhymeError && <p className="text-xs text-destructive">{rhymeError}</p>}
          {rhymes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {rhymes.map((r, i) => <RhymeChip key={i} text={r} />)}
            </div>
          )}
          {!loadingRhymes && rhymes.length === 0 && !rhymeError && (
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
              <Button size="sm" onClick={handleImproveFlow} disabled={loadingFlow || !section?.text} className="h-8 text-xs whitespace-nowrap">
                {loadingFlow ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Music className="w-3.5 h-3.5 mr-1" />Vyladit</>}
              </Button>
            </div>
          </div>

          {flowError && <p className="text-xs text-destructive">{flowError}</p>}

          {flowPreview && (
            <div className="space-y-2">
              <div className="bg-primary/5 border border-primary/30 rounded-lg p-3 text-xs leading-6 font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
                {flowPreview}
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={applyFlow} className="h-7 text-xs flex-1">Použít</Button>
                <Button size="sm" variant="outline" onClick={() => setFlowPreview("")} className="h-7 text-xs">Zahodit</Button>
              </div>
            </div>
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
                  <p className="text-emerald-400 text-[9px] mb-1 uppercase">Po</p>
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