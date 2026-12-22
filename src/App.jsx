import { useEffect, useState } from 'react'
import SearchTab from './components/SearchTab'
import MyShowsTab from './components/MyShowsTab'
import StatsTab from './components/StatsTab'
import ShowDetail from './components/ShowDetail'
import Auth from './components/Auth'
import ResetPassword from './components/ResetPassword'
import ProfileTab from './components/ProfileTab'
import PeopleTab from './components/PeopleTab'
import WelcomeModal from './components/WelcomeModal'
import { supabase } from './lib/supabaseClient'

import {
  fetchShowsForUser,
  insertShow,
  deleteShow,
  updateWatched,
  updateWatchedAndRewatch,
  updateFavorite,
} from './lib/showsApi'
import { toggleEpisode, setSeasonWatched } from './lib/storage'
import { useLanguage } from './lib/i18n'

const ICONS = {
  shows: 'M4 7h16v12H4zM8 3l4 4 4-4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  stats: 'M5 20v-8M12 20V4M19 20v-5',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .7 3 2.8 3 6',
  profile: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-3.9 3.1-7 7-7s7 3.1 7 7',
}

function App() {
  const { t } = useLanguage()
  const [session, setSession] = useState(undefined)
  const [shows, setShows] = useState({})
  const [tab, setTab] = useState('shows')
  const [selectedId, setSelectedId] = useState(null)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [showWelcome, setShowWelcome] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchShowsForUser(session.user.id).then(setShows).catch(console.error)
      if (!localStorage.getItem('zzslog:welcomeSeen')) {
        setShowWelcome(true)
      }
    } else {
      setShows({})
    }
  }, [session])

  function handleCloseWelcome() {
    localStorage.setItem('zzslog:welcomeSeen', '1')
    setShowWelcome(false)
  }

  if (session === undefined) {
    return <div className="min-h-svh bg-[var(--bg)]" />
  }

  if (passwordRecovery) {
    return <ResetPassword onDone={() => setPasswordRecovery(false)} />
  }

  if (!session) {
    return <Auth />
  }

  async function handleAdd(show) {
    const saved = await insertShow(session.user.id, show)
    setShows((prev) => ({ ...prev, [saved.id]: saved }))
    return saved
  }

  async function handleAddFromSearch(show) {
    const saved = await handleAdd(show)
    setSelectedId(saved.id)
  }

  async function handleRemove(showId) {
    await deleteShow(showId)
    setShows((prev) => {
      const next = { ...prev }
      delete next[showId]
      return next
    })
    setSelectedId(null)
  }

  async function handleToggleEpisode(showId, seasonNumber, episodeNumber) {
    const next = toggleEpisode(shows, showId, seasonNumber, episodeNumber)
    setShows(next)
    await updateWatched(showId, next[showId].watched)
  }

  async function handleSetSeasonWatched(showId, seasonNumber, episodeNumbers, watched) {
    const next = setSeasonWatched(shows, showId, seasonNumber, episodeNumbers, watched)
    setShows(next)
    await updateWatched(showId, next[showId].watched)
  }

  async function handleMarkAllWatched(showId, watchedMap, rewatchCount) {
    setShows((prev) => ({
      ...prev,
      [showId]: { ...prev[showId], watched: watchedMap, rewatchCount },
    }))
    await updateWatchedAndRewatch(showId, watchedMap, rewatchCount)
  }

  async function handleToggleFavorite(showId, isFavorite) {
    setShows((prev) => ({
      ...prev,
      [showId]: { ...prev[showId], isFavorite },
    }))
    await updateFavorite(showId, isFavorite)
  }

  const selectedShow = selectedId ? shows[selectedId] : null

  const TABS = [
    { id: 'shows', label: t.tabs.shows },
    { id: 'search', label: t.tabs.search },
    { id: 'stats', label: t.tabs.stats },
    { id: 'people', label: t.tabs.people },
    { id: 'profile', label: t.tabs.profile },
  ]

  return (
    <div className="min-h-svh flex flex-col bg-[var(--bg)]">
      <header className="px-4 py-3 sticky top-0 bg-[var(--bg)]/90 backdrop-blur border-b border-[var(--line)] z-10 flex items-baseline gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.appName}
          <span className="text-[var(--pink)]">.</span>
        </h1>
        <span className="text-xs text-[var(--text)]/45">{t.greeting}</span>
      </header>

      <main className="flex-1 pb-20">
        {tab === 'search' && <SearchTab shows={shows} onAdd={handleAddFromSearch} />}
        {tab === 'shows' && (
          <MyShowsTab
            shows={shows}
            onSelect={(show) => setSelectedId(show.id)}
            onToggleEpisode={handleToggleEpisode}
          />
        )}
        {tab === 'stats' && <StatsTab shows={shows} />}
        {tab === 'people' && (
          <PeopleTab myId={session.user.id} myShows={shows} onAdd={handleAdd} />
        )}
        {tab === 'profile' && <ProfileTab email={session.user.email} myId={session.user.id} />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--line)] flex pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tabItem) => (
          <button
            key={tabItem.id}
            onClick={() => setTab(tabItem.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors ${
              tab === tabItem.id ? 'text-[var(--pink)]' : 'text-[var(--text)]/40'
            }`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={ICONS[tabItem.id]} />
            </svg>
            {tabItem.label}
          </button>
        ))}
      </nav>

      {selectedShow && (
        <ShowDetail
          show={selectedShow}
          onClose={() => setSelectedId(null)}
          onRemove={handleRemove}
          onToggleEpisode={handleToggleEpisode}
          onSetSeasonWatched={handleSetSeasonWatched}
          onMarkAllWatched={handleMarkAllWatched}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {showWelcome && <WelcomeModal onClose={handleCloseWelcome} />}
    </div>
  )
}

export default App
