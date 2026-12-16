import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Check, Sparkles, Megaphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import MonthGrid from "@/components/calendar/MonthGrid";
import UnscheduledSidebar from "@/components/calendar/UnscheduledSidebar";
import PillDetailPopup from "@/components/calendar/PillDetailPopup";
import { CZECH_MONTHS } from "@/lib/calendarUtils";

export default function ReleaseCalendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [posts, setPosts] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [selected, setSelected] = useState(null);
  const [campaignFilter, setCampaignFilter] = useState(
    () => new URLSearchParams(window.location.search).get("campaign") || ""
  );

  async function loadData() {
    const [tr, al, po, mi, ca] = await Promise.all([
      base44.entities.Track.list(),
      base44.entities.Album.list(),
      base44.entities.ContentPost.list("-created_date"),
      base44.entities.ReleaseMilestone.list("-created_date"),
      base44.entities.ContentCampaign.list("-created_date")
    ]);
    setTracks(tr);
    setAlbums(al);
    setPosts(po);
    setMilestones(mi);
    setCampaigns(ca);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  const albumMap = useMemo(() => {
    const m = {};
    albums.forEach(a => { m[a.id] = a; });
    return m;
  }, [albums]);

  // Build calendar items (with effective release_date)
  const allItems = useMemo(() => {
    const trackItems = tracks.map(t => {
      const effective = t.release_date || (t.album_id ? albumMap[t.album_id]?.release_date : null);
      return {
        type: "track",
        title: t.title,
        data: { ...t, release_date: effective, _own_date: t.release_date }
      };
    });
    const albumItems = albums.map(a => ({
      type: "album",
      title: a.title,
      data: a
    }));
    const postItems = posts.map(p => ({
      type: "post",
      title: p.hook || p.caption || "Příspěvek",
      data: { ...p, release_date: p.scheduled_date }
    }));
    const milestoneItems = milestones.map(m => ({
      type: "milestone",
      title: m.title,
      data: { ...m, release_date: m.scheduled_date }
    }));
    const campaignItems = campaigns.map(c => ({
      type: "campaign",
      title: c.name,
      data: c
    }));
    return [...albumItems, ...campaignItems, ...trackItems, ...postItems, ...milestoneItems];
  }, [tracks, albums, albumMap, posts, milestones, campaigns]);

  const activeCampaign = campaignFilter ? campaigns.find(c => c.id === campaignFilter) : null;

  const visibleItems = useMemo(() => {
    if (!activeCampaign) return allItems;
    return allItems.filter(it => {
      if (it.type === "campaign") return it.data.id === activeCampaign.id;
      if (it.data.campaign_id) return it.data.campaign_id === activeCampaign.id;
      if (it.type === "track") return it.data.id === activeCampaign.track_id;
      if (it.type === "album") return it.data.id === activeCampaign.album_id;
      return false;
    });
  }, [allItems, activeCampaign]);

  const scheduled = visibleItems.filter(it => it.data.release_date);
  const unscheduled = visibleItems.filter(it => !it.data.release_date);

  function clearCampaignFilter() {
    setCampaignFilter("");
    window.history.replaceState({}, "", "/calendar");
  }

  function showToast(text) {
    setToast(text);
    setTimeout(() => setToast(null), 2000);
  }

  function handleDragStart(e, item) {
    e.dataTransfer.setData("text/plain", JSON.stringify({ type: item.type, id: item.data.id }));
    e.dataTransfer.effectAllowed = "move";
  }

  async function handleDrop(e, iso) {
    e.preventDefault();
    try {
      const payload = JSON.parse(e.dataTransfer.getData("text/plain"));
      if (payload.type === "post") {
        await base44.entities.ContentPost.update(payload.id, { scheduled_date: iso, status: "scheduled" });
      } else if (payload.type === "track") {
        await base44.entities.Track.update(payload.id, { release_date: iso });
      } else if (payload.type === "milestone") {
        await base44.entities.ReleaseMilestone.update(payload.id, { scheduled_date: iso });
      } else if (payload.type === "campaign") {
        await base44.entities.ContentCampaign.update(payload.id, { release_date: iso });
      } else {
        await base44.entities.Album.update(payload.id, { release_date: iso });
      }
      await loadData();
      showToast("Uloženo");
    } catch (err) {
      console.error(err);
    }
  }

  function goPrev() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  }
  function goNext() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  }
  function goToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  }

  return (
    <div className="px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
          <CalendarIcon className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Kalendář vydání</h1>
          <p className="text-xs text-muted-foreground">Vydání, posty a milníky — přetáhni na den</p>
        </div>
        <Link
          to="/social-studio?tab=planner"
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Naplánovat s AI
        </Link>
      </div>

      {activeCampaign && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-800 border border-orange-500/30">
            <Megaphone className="w-3 h-3" />
            {activeCampaign.name}
            <button onClick={clearCampaignFilter} className="hover:text-foreground">
              <X className="w-3 h-3" />
            </button>
          </span>
          <span className="text-[11px] text-muted-foreground">jen položky této kampaně</span>
        </div>
      )}

      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goPrev} className="h-8 w-8">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <h2 className="text-lg font-semibold min-w-[180px] text-center">
            {CZECH_MONTHS[month]} {year}
          </h2>
          <Button variant="outline" size="icon" onClick={goNext} className="h-8 w-8">
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={goToday} className="ml-2">
            Dnes
          </Button>
        </div>

        <div className="flex items-center gap-3 text-[10px] text-muted-foreground uppercase tracking-wider">
          <LegendDot className="bg-violet-500/30" label="Post" />
          <LegendDot className="bg-sky-500/30" label="Milník" />
          <LegendDot className="bg-orange-500/30" label="Kampaň" />
          <LegendDot className="bg-rose-500/30" label="Album" />
          <LegendDot className="bg-teal-500/30" label="Released" />
          <LegendDot className="bg-amber-500/30" label="Planned" />
          <LegendDot className="bg-muted/60" label="In progress" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4">
          <MonthGrid
            year={year}
            month={month}
            items={scheduled}
            onDragStart={handleDragStart}
            onDrop={handleDrop}
            onPillClick={setSelected}
          />

          <aside className="bg-card/30 border border-border/40 rounded-xl p-4 h-fit">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Nenaplánováno ({unscheduled.length})
            </h3>
            <UnscheduledSidebar items={unscheduled} onDragStart={handleDragStart} />
          </aside>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-foreground text-background px-4 py-2 rounded-lg text-sm shadow-lg flex items-center gap-2 z-50">
          <Check className="w-4 h-4" />
          {toast}
        </div>
      )}

      {selected && (
        <PillDetailPopup
          item={selected}
          albumMap={albumMap}
          onClose={() => setSelected(null)}
          onUpdated={loadData}
        />
      )}
    </div>
  );
}

function LegendDot({ className, label }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`w-2.5 h-2.5 rounded-sm ${className}`} />
      {label}
    </span>
  );
}