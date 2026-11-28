import { Link, useLocation } from "react-router-dom";
import { Settings, Plus, Headphones, PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./navItems";
import DisplayPrefsMenu from "@/components/DisplayPrefsMenu";

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();
  const isManager = location.pathname === "/manager";

  return (
    <aside className={cn(
      "hidden md:flex flex-col border-r border-border bg-sidebar fixed h-full z-20 transition-all duration-200",
      collapsed ? "w-[68px] p-2.5" : "w-64 p-4"
    )}>
      {/* Brand + collapse toggle */}
      <div className={cn("flex items-center mb-8", collapsed ? "flex-col gap-2 pt-2" : "justify-between px-1 py-1")}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
            <span className="font-display text-[19px] leading-none tracking-[-0.01em] truncate">Hudební Archiv</span>
          </Link>
        )}
        <button
          onClick={onToggle}
          title={collapsed ? "Rozbalit menu" : "Sbalit menu"}
          className="w-8 h-8 shrink-0 rounded-[10px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
        >
          {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-[10px] text-sm transition-colors duration-200 relative",
                collapsed ? "justify-center h-10" : "px-3 py-2.5",
                isActive
                  ? "text-foreground font-medium bg-foreground/[0.06]"
                  : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]"
              )}
            >
              {isActive && !collapsed && <span className="absolute left-0 top-2.5 bottom-2.5 w-0.5 bg-primary rounded-full" />}
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
              {!collapsed && item.label}
            </Link>
          );
        })}

        {/* Billy — distinct */}
        <Link
          to="/manager"
          title={collapsed ? "Billy — Manager" : undefined}
          className={cn(
            "mt-4 flex items-center gap-3 rounded-[10px] text-sm transition-colors border",
            collapsed ? "justify-center h-10" : "px-3 py-2.5",
            isManager
              ? "bg-foreground text-background border-foreground font-medium"
              : "border-border text-foreground hover:bg-foreground/[0.04]"
          )}
        >
          <Headphones className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
          {!collapsed && (
            <>
              Billy
              <span className={cn("ml-auto text-[9px] uppercase tracking-[0.12em]", isManager ? "opacity-70" : "text-muted-foreground")}>
                Manager
              </span>
            </>
          )}
        </Link>
      </nav>

      {/* Footer */}
      <div className={cn("mt-auto pt-3 border-t border-border", collapsed ? "flex flex-col items-center gap-1.5" : "space-y-1.5")}>
        <div className={cn("flex items-center", collapsed ? "flex-col gap-1.5" : "justify-between px-1")}>
          <Link
            to="/settings"
            title="Nastavení"
            className={cn(
              "flex items-center gap-2 rounded-[10px] text-xs transition-colors",
              collapsed ? "w-9 h-9 justify-center" : "px-2 py-2",
              location.pathname === "/settings"
                ? "text-foreground font-medium"
                : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]"
            )}
          >
            <Settings className="w-4 h-4" strokeWidth={1.75} />
            {!collapsed && "Nastavení"}
          </Link>
          <DisplayPrefsMenu direction="up" align={collapsed ? "left" : "right"} />
        </div>
        <Link
          to="/add"
          title="Nový obsah"
          className={cn(
            "flex items-center justify-center gap-2 rounded-[10px] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors",
            collapsed ? "w-9 h-9" : "w-full py-2.5"
          )}
        >
          <Plus className="w-4 h-4" />
          {!collapsed && "Nový obsah"}
        </Link>
      </div>
    </aside>
  );
}