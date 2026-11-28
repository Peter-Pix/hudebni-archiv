import { Instagram, Music2, Youtube, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProfileHeader({ profile }) {
  const initial = (profile.display_name || "?").charAt(0).toUpperCase();
  return (
    <div className="relative">
      <div className="h-32 sm:h-44 rounded-3xl bg-gradient-to-br from-primary/25 via-primary/10 to-transparent border border-border/40" />
      <div className="px-4 sm:px-8 -mt-14 sm:-mt-16 flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-background bg-card overflow-hidden shrink-0">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary/15 text-primary text-3xl font-bold">{initial}</div>
          )}
        </div>
        <div className="flex-1 min-w-0 pb-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{profile.display_name}</h1>
          {profile.location && (
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5" />{profile.location}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 pb-1 flex-wrap">
          {profile.instagram_url && (
            <a href={profile.instagram_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5"><Instagram className="w-3.5 h-3.5" />Instagram</Button>
            </a>
          )}
          {profile.spotify_url && (
            <a href={profile.spotify_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5"><Music2 className="w-3.5 h-3.5" />Spotify</Button>
            </a>
          )}
          {profile.youtube_url && (
            <a href={profile.youtube_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5"><Youtube className="w-3.5 h-3.5" />YouTube</Button>
            </a>
          )}
        </div>
      </div>
      {profile.bio && (
        <p className="px-4 sm:px-8 mt-4 text-sm text-foreground/80 leading-relaxed whitespace-pre-line max-w-2xl">{profile.bio}</p>
      )}
    </div>
  );
}