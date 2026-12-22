import { useState } from 'react'
import { searchShows, IMG_BASE } from '../lib/tmdb'
import { useLanguage } from '../lib/i18n'

export default function SearchTab({ shows, onAdd }) {
  const { lang, t } = useLanguage()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    try {
      const data = await searchShows(query.trim(), lang)
      setResults(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search.placeholder}
          className="flex-1 rounded-lg bg-[var(--surface)] border border-[var(--line)] px-4 py-2.5 text-[var(--text)] placeholder-[var(--text)]/35 focus:outline-none focus:border-[var(--pink)]"
        />
        <button
          type="submit"
          className="rounded-lg bg-[var(--pink)] hover:brightness-110 text-white px-5 py-2.5 font-medium transition-colors"
        >
          {t.search.button}
        </button>
      </form>

      {loading && <p className="text-[var(--text)]/60 text-center">{t.search.searching}</p>}
      {error && <p className="text-rose-500 text-center">{error}</p>}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {results.map((show) => {
          const alreadyAdded = Boolean(shows[show.id])
          return (
            <div key={show.id} className="min-w-0">
              <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[var(--surface-2)] ring-1 ring-[var(--line)]">
                {show.poster_path && (
                  <img
                    src={IMG_BASE + show.poster_path}
                    alt={show.name}
                    className="w-full h-full object-cover"
                  />
                )}
                <button
                  onClick={() => onAdd(show)}
                  disabled={alreadyAdded}
                  aria-label={alreadyAdded ? t.search.inList : t.search.add}
                  title={alreadyAdded ? t.search.inList : t.search.add}
                  className="absolute bottom-1.5 right-1.5 w-9 h-9 rounded-full bg-[var(--pink)] disabled:bg-black/70 text-white text-xl leading-none shadow-lg flex items-center justify-center"
                >
                  {alreadyAdded ? '✓' : '+'}
                </button>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[var(--text)] truncate">{show.name}</p>
              <p className="text-[11px] text-[var(--text)]/45">
                {show.first_air_date?.slice(0, 4) || '—'}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
