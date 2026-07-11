import { useState } from "react";
import { Sparkles, Microscope, ChevronDown, ChevronUp, RotateCcw, Check } from "lucide-react";
import {
  PROMPT_MODES,
  getActivePromptModeId,
  setActivePromptMode,
  getPromptOverrides,
  setPromptOverride,
  resetPromptOverride
} from "@/config/promptModes";
import { cn } from "@/lib/utils";

const ICONS = { Sparkles, Microscope };

export default function PromptModeSwitcher() {
  const [activeId, setActiveId] = useState(getActivePromptModeId());
  const [showPrompt, setShowPrompt] = useState(false);
  const [draft, setDraft] = useState(
    getPromptOverrides()[getActivePromptModeId()] ?? PROMPT_MODES[getActivePromptModeId()].systemPrompt
  );
  const [savedFlash, setSavedFlash] = useState(false);

  function select(id) {
    setActivePromptMode(id);
    setActiveId(id);
    setDraft(getPromptOverrides()[id] ?? PROMPT_MODES[id].systemPrompt);
    setShowPrompt(false);
    setSavedFlash(false);
  }

  function save() {
    setPromptOverride(activeId, draft.trim() || PROMPT_MODES[activeId].systemPrompt);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  }

  function reset() {
    resetPromptOverride(activeId);
    setDraft(PROMPT_MODES[activeId].systemPrompt);
  }

  const activeMode = PROMPT_MODES[activeId];
  const hasOverride = getPromptOverrides()[activeId] != null;

  return (
    <div className="space-y-2">
      {/* Segmented switch */}
      <div className="flex gap-1 bg-muted/40 rounded-lg p-0.5">
        {Object.values(PROMPT_MODES).map(m => {
          const Icon = ICONS[m.icon];
          const active = m.id === activeId;
          return (
            <button
              key={m.id}
              onClick={() => select(m.id)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 h-7 rounded-md text-[11px] font-medium transition-colors",
                active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-3 h-3" /> {m.label}
            </button>
          );
        })}
      </div>

      {/* Description + toggle editor */}
      <button
        onClick={() => setShowPrompt(s => !s)}
        className="flex items-center justify-between gap-1.5 w-full text-[10px] text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className="truncate text-left">{activeMode.description}</span>
        {showPrompt ? <ChevronUp className="w-3 h-3 shrink-0" /> : <ChevronDown className="w-3 h-3 shrink-0" />}
      </button>

      {/* Editable prompt */}
      {showPrompt && (
        <div className="space-y-2">
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            rows={5}
            className="w-full text-[11px] leading-relaxed bg-muted/30 border border-border/40 rounded-lg p-2.5 resize-y focus:outline-none focus:border-primary/40"
          />
          <div className="flex items-center gap-1.5">
            <button
              onClick={save}
              className="flex items-center gap-1 px-2.5 h-7 rounded-md bg-primary text-primary-foreground text-[11px] font-medium hover:bg-primary/90 transition-colors"
            >
              {savedFlash ? <Check className="w-3 h-3" /> : null}
              {savedFlash ? "Uloženo" : "Uložit prompt"}
            </button>
            {hasOverride && (
              <button
                onClick={reset}
                className="flex items-center gap-1 px-2.5 h-7 rounded-md border border-border/50 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Výchozí
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}