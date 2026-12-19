import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { LanguageProvider } from './i18n'
import { AboutPage } from './pages/AboutPage'
import { ArchiveDetailPage } from './pages/ArchiveDetailPage'
import { ArchivePage } from './pages/ArchivePage'
import { CreateRoomPage } from './pages/CreateRoomPage'
import { DemoPage } from './pages/DemoPage'
import { HomePage } from './pages/HomePage'
import { ModeratorPage } from './pages/ModeratorPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RoomPage } from './pages/RoomPage'
import { ScreenPage } from './pages/ScreenPage'

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/buat" element={<CreateRoomPage />} />
            <Route path="/arsip" element={<ArchivePage />} />
            <Route path="/arsip/:code" element={<ArchiveDetailPage />} />
            <Route path="/demo" element={<DemoPage />} />
            <Route path="/tentang" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="/r/:code" element={<RoomPage />} />
          <Route path="/r/:code/moderator" element={<ModeratorPage />} />
          <Route path="/r/:code/layar" element={<ScreenPage />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  )
}
