import { LayoutDashboard, ListMusic, PenLine, Megaphone, Calendar, BookOpen } from "lucide-react";

export const NAV_ITEMS = [
  { path: "/", label: "Katalog", short: "Katalog", icon: LayoutDashboard },
  { path: "/playlists", label: "Playlisty", short: "Playlisty", icon: ListMusic },
  { path: "/lyric-studio", label: "Textové Studio", short: "Texty", icon: PenLine },
  { path: "/social-studio", label: "Social Studio", short: "Social", icon: Megaphone },
  { path: "/calendar", label: "Kalendář", short: "Kalendář", icon: Calendar },
  { path: "/docs", label: "Dokumentace", short: "Docs", icon: BookOpen },
];