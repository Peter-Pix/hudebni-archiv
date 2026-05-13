import { Clock, Sparkles, Target, StickyNote } from "lucide-react";
import RecentTracksList from "./panel/RecentTracksList";
import QuickActions from "./panel/QuickActions";
import CurrentContext from "./panel/CurrentContext";
import ProjectNotes from "./panel/ProjectNotes";

// Minimalistic studio sidebar — focused on actionable context, not catalog dump.
export default function CatalogPanel({ tracks, albums, current, onPickTrack, onPickAlbum, onQuickPrompt }) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-5">
      <Section icon={Target} title="Aktuální">
        <CurrentContext current={current} albums={albums} />
      </Section>

      <Section icon={Sparkles} title="Rychlé akce">
        <QuickActions onAction={onQuickPrompt} />
      </Section>

      <Section icon={Clock} title="Naposled otevřené">
        <RecentTracksList
          tracks={tracks}
          albums={albums}
          onPickTrack={onPickTrack}
          onPickAlbum={onPickAlbum}
        />
      </Section>

      <Section icon={StickyNote} title="Poznámky">
        <ProjectNotes />
      </Section>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <div className="flex items-center gap-1.5 mb-2 px-1">
        <Icon className="w-3 h-3 text-muted-foreground/70" />
        <h3 className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">{title}</h3>
      </div>
      {children}
    </section>
  );
}