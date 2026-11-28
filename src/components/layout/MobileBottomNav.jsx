import { Link, useLocation } from "react-router-dom";
import { Headphones } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./navItems";

export default function MobileBottomNav() {
  const location = useLocation();
  const items = NAV_ITEMS.slice(0, 4);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="h-16 grid grid-cols-5">
        {items.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                isActive ? "text-foreground font-medium" : "text-muted-foreground active:text-foreground"
              )}
            >
              {isActive && <span className="absolute top-0 h-0.5 w-6 rounded-full bg-primary" />}
              <Icon className="w-5 h-5" strokeWidth={1.75} />
              {item.short}
            </Link>
          );
        })}
        <Link
          to="/manager"
          className={cn(
            "relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors",
            location.pathname === "/manager" ? "text-foreground font-medium" : "text-muted-foreground active:text-foreground"
          )}
        >
          {location.pathname === "/manager" && <span className="absolute top-0 h-0.5 w-6 rounded-full bg-primary" />}
          <Headphones className="w-5 h-5" strokeWidth={1.75} />
          Billy
        </Link>
      </div>
    </nav>
  );
}