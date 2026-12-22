import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useLanguage } from '../lib/i18n'
import { listProfiles, fetchWallMessages, updateNickname, displayName } from '../lib/socialApi'
import { fetchShowsForUser } from '../lib/showsApi'
import { IMG_BASE } from '../lib/tmdb'

export default function ProfileTab({ email, myId }) {
  const { lang, setLang, t } = useLanguage()
  const [messages, setMessages] = useState([])
  const [profiles, setProfiles] = useState([])
  const [nickname, setNickname] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)
  const [favorites, setFavorites] = useState([])

  useEffect(() => {
    Promise.all([fetchWallMessages(myId), listProfiles(), fetchShowsForUser(myId)]).then(
      ([msgs, profs, showsMap]) => {
        setMessages(msgs)
        setProfiles(profs)
        setNickname(profs.find((p) => p.id === myId)?.nickname ?? '')
        setFavorites(Object.values(showsMap).filter((s) => s.isFavorite))
      },
    )
  }, [myId])

  function authorLabel(authorId) {
    return displayName(profiles.find((p) => p.id === authorId))
  }

  async function handleSaveNickname(e) {
    e.preventDefault()
    const updated = await updateNickname(myId, nickname)
    setProfiles((prev) => prev.map((p) => (p.id === myId ? updated : p)))
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1500)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-4 mb-4">
        <p className="text-xs text-[var(--text)]/50 mb-1">{t.profile.emailLabel}</p>
        <p className="text-sm font-medium text-[var(--text)]">{email}</p>
      </div>

      <form
        onSubmit={handleSaveNickname}
        className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-4 mb-4"
      >
        <p className="text-xs text-[var(--text)]/50 mb-2">{t.profile.nicknameLabel}</p>
        <div className="flex gap-2">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder={t.profile.nicknamePlaceholder}
            className="flex-1 rounded-lg bg-[var(--surface)] border border-[var(--line)] px-3 py-2 text-sm text-[var(--text)] placeholder-[var(--text)]/35 focus:outline-none focus:border-[var(--pink)]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--pink)] hover:bg-[var(--pink)]/85 text-white px-4 py-2 text-sm font-medium transition-colors"
          >
            {savedFlash ? t.profile.nicknameSaved : t.profile.nicknameSave}
          </button>
        </div>
      </form>

      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-4 mb-4">
        <p className="text-xs text-[var(--text)]/50 mb-2">{t.profile.language}</p>
        <div className="flex gap-2">
          <button
            onClick={() => setLang('tr')}
            className={`flex-1 py-2 rounded-md text-sm border transition-colors ${
              lang === 'tr'
                ? 'bg-[var(--pink)] border-[var(--pink)] text-white'
                : 'border-[var(--line)] text-[var(--text)] hover:border-[var(--pink)]'
            }`}
          >
            Türkçe
          </button>
          <button
            onClick={() => setLang('en')}
            className={`flex-1 py-2 rounded-md text-sm border transition-colors ${
              lang === 'en'
                ? 'bg-[var(--pink)] border-[var(--pink)] text-white'
                : 'border-[var(--line)] text-[var(--text)] hover:border-[var(--pink)]'
            }`}
          >
            English
          </button>
        </div>
      </div>

      <button
        onClick={() => supabase.auth.signOut()}
        className="w-full rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 py-2.5 font-medium transition-colors mb-6"
      >
        {t.profile.signOut}
      </button>

      <h3 className="text-sm font-semibold text-[var(--text)]/60 mb-2">{t.profile.favoritesTitle}</h3>
      {favorites.length > 0 ? (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mb-6">
          {favorites.map((show) => (
            <div
              key={show.id}
              title={show.name}
              className="aspect-[2/3] rounded-md overflow-hidden bg-[var(--surface-2)] border border-[var(--line)]"
            >
              {show.poster_path && (
                <img
                  src={IMG_BASE + show.poster_path}
                  alt={show.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[var(--text)]/40 text-sm mb-6">{t.profile.favoritesEmpty}</p>
      )}

      <h3 className="text-sm font-semibold text-[var(--text)]/60 mb-1">{t.people.wallTitle}</h3>
      <p className="text-xs text-[var(--text)]/40 mb-3">⚠️ {t.people.wallWarning}</p>
      <div className="flex flex-col gap-2">
        {messages.map((m) => (
          <div
            key={m.id}
            className="bg-[var(--pink-soft)]/10 border border-[var(--line)] rounded-lg px-3 py-2"
          >
            <p className="text-[10px] text-[var(--text)]/40 mb-0.5">{authorLabel(m.author_id)}</p>
            <p className="text-sm text-[var(--text)]">{m.text}</p>
          </div>
        ))}
        {messages.length === 0 && (
          <p className="text-[var(--text)]/40 text-sm">{t.people.noMessages}</p>
        )}
      </div>

      <p className="text-[10px] text-[var(--text)]/35 text-center mt-8">
        {t.profile.tmdbAttribution}
      </p>
    </div>
  )
}
