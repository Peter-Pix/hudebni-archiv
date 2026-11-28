import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PostGeneratorTab from "@/components/social/PostGeneratorTab";
import CampaignsTab from "@/components/social/CampaignsTab";
import ContentBankTab from "@/components/social/ContentBankTab";
import ReleasePlannerWizard from "@/components/planner/ReleasePlannerWizard";
import Advisor from "@/components/Advisor.jsx";

export default function SocialStudio() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectTrackId = searchParams.get("track");
  const preselectReleaseDate = searchParams.get("release_date") || "";
  const preselectAlbumId = searchParams.get("album_id") || "";
  const initialTab = searchParams.get("tab") || "generator";
  const [tab, setTab] = useState(initialTab);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 relative">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Social Studio</h1>
        <p className="text-sm text-muted-foreground/70 mt-1">AI tvorba obsahu pro sociální sítě</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 bg-muted/50 w-full justify-start overflow-x-auto">
          <TabsTrigger value="generator">Generátor postů</TabsTrigger>
          <TabsTrigger value="planner">Plánovač vydání</TabsTrigger>
          <TabsTrigger value="campaigns">Kampaně</TabsTrigger>
          <TabsTrigger value="bank">Content Bank</TabsTrigger>
        </TabsList>

        <TabsContent value="generator">
          <PostGeneratorTab preselectTrackId={preselectTrackId} />
        </TabsContent>

        <TabsContent value="planner">
          <ReleasePlannerWizard
            defaultReleaseDate={preselectReleaseDate}
            defaultAlbumId={preselectAlbumId}
            onSavedRedirect={() => navigate("/calendar")}
          />
        </TabsContent>

        <TabsContent value="campaigns">
          <CampaignsTab />
        </TabsContent>

        <TabsContent value="bank">
          <ContentBankTab />
        </TabsContent>
      </Tabs>

      <Advisor context={`Social Studio, tab: ${tab}, track: ${preselectTrackId || 'žádný'}`} />
    </div>
  );
}