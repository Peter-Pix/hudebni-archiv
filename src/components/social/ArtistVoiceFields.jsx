import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function ArtistVoiceFields({ form, setForm }) {
  const setText = key => e => setForm(f => ({ ...f, [key]: e.target.value }));
  const setList = key => e =>
    setForm(f => ({ ...f, [key]: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }));

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-muted-foreground mb-1.5">Kdo je umělec</p>
        <Textarea
          value={form.summary || ""}
          onChange={setText("summary")}
          placeholder="O čem píše, čím je jiný, jak ho má posluchač poznat."
          className="bg-card/30 border-border/50 min-h-[90px] text-sm"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Tón a jazyk</p>
          <Input
            value={form.tone || ""}
            onChange={setText("tone")}
            placeholder="přímočarý, ironický, bez patosu"
            className="bg-card/30 border-border/50 h-9 text-sm"
          />
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Vizuální styl</p>
          <Input
            value={form.visual_style || ""}
            onChange={setText("visual_style")}
            placeholder="noční ulice, jedna lampa, statický záběr"
            className="bg-card/30 border-border/50 h-9 text-sm"
          />
        </div>
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-1.5">Témata (odděl čárkou)</p>
        <Input
          value={(form.themes || []).join(", ")}
          onChange={setList("themes")}
          placeholder="samota, město, peníze"
          className="bg-card/30 border-border/50 h-9 text-sm"
        />
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-1.5">Typické obraty (odděl čárkou)</p>
        <Input
          value={(form.signature_phrases || []).join(", ")}
          onChange={setList("signature_phrases")}
          placeholder="fráze, které používá pořád"
          className="bg-card/30 border-border/50 h-9 text-sm"
        />
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-1.5">Postoj</p>
        <Textarea
          value={form.attitude || ""}
          onChange={setText("attitude")}
          placeholder="Jak se staví ke světu a k sobě."
          className="bg-card/30 border-border/50 min-h-[70px] text-sm"
        />
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-1.5">Čemu se vyhnout</p>
        <Textarea
          value={form.avoid || ""}
          onChange={setText("avoid")}
          placeholder="Co by znělo jako někdo jiný."
          className="bg-card/30 border-border/50 min-h-[70px] text-sm"
        />
      </div>
    </div>
  );
}