import { LayoutDashboard, ListMusic, PenLine, Megaphone, Calendar, BookOpen, Crown, Users, UserCircle } from "lucide-react";

export const NAV_ITEMS = [
  { path: "/", label: "Katalog", short: "Katalog", icon: LayoutDashboard },
  { path: "/playlists", label: "Playlisty", short: "Playlisty", icon: ListMusic },
  { path: "/lyric-studio", label: "Textové studio", short: "Texty", icon: PenLine },
  { path: "/social-studio", label: "Social Studio", short: "Social", icon: Megaphone },
  { path: "/calendar", label: "Kalendář", short: "Kalendář", icon: Calendar },
  { path: "/pricing", label: "Plány", short: "Plány", icon: Crown },
  { path: "/docs", label: "Dokumentace", short: "Docs", icon: BookOpen },
  { path: "/artists", label: "Umělci", short: "Umělci", icon: Users },
  { path: "/artist-profile", label: "Veřejný profil", short: "Profil", icon: UserCircle },
];