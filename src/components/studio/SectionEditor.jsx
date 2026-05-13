import { Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { getSectionColor, SECTION_TYPES } from "@/utils/sectionParser";
import { annotateSyllables, formatLyricsText } from "@/lib/agents/textAgents";
import { useMemo, useState, useEffect, useRef } from "react";
import { getUIPrefs } from "@/config/uiPrefs";

export default function SectionEditor({ section, onChange, onTypeChange, onSelectionChange }) {
  const annotated = useMemo(() => annotateSyllables(section.text), [section.text]);
  const [showSyllables, setShowSyllables] = useState(getUIPrefs().showSyllableCount);
  const textareaRef = useRef(null);

  useEffect(() => {
    const h = () => setShowSyllables(getUIPrefs().showSyllableCount);
    window.addEventListener("ui_prefs_changed", h);
    return () => window.removeEventListener("ui_prefs_changed", h);
  }, []);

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

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className={cn("text-xs px-2.5 py-1 rounded-full border font-medium", getSectionColor(section.type))}>
          {section.label}
        </span>

        <select
          value={section.type}
          onChange={(e) => onTypeChange(e.target.value)}
          className="text-xs bg-card border border-border/40 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
        >
          {SECTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <Button size="sm" variant="outline" onClick={handleFormat} className="h-7 text-xs ml-auto">
          <Wand2 className="w-3.5 h-3.5 mr-1.5" />
          Formátovat
        </Button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={section.text}
        onChange={(e) => onChange(e.target.value)}
        onSelect={handleSelect}
        onBlur={() => setTimeout(handleSelect, 100)}
        placeholder="Napiš text této sekce…"
        className={cn(
          "w-full min-h-[260px] p-4 rounded-xl bg-card/40 border border-border/40",
          "text-sm leading-7 font-mono resize-y",
          "focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50",
          "placeholder:text-muted-foreground/40"
        )}
        spellCheck={false}
      />

      {/* Syllable count panel */}
      {showSyllables && <div className="bg-card/30 border border-border/30 rounded-xl p-4">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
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
                      ? "bg-cyan-500/15 text-cyan-300"
                      : row.syllables < 12
                        ? "bg-emerald-500/15 text-emerald-300"
                        : row.syllables < 18
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-300"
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