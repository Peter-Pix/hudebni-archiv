import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Wand2 } from "lucide-react";
import { formatLyrics } from "@/lib/lyricsFormatter";

export default function LyricsEditor({ lyrics, lyricsV2, lyricsV3, onChange }) {
  function handleFormat(val, key) {
    onChange(key, formatLyrics(val));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label className="text-xs text-muted-foreground">Text písně</Label>
      </div>
      <Tabs defaultValue="v1">
        <TabsList className="mb-2 bg-muted/40 h-7 text-xs">
          <TabsTrigger value="v1" className="text-xs h-6 px-3">Hlavní</TabsTrigger>
          <TabsTrigger value="v2" className="text-xs h-6 px-3">Verze 2</TabsTrigger>
          <TabsTrigger value="v3" className="text-xs h-6 px-3">Verze 3</TabsTrigger>
        </TabsList>

        {[
          { key: 'v1', field: 'lyrics', val: lyrics },
          { key: 'v2', field: 'lyrics_v2', val: lyricsV2 },
          { key: 'v3', field: 'lyrics_v3', val: lyricsV3 },
        ].map(({ key, field, val }) => (
          <TabsContent key={key} value={key} className="mt-0">
            <Textarea
              value={val || ''}
              onChange={e => onChange(field, e.target.value)}
              placeholder={key === 'v1' ? "Vložte text písně... [Verse 1]\nřádek\n\n[Chorus]\nřádek" : "Alternativní verze textu..."}
              className="bg-card/30 border-border/50 min-h-[160px] font-mono text-sm"
            />
            {(val || '').trim().length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-1.5 h-7 text-xs text-muted-foreground"
                onClick={() => handleFormat(val, field)}
              >
                <Wand2 className="w-3 h-3 mr-1.5" />
                Formátovat text
              </Button>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}