import { Outlet, Link, useLocation } from "react-router-dom";
import { Disc3, Settings, Plus, LayoutDashboard, Clock, ListMusic, BookOpen, PenLine, Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";
import GlobalPlayer from "@/components/player/GlobalPlayer";
import { usePlayerSpacer } from "@/components/player/usePlayerSpacer";

const NAV_ITEMS = [
  { path: "/", label: "Diskografie", icon: LayoutDashboard },
  { path: "/timeline", label: "Časová osa", icon: Clock },
  { path: "/playlists", label: "Playlisty", icon: ListMusic },
  { path: "/lyric-studio", label: "Textové Studio", icon: PenLine },
  { path: "/social-studio", label: "Social Studio", icon: Megaphone },
  { path: "/docs", label: "Dokumentace", icon: BookOpen },
  { path: "/settings", label: "Nastavení", icon: Settings },
];

export default function Layout() {
  const location = useLocation();
  const playerSpacer = usePlayerSpacer();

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
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-border/50">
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
          <Link to="/add" className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Plus className="w-4 h-4 text-primary-foreground" />
          </Link>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-sidebar/95 backdrop-blur-xl border-t border-border/50 flex items-center justify-around px-4 z-20">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 text-xs transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Main content */}
      <main className="flex-1 md:ml-64 min-h-screen">
        <div className={cn("pt-14 md:pt-0 pb-20 md:pb-0", playerSpacer)}>
          <Outlet />
        </div>
      </main>

      {/* Global persistent player */}
      <GlobalPlayer />
    </div>
  );
}