import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Megaphone } from "lucide-react";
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
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
          <Megaphone className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Social Studio</h1>
          <p className="text-xs text-muted-foreground">AI-powered tvorba obsahu pro sociální sítě</p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 bg-muted/50">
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