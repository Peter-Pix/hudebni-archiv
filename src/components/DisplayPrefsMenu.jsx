import { useState, useEffect, useRef } from "react";
import { SlidersHorizontal } from "lucide-react";
import { getUIPrefs, saveUIPrefs } from "@/config/uiPrefs";
import { cn } from "@/lib/utils";

const TOGGLES = [
  { key: "showAdvisor", label: "Poradce" },
  { key: "showScoreBreakdown", label: "Skóre — detail" },
  { key: "showSyllableCount", label: "Počet slabik" },
  { key: "showQuickStats", label: "Rychlé statistiky" },
];

export default function DisplayPrefsMenu({ direction = "down", align = "right", buttonClassName }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(getUIPrefs());
  const menuRef = useRef(null);

  useEffect(() => {
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  function toggle(key) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    saveUIPrefs(next);
    window.dispatchEvent(new Event("ui_prefs_changed"));
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
          open ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
          buttonClassName
        )}
        aria-label="Zobrazení"
      >
        <SlidersHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div className={cn(
          "absolute w-56 bg-card border border-border/60 rounded-lg shadow-xl z-50 p-2",
          direction === "up" ? "bottom-full mb-1" : "top-full mt-1",
          align === "left" ? "left-0" : "right-0"
        )}>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1.5">Zobrazení</p>
          {TOGGLES.map(t => (
            <button
              key={t.key}
              onClick={() => toggle(t.key)}
              className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-muted/40 transition-colors text-xs"
            >
              <span>{t.label}</span>
              <span className={cn(
                "relative w-7 h-4 rounded-full transition-colors",
                prefs[t.key] ? "bg-primary" : "bg-muted"
              )}>
                <span className={cn(
                  "absolute top-0.5 w-3 h-3 rounded-full bg-background transition-all",
                  prefs[t.key] ? "left-3.5" : "left-0.5"
                )} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}