import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { AIProvider } from '@/context/AIContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AddContent from './pages/AddContent';
import TrackDetail from './pages/TrackDetail';
import AlbumDetail from './pages/AlbumDetail';
import AddAlbumTrack from './pages/AddAlbumTrack';
import EditTrack from './pages/EditTrack';
import Settings from './pages/Settings.jsx';
import Playlists from './pages/Playlists';
import PlaylistDetail from './pages/PlaylistDetail';
import Documentation from './pages/Documentation';
import EditAlbum from './pages/EditAlbum';
import LyricStudio from './pages/LyricStudio';
import SocialStudio from './pages/SocialStudio';
import Manager from './pages/Manager';
import ReleaseCalendar from './pages/ReleaseCalendar.jsx';
import Pricing from './pages/Pricing';
import Admin from './pages/Admin';
import Landing from './pages/Landing';
import ArtistProfile from './pages/ArtistProfile';
import ArtistsDirectory from './pages/ArtistsDirectory';
import ArtistSettings from './pages/ArtistSettings';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Visitors who aren't signed in see the public landing page and public artist pages
  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/artist/:slug" element={<ArtistProfile />} />
        <Route path="/artists" element={<ArtistsDirectory />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/artist/:slug" element={<ArtistProfile />} />
      <Route path="/artists" element={<ArtistsDirectory />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/add" element={<AddContent />} />
        <Route path="/track/:id" element={<TrackDetail />} />
        <Route path="/track/:id/edit" element={<EditTrack />} />
        <Route path="/album/:id" element={<AlbumDetail />} />
        <Route path="/album/:albumId/add-track" element={<AddAlbumTrack />} />
        <Route path="/album/:id/edit" element={<EditAlbum />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/playlists" element={<Playlists />} />
        <Route path="/playlist/:id" element={<PlaylistDetail />} />
        <Route path="/docs" element={<Documentation />} />
        <Route path="/lyric-studio/:trackId" element={<LyricStudio />} />
        <Route path="/lyric-studio" element={<LyricStudio />} />
        <Route path="/social-studio" element={<SocialStudio />} />
        <Route path="/manager" element={<Manager />} />
        <Route path="/calendar" element={<ReleaseCalendar />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/artist-profile" element={<ArtistSettings />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<PageNotFound />} />
      </Route>
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <AIProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AIProvider>
    </AuthProvider>
  )
}

export default App