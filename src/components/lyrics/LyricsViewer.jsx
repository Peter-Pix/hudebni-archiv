import { useState, useMemo } from "react";
import { Copy, Check, Wand2, Loader2, ChevronDown, GitCompare, X } from "lucide-react";
import MoodAnalysis from "./MoodAnalysis";
import { base44 } from "@/api/base44Client";
import { parseLyricsSections, countWordsAndBars, diffLyrics } from "@/lib/lyricsFormatter";
import { countSyllables } from "@/lib/agents/textAgents";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ── Copy button ────────────────────────────────────────────────────────────────
function CopyBtn({ text, className }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <button onClick={copy} className={cn("text-muted-foreground hover:text-foreground transition-colors", className)}>
      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

// ── Single section block ───────────────────────────────────────────────────────
function SectionBlock({ section, spellErrors }) {
  const text = section.lines.join('\n');
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const barCount = Math.round(section.lines.filter(l => l.trim()).length / 2);

  function renderLine(line, i) {
    if (!line && line !== '') return <span key={i}></span>;
    if (!spellErrors || spellErrors.length === 0) return <span key={i}>{line}</span>;
    // highlight each error word in this line
    const parts = [];
    let cursor = 0;
    const lower = (line || '').toLowerCase();
    const errors = spellErrors.filter(e => lower.includes(e.toLowerCase()));
    if (errors.length === 0) return <span key={i}>{line}</span>;

    const regex = new RegExp(`\\b(${errors.map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
    let match;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > cursor) parts.push(<span key={cursor}>{line.slice(cursor, match.index)}</span>);
      parts.push(<mark key={match.index} className="bg-amber-400/25 text-amber-300 rounded px-0.5 cursor-help" title="Možný překlep">{match[0]}</mark>);
      cursor = match.index + match[0].length;
    }
    if (cursor < line.length) parts.push(<span key={cursor}>{line.slice(cursor)}</span>);
    return <span key={i}>{parts}</span>;
  }

  return (
    <div className="group relative">
      {section.tag && (
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold text-primary/80 uppercase tracking-wider">{section.tag}</span>
          <div className="flex items-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
            <span className="text-[10px] text-muted-foreground">{wordCount}s · {barCount}b</span>
            <CopyBtn text={`[${section.tag}]\n${text}`} />
          </div>
        </div>
      )}
      <div className="text-sm text-foreground/80 leading-7 whitespace-pre-wrap">
        {section.lines.map((line, i) => {
          const syll = countSyllables(line);
          return (
            <div key={i} className="group/line flex items-center gap-2">
              <span className="flex-1 min-w-0">{renderLine(line, i)}</span>
              {syll > 0 && (
                <span className="shrink-0 text-[9px] font-mono text-muted-foreground/30 group-hover/line:text-muted-foreground/70 transition-colors tabular-nums">
                  {syll}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Diff view ─────────────────────────────────────────────────────────────────
function DiffView({ base, alt, versionLabel }) {
  const diff = useMemo(() => diffLyrics(base, alt), [base, alt]);
  return (
    <div className="text-sm leading-7 font-mono">
      <p className="text-xs text-muted-foreground mb-3">Rozdíly oproti hlavní verzi ({versionLabel})</p>
      {diff.map((chunk, i) => {
        if (chunk.type === 'same') return (
          <div key={i} className="text-foreground/50">{chunk.text || '\u00a0'}</div>
        );
        if (chunk.type === 'added') return (
          <div key={i} className="bg-emerald-500/15 text-emerald-300 pl-2 border-l-2 border-emerald-500">{chunk.text || '\u00a0'}</div>
        );
        return (
          <div key={i} className="bg-red-500/15 text-red-300 pl-2 border-l-2 border-red-500 line-through opacity-70">{chunk.text || '\u00a0'}</div>
        );
      })}
    </div>
  );
}

// ── Main LyricsViewer ─────────────────────────────────────────────────────────
export default function LyricsViewer({ track, onUpdate }) {
  const versions = [
    { key: 'lyrics', label: 'Hlavní' },
    { key: 'lyrics_v2', label: 'Verze 2' },
    { key: 'lyrics_v3', label: 'Verze 3' },
  ].filter(v => v.key === 'lyrics' || track[v.key]);

  const [activeVersion, setActiveVersion] = useState('lyrics');
  const [diffMode, setDiffMode] = useState(false);
  const [spellErrors, setSpellErrors] = useState(null);
  const [spellChecking, setSpellChecking] = useState(false);
  const [spellDone, setSpellDone] = useState(false);

  const currentLyrics = track[activeVersion] || '';
  const sections = useMemo(() => parseLyricsSections(currentLyrics), [currentLyrics]);
  const { words, bars } = useMemo(() => countWordsAndBars(currentLyrics), [currentLyrics]);

  const showDiff = diffMode && activeVersion !== 'lyrics';

  async function runSpellcheck() {
    setSpellChecking(true);
    setSpellErrors(null);
    setSpellDone(false);
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Jsi asistent pro kontrolu textu písní. Zkontroluj následující text písně a najdi překlepy (ne záměrné stylizace jako odstraněná interpunkce, sleng, nebo opakování — jen skutečné překlepy). Vrať pouze pole slov která jsou překlepy.

Text:
${currentLyrics}`,
        response_json_schema: {
          type: "object",
          properties: {
            typos: { type: "array", items: { type: "string" } }
          }
        }
      });
      setSpellErrors(result.typos || []);
      setSpellDone(true);
    } catch {
      setSpellErrors([]);
      setSpellDone(true);
    }
    setSpellChecking(false);
  }

  function clearSpell() {
    setSpellErrors(null);
    setSpellDone(false);
  }

  return (
    <div className="mb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Text písně</h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">{words} slov · {bars} barů</span>
          <CopyBtn text={currentLyrics} className="p-1" />

          {/* Spell check */}
          {spellDone ? (
            <div className="flex items-center gap-1.5 text-[10px]">
              {spellErrors.length === 0
                ? <span className="text-emerald-400">✓ Bez přepisů</span>
                : <span className="text-amber-400">{spellErrors.length} možných</span>
              }
              <button onClick={clearSpell} className="text-muted-foreground hover:text-foreground"><X className="w-3 h-3" /></button>
            </div>
          ) : (
            <button
              onClick={runSpellcheck}
              disabled={spellChecking}
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              {spellChecking ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
              AI kontrola
            </button>
          )}
        </div>
      </div>

      {/* Version tabs */}
      {versions.length > 1 && (
        <div className="flex items-center gap-1 mb-3">
          {versions.map(v => (
            <button
              key={v.key}
              onClick={() => { setActiveVersion(v.key); setDiffMode(false); }}
              className={cn(
                "text-xs px-3 py-1 rounded-full transition-colors",
                activeVersion === v.key
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v.label}
            </button>
          ))}
          {activeVersion !== 'lyrics' && (
            <button
              onClick={() => setDiffMode(v => !v)}
              className={cn(
                "ml-auto flex items-center gap-1 text-xs px-2 py-1 rounded-full transition-colors",
                diffMode ? "bg-violet-500/20 text-violet-300" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <GitCompare className="w-3 h-3" />
              Rozdíly
            </button>
          )}
        </div>
      )}

      {/* Content */}
      <div className="bg-card/30 border border-border/30 rounded-xl p-5">
        {showDiff ? (
          <DiffView
            base={track.lyrics}
            alt={currentLyrics}
            versionLabel={versions.find(v => v.key === activeVersion)?.label}
          />
        ) : (
          <div className="space-y-5">
            {sections.map((s, i) => (
              <SectionBlock key={i} section={s} spellErrors={spellErrors} />
            ))}
          </div>
        )}
        <MoodAnalysis lyrics={currentLyrics} />
      </div>
    </div>
  );
}