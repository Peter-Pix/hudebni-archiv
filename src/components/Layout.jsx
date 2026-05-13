import { Outlet, Link, useLocation } from "react-router-dom";
import { Disc3, Settings, Plus, LayoutDashboard, ListMusic, BookOpen, PenLine, Megaphone, Headphones, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import GlobalPlayer from "@/components/player/GlobalPlayer";
import { usePlayerSpacer } from "@/components/player/usePlayerSpacer";
import DisplayPrefsMenu from "@/components/DisplayPrefsMenu";

const NAV_ITEMS = [
  { path: "/", label: "Katalog", icon: LayoutDashboard },
  { path: "/playlists", label: "Playlisty", icon: ListMusic },
  { path: "/lyric-studio", label: "Textové Studio", icon: PenLine },
  { path: "/social-studio", label: "Social Studio", icon: Megaphone },
  { path: "/calendar", label: "Kalendář", icon: Calendar },
  { path: "/docs", label: "Dokumentace", icon: BookOpen },
];

export default function Layout() {
  const location = useLocation();
  const playerSpacer = usePlayerSpacer();
  const isManager = location.pathname === "/manager";

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border/50 bg-sidebar p-4 fixed h-full z-20">
        <Link to="/" className="flex items-center gap-3 px-3 py-4 mb-6">
          <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center">
            <Disc3 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-sm text-foreground tracking-tight">Hudební Archiv</h1>
            <p className="text-[10px] text-muted-foreground tracking-wide uppercase">Produkce</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 relative",
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {isActive && <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-primary rounded-r" />}
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}

          {/* Billy — distinct */}
          <Link
            to="/manager"
            className={cn(
              "mt-4 flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all border",
              isManager
                ? "bg-foreground text-background border-foreground font-medium"
                : "bg-card/60 border-border text-foreground hover:bg-card"
            )}
          >
            <Headphones className="w-4 h-4" />
            Billy
            <span className={cn("ml-auto text-[9px] uppercase tracking-wider", isManager ? "opacity-70" : "text-muted-foreground")}>
              Manager
            </span>
          </Link>
        </nav>

        <div className="mt-auto pt-4 border-t border-border/50 space-y-2">
          <Link
            to="/settings"
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors",
              location.pathname === "/settings"
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Settings className="w-3.5 h-3.5" />
            Nastavení
          </Link>
          <Link
            to="/add"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nový obsah
          </Link>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-sidebar/95 backdrop-blur-xl border-b border-border/50 flex items-center justify-between px-4 z-20">
        <Link to="/" className="flex items-center gap-2">
          <Disc3 className="w-5 h-5 text-primary" />
          <span className="font-semibold text-sm">Hudební Archiv</span>
        </Link>
        <div className="flex items-center gap-2">
          <DisplayPrefsMenu />
          <Link to="/manager" className="w-8 h-8 rounded-lg bg-foreground text-background flex items-center justify-center">
            <Headphones className="w-4 h-4" />
          </Link>
          <Link to="/add" className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Plus className="w-4 h-4 text-primary-foreground" />
          </Link>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-sidebar/95 backdrop-blur-xl border-t border-border/50 flex items-center justify-around px-2 z-20">
        {NAV_ITEMS.slice(0, 4).map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 text-[10px] transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
        <Link
          to="/manager"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px]",
            isManager ? "text-primary" : "text-muted-foreground"
          )}
        >
          <Headphones className="w-5 h-5" />
          Billy
        </Link>
      </div>

      {/* Desktop top-right prefs */}
      <div className="hidden md:flex fixed top-3 right-4 z-30">
        <DisplayPrefsMenu />
      </div>

      {/* Main content */}
      <main className="flex-1 md:ml-64 min-h-screen relative">
        <div className={cn("pt-14 md:pt-12 pb-20 md:pb-0", isManager ? "" : playerSpacer)}>
          <Outlet />
        </div>
      </main>

      {/* Global persistent player */}
      {!isManager && <GlobalPlayer />}
    </div>
  );
}