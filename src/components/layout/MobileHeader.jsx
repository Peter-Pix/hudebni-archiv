import { Link, useLocation } from "react-router-dom";
import { Settings, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import DisplayPrefsMenu from "@/components/DisplayPrefsMenu";

export default function MobileHeader() {
  const location = useLocation();

  return (
    <header className="md:hidden fixed top-0 left-0 right-0 z-40 bg-sidebar/95 backdrop-blur-xl border-b border-border/50 pt-[env(safe-area-inset-top)]">
      <div className="h-14 flex items-center justify-between px-2">
        <Link
          to="/settings"
          aria-label="Nastavení"
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center transition-colors active:bg-muted/40",
            location.pathname === "/settings" ? "text-primary" : "text-muted-foreground"
          )}
        >
          <Settings className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-1.5">
          <DisplayPrefsMenu buttonClassName="w-11 h-11 rounded-xl" />
          <Link
            to="/add"
            aria-label="Nový obsah"
            className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center active:bg-primary/80 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </header>
  );
}