import { Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function ShareSoonModal({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <div className="flex flex-col items-center text-center gap-3 pt-2">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <DialogHeader className="items-center text-center sm:text-center">
            <DialogTitle>Sdílení připravujeme</DialogTitle>
            <DialogDescription>
              Brzy budeš moct skladbu sdílet s ostatními a nechat si ji ohodnotit. Na této funkci ještě pracujeme.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={onClose} className="w-full mt-1">Dobře</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}