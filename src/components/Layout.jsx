import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import GlobalPlayer from "@/components/player/GlobalPlayer";
import { usePlayerSpacer } from "@/components/player/usePlayerSpacer";
import Sidebar from "@/components/layout/Sidebar";
import MobileHeader from "@/components/layout/MobileHeader";
import MobileBottomNav from "@/components/layout/MobileBottomNav";

export default function Layout() {
  const location = useLocation();
  const playerSpacer = usePlayerSpacer();
  const isManager = location.pathname === "/manager";
  const isStudio = location.pathname.startsWith("/lyric-studio");
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar_collapsed") === "1");

  function toggleSidebar() {
    setCollapsed(c => {
      localStorage.setItem("sidebar_collapsed", c ? "0" : "1");
      return !c;
    });
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      {!isStudio && <MobileHeader />}
      <MobileBottomNav />

      {/* Main content */}
      <main className={cn(
        "flex-1 min-h-screen relative transition-[margin] duration-200 min-w-0",
        collapsed ? "md:ml-[68px]" : "md:ml-64"
      )}>
        <div className={cn(
          isStudio ? "pt-0" : "pt-[calc(3.5rem+env(safe-area-inset-top))] md:pt-0",
          "pb-24 md:pb-0",
          isManager ? "" : playerSpacer
        )}>
          <Outlet />
        </div>
      </main>

      {/* Global persistent player */}
      {!isManager && <GlobalPlayer />}
    </div>
  );
}