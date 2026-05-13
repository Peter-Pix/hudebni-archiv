import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Megaphone } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PostGeneratorTab from "@/components/social/PostGeneratorTab";
import CampaignsTab from "@/components/social/CampaignsTab";
import ContentBankTab from "@/components/social/ContentBankTab";
import AdvisorPanel from "@/components/AdvisorPanel.jsx";

export default function SocialStudio() {
  const [searchParams] = useSearchParams();
  const preselectTrackId = searchParams.get("track");
  const [tab, setTab] = useState("generator");

  return (
    <>
    <AdvisorPanel context={{ page: "social_studio", preselected_track: preselectTrackId || null, tab }} />
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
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
          <TabsTrigger value="campaigns">Kampaně</TabsTrigger>
          <TabsTrigger value="bank">Content Bank</TabsTrigger>
        </TabsList>

        <TabsContent value="generator">
          <PostGeneratorTab preselectTrackId={preselectTrackId} />
        </TabsContent>

        <TabsContent value="campaigns">
          <CampaignsTab />
        </TabsContent>

        <TabsContent value="bank">
          <ContentBankTab />
        </TabsContent>
      </Tabs>
    </div>
    </>
  );
}