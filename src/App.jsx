import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AddContent from './pages/AddContent';
import TrackDetail from './pages/TrackDetail';
import AlbumDetail from './pages/AlbumDetail';
import AddAlbumTrack from './pages/AddAlbumTrack';
import EditTrack from './pages/EditTrack';
import Settings from './pages/Settings';
import Timeline from './pages/Timeline';
import Playlists from './pages/Playlists';
import PlaylistDetail from './pages/PlaylistDetail';
import Documentation from './pages/Documentation';
import EditAlbum from './pages/EditAlbum';
import LyricStudio from './pages/LyricStudio';
import SocialStudio from './pages/SocialStudio';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/add" element={<AddContent />} />
        <Route path="/track/:id" element={<TrackDetail />} />
        <Route path="/track/:id/edit" element={<EditTrack />} />
        <Route path="/album/:id" element={<AlbumDetail />} />
        <Route path="/album/:albumId/add-track" element={<AddAlbumTrack />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/playlists" element={<Playlists />} />
        <Route path="/playlist/:id" element={<PlaylistDetail />} />
        <Route path="/docs" element={<Documentation />} />
        <Route path="/album/:id/edit" element={<EditAlbum />} />
        <Route path="/lyric-studio/:trackId" element={<LyricStudio />} />
        <Route path="/lyric-studio" element={<LyricStudio />} />
        <Route path="/social-studio" element={<SocialStudio />} />
        <Route path="*" element={<PageNotFound />} />
      </Route>
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App