import { Link, useLocation } from "react-router-dom";
import { Headphones } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./navItems";

export default function MobileBottomNav() {
  const location = useLocation();
  const items = NAV_ITEMS.slice(0, 4);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-sidebar/95 backdrop-blur-xl border-t border-border/50 pb-[env(safe-area-inset-bottom)]">
      <div className="h-16 grid grid-cols-5">
        {items.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] transition-colors",
                isActive ? "text-primary" : "text-muted-foreground active:text-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              {item.short}
            </Link>
          );
        })}
        <Link
          to="/manager"
          className={cn(
            "flex flex-col items-center justify-center gap-1 text-[10px] transition-colors",
            location.pathname === "/manager" ? "text-primary" : "text-muted-foreground active:text-foreground"
          )}
        >
          <Headphones className="w-5 h-5" />
          Billy
        </Link>
      </div>
    </nav>
  );
}