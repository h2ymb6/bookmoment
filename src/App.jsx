import { useState } from 'react';
import Entrance from './components/Entrance';
import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './components/Toast';
import Confetti from './components/Confetti';
import { BadgePopup } from './components/Badges';
import Celebrator from './components/Celebrator';
import Layout from './components/Layout';
import Home from './pages/Home';
import Library from './pages/Library';
import BookDetail from './pages/BookDetail';
import Stats from './pages/Stats';
import CalendarPage from './pages/CalendarPage';
import Settings from './pages/Settings';
import Achievements from './pages/Achievements';

const Story = lazy(() => import('./pages/Story'));
const StoryLoading = () => (
  <div className="story-loading"><span />나의 독서 무비를 준비하는 중…</div>
);

export default function App() {
  const [welcome, setWelcome] = useState(() => ['', '#', '#/'].includes(window.location.hash));
  if (welcome) return <Entrance onEnter={() => setWelcome(false)} />;

  return (
    <DataProvider>
      <ToastProvider>
      <Confetti />
      <Celebrator />
      <BadgePopup />
      <HashRouter>
        <Routes>
          <Route path="story" element={<Suspense fallback={<StoryLoading />}><Story /></Suspense>} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="library" element={<Library />} />
            <Route path="books/:id" element={<BookDetail />} />
            <Route path="stats" element={<Stats />} />
            <Route path="achievements" element={<Achievements />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      </ToastProvider>
    </DataProvider>
  );
}
