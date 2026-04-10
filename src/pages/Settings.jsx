import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function Settings() {
  const navigate = useNavigate();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const user = await base44.auth.me();
        setShowAdvanced(user.show_advanced_stats || false);
      } catch {}
      setLoading(false);
    }
    load();
  }, []);

  async function toggleAdvanced(val) {
    setShowAdvanced(val);
    await base44.auth.updateMe({ show_advanced_stats: val });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-2">Nastavení</h1>
      <p className="text-sm text-muted-foreground mb-8">Přizpůsobte si zobrazení aplikace</p>

      <div className="space-y-6">
        <div className="bg-card/40 border border-border/50 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="w-4.5 h-4.5 text-primary" />
              </div>
              <div>
                <Label className="text-sm font-medium">Pokročilé statistiky</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Zobrazí celkovou délku katalogu, rozložení žánrů a nejpoužívanější tóninu
                </p>
              </div>
            </div>
            <Switch checked={showAdvanced} onCheckedChange={toggleAdvanced} />
          </div>
        </div>
      </div>
    </div>
  );
}