import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PostGeneratorTab from "@/components/social/PostGeneratorTab";
import CampaignsTab from "@/components/social/CampaignsTab";
import ContentBankTab from "@/components/social/ContentBankTab";
import ArtistVoicePanel from "@/components/social/ArtistVoicePanel";
import ReleasePlannerWizard from "@/components/planner/ReleasePlannerWizard";
import Advisor from "@/components/Advisor.jsx";

const TABS = [
  { value: "generator", label: "Generátor postů" },
  { value: "planner", label: "Plánovač vydání" },
  { value: "campaigns", label: "Kampaně" },
  { value: "bank", label: "Content Bank" },
  { value: "voice", label: "Umělec" },
];

export default function SocialStudio() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectTrackId = searchParams.get("track");
  const preselectReleaseDate = searchParams.get("release_date") || "";
  const preselectAlbumId = searchParams.get("album_id") || "";
  const initialTab = searchParams.get("tab") || "generator";
  const [tab, setTab] = useState(initialTab);

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12 relative">
      <header className="mb-8 sm:mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70 mb-3">
          Tvorba obsahu
        </p>
        <h1 className="font-display text-[clamp(2.5rem,11vw,3.75rem)] leading-[1.02] tracking-[-0.02em] font-medium">
          Social Studio
        </h1>
        <p className="text-[15px] text-muted-foreground mt-3 max-w-[52ch] leading-relaxed">
          AI tvorba obsahu pro sociální sítě
        </p>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-8 w-full items-end justify-start gap-0 rounded-none border-b border-border bg-transparent p-0 h-auto overflow-x-auto no-scrollbar">
          {TABS.map((t, i) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="relative -mb-px rounded-none border-b-2 border-transparent bg-transparent px-0 pb-3 pt-1 mr-5 sm:mr-7 text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-primary"
            >
              <span className="mr-1.5 text-[11px] font-semibold tabular-nums text-muted-foreground/50">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display text-[17px] sm:text-lg tracking-[-0.01em]">{t.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="generator">
          <PostGeneratorTab preselectTrackId={preselectTrackId} />
        </TabsContent>

        <TabsContent value="planner">
          <ReleasePlannerWizard
            defaultReleaseDate={preselectReleaseDate}
            defaultAlbumId={preselectAlbumId}
            defaultTrackId={preselectTrackId}
            onSavedRedirect={() => navigate("/calendar")}
          />
        </TabsContent>

        <TabsContent value="campaigns">
          <CampaignsTab />
        </TabsContent>

        <TabsContent value="bank">
          <ContentBankTab />
        </TabsContent>

        <TabsContent value="voice">
          <ArtistVoicePanel />
        </TabsContent>
      </Tabs>

      <Advisor context={`Social Studio, záložka: ${TABS.find(t => t.value === tab)?.label || tab}${preselectTrackId ? ", skladba: " + preselectTrackId : ""}`} />
    </div>
  );
}