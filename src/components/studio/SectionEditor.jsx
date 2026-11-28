import { Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SECTION_TYPES } from "@/utils/sectionParser";
import { annotateSyllables, formatLyricsText } from "@/lib/agents/textAgents";
import { continueSection } from "@/lib/agents/lyricsAgents";
import { useMemo, useState, useEffect, useRef } from "react";
import { getUIPrefs } from "@/config/uiPrefs";
import VerseSuggestion from "@/components/studio/VerseSuggestion";
import InlineRhymes from "@/components/studio/InlineRhymes";

export default function SectionEditor({ section, onChange, onTypeChange, onSelectionChange, context = "" }) {
  const annotated = useMemo(() => annotateSyllables(section.text), [section.text]);
  const [showSyllables, setShowSyllables] = useState(getUIPrefs().showSyllableCount);
  const textareaRef = useRef(null);

  // Inline verse autocomplete
  const [suggestion, setSuggestion] = useState(null);
  const [suggestionFor, setSuggestionFor] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [sugError, setSugError] = useState(null);
  const [rhymeTrigger, setRhymeTrigger] = useState(0);

  useEffect(() => {
    const h = () => setShowSyllables(getUIPrefs().showSyllableCount);
    window.addEventListener("ui_prefs_changed", h);
    return () => window.removeEventListener("ui_prefs_changed", h);
  }, []);

  // Reset suggestion when switching to another section
  useEffect(() => {
    setSuggestion(null);
    setSuggestionFor(null);
    setSugError(null);
  }, [section.label]);

  function handleFormat() {
    onChange(formatLyricsText(section.text));
  }

  function handleSelect() {
    const el = textareaRef.current;
    if (!el || !onSelectionChange) return;
    const { selectionStart, selectionEnd } = el;
    if (selectionStart === selectionEnd) {
      onSelectionChange(null);
      return;
    }
    const text = section.text.slice(selectionStart, selectionEnd);
    if (text.trim().length === 0) {
      onSelectionChange(null);
      return;
    }
    onSelectionChange({ start: selectionStart, end: selectionEnd, text });
  }

  async function triggerSuggest() {
    if (suggesting) return;
    const baseText = section.text;
    setSuggesting(true);
    setSugError(null);
    try {
      const out = await continueSection({ text: baseText, type: section.type, context });
      if (out) {
        setSuggestion(out);
        setSuggestionFor(baseText);
      } else {
        setSugError("Model nevrátil žádný návrh, zkus to znovu.");
      }
    } catch (e) {
      setSugError(e.message || "Doplnění se nepovedlo.");
    } finally {
      setSuggesting(false);
    }
  }

  function acceptSuggestion() {
    if (!suggestion || suggestionFor !== section.text) return;
    const needsNewline = section.text.trim().length > 0 && !section.text.endsWith("\n");
    onChange(section.text + (needsNewline ? "\n" : "") + suggestion);
    setSuggestion(null);
    setSuggestionFor(null);
    textareaRef.current?.focus();
  }

  function dismissSuggestion() {
    setSuggestion(null);
    setSuggestionFor(null);
  }

  function insertAtCursor(word) {
    const el = textareaRef.current;
    const pos = el ? el.selectionStart : section.text.length;
    const before = section.text.slice(0, pos);
    const after = section.text.slice(pos);
    const needsSpace = before.length > 0 && !/\s$/.test(before);
    const insert = (needsSpace ? " " : "") + word;
    onChange(before + insert + after);
    const nextPos = before.length + insert.length;
    requestAnimationFrame(() => {
      if (el) { el.focus(); el.setSelectionRange(nextPos, nextPos); }
    });
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      setRhymeTrigger(t => t + 1);
    }
    if ((e.ctrlKey || e.metaKey) && (e.code === "Space" || e.key === " ")) {
      e.preventDefault();
      triggerSuggest();
      return;
    }
    if (e.key === "Tab" && suggestion && suggestionFor === section.text) {
      e.preventDefault();
      acceptSuggestion();
      return;
    }
    if (e.key === "Escape" && suggestion) {
      e.preventDefault();
      dismissSuggestion();
    }
  }

  const showBar = suggestion && suggestionFor === section.text;

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={section.type}
          onChange={(e) => onTypeChange(e.target.value)}
          aria-label="Typ sekce"
          className="text-xs font-medium bg-muted/60 text-foreground rounded-full pl-3 pr-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
        >
          {SECTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <div className="ml-auto flex items-center text-xs text-muted-foreground">
          <button
            onClick={() => setRhymeTrigger(t => t + 1)}
            className="px-2 py-1 hover:text-foreground transition-colors"
            title="Navrhnout rýmy pro poslední slovo (nebo stiskni Enter)"
          >
            Rýmy
          </button>
          <span className="w-px h-3 bg-border" />
          <button
            onClick={triggerSuggest}
            disabled={suggesting}
            className="px-2 py-1 hover:text-foreground transition-colors disabled:opacity-50 inline-flex items-center gap-1"
            title="Doplnit verš pomocí vybraného modelu (Ctrl+Space)"
          >
            {suggesting && <Loader2 className="w-3 h-3 animate-spin" />}
            Doplnit
          </button>
          <span className="w-px h-3 bg-border" />
          <button
            onClick={handleFormat}
            className="px-2 py-1 hover:text-foreground transition-colors"
            title="Srovnat formát textu"
          >
            Formát
          </button>
        </div>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={section.text}
        onChange={(e) => onChange(e.target.value)}
        onSelect={handleSelect}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(handleSelect, 100)}
        placeholder="Napiš text této sekce…"
        className={cn(
          "w-full min-h-[52vh] sm:min-h-[320px] px-0 py-2 bg-transparent border-0 rounded-none resize-none",
          "text-[15px] leading-8 text-foreground",
          "focus:outline-none focus:ring-0",
          "placeholder:text-muted-foreground/40"
        )}
        spellCheck={false}
      />

      <InlineRhymes text={section.text} trigger={rhymeTrigger} onInsert={insertAtCursor} />

      {/* Inline continuation suggestion */}
      {showBar && (
        <VerseSuggestion
          suggestion={suggestion}
          onAccept={acceptSuggestion}
          onRegenerate={triggerSuggest}
          onDismiss={dismissSuggestion}
          loading={suggesting}
        />
      )}

      {sugError && !showBar && (
        <p className="text-[11px] text-destructive">{sugError}</p>
      )}

      {!showBar && !suggesting && !sugError && (
        <p className="hidden sm:flex text-[10px] text-muted-foreground/60 items-center gap-1.5">
          <Sparkles className="w-3 h-3" />
          Napiš pár slov a stiskni Ctrl+Space (nebo „Doplnit") pro návrh pokračování. Tab přijme, Esc zavře.
        </p>
      )}

      {/* Syllable count panel */}
      {showSyllables && <div className="border-t border-border/40 pt-4">
        <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70 mb-3">
          Slabiky na řádek
        </h4>
        {annotated.length === 0 || (annotated.length === 1 && !annotated[0].line) ? (
          <p className="text-xs text-muted-foreground/60 italic">Žádný text</p>
        ) : (
          <div className="space-y-1">
            {annotated.map((row, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className={cn(
                  "shrink-0 w-7 text-center px-1 py-0.5 rounded font-mono text-[10px] font-semibold",
                  row.syllables === 0
                    ? "bg-muted/40 text-muted-foreground/40"
                    : row.syllables < 6
                      ? "bg-cyan-500/15 text-cyan-700"
                      : row.syllables < 12
                        ? "bg-emerald-500/15 text-emerald-700"
                        : row.syllables < 18
                          ? "bg-amber-500/15 text-amber-700"
                          : "bg-rose-500/15 text-rose-700"
                )}>
                  {row.syllables}
                </span>
                <span className="text-foreground/70 font-mono truncate">
                  {row.line || <span className="text-muted-foreground/30">·</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>}
    </div>
  );
}