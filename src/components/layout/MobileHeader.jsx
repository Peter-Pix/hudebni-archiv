import { Link, useLocation } from "react-router-dom";
import { Settings, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import DisplayPrefsMenu from "@/components/DisplayPrefsMenu";

export default function MobileHeader() {
  const location = useLocation();

  return (
    <header className="md:hidden fixed top-0 left-0 right-0 z-40 bg-sidebar border-b border-border pt-[env(safe-area-inset-top)]">
      <div className="h-14 flex items-center justify-between pl-4 pr-1.5">
        <Link to="/" className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
          <span className="font-display text-[17px] leading-none tracking-[-0.01em] truncate">Hudební Archiv</span>
        </Link>
        <div className="flex items-center gap-0.5">
          <DisplayPrefsMenu buttonClassName="w-10 h-10 rounded-[10px]" />
          <Link
            to="/settings"
            aria-label="Nastavení"
            className={cn(
              "w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors active:bg-foreground/5",
              location.pathname === "/settings" ? "text-foreground" : "text-muted-foreground"
            )}
          >
            <Settings className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <Link
            to="/add"
            aria-label="Nový obsah"
            className="w-10 h-10 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center active:bg-primary/80 transition-colors"
          >
            <Plus className="w-5 h-5" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </header>
  );
}