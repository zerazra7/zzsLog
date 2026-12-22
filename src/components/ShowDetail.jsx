import { useEffect, useState } from 'react'
import { getShowDetails, getSeasonDetails } from '../lib/tmdb'
import { countWatchedEpisodes, allEpisodesWatchedMap } from '../lib/storage'
import { useLanguage } from '../lib/i18n'

export default function ShowDetail({
  show,
  onToggleEpisode,
  onSetSeasonWatched,
  onMarkAllWatched,
  onToggleFavorite,
  onRemove,
  onClose,
}) {
  const { lang, t } = useLanguage()
  const [details, setDetails] = useState(null)
  const [seasonNumber, setSeasonNumber] = useState(1)
  const [seasonData, setSeasonData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    getShowDetails(show.id, lang).then((d) => {
      if (cancelled) return
      setDetails(d)
      const firstReal = d.seasons?.find((s) => s.season_number > 0) ?? d.seasons?.[0]
      setSeasonNumber(firstReal?.season_number ?? 1)
    })
    return () => {
      cancelled = true
    }
  }, [show.id, lang])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getSeasonDetails(show.id, seasonNumber, lang).then((d) => {
      if (!cancelled) {
        setSeasonData(d)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [show.id, seasonNumber, lang])

  const watchedSet = new Set(show.watched[String(seasonNumber)] ?? [])
  const allWatched = seasonData?.episodes?.length > 0 && seasonData.episodes.every((ep) => watchedSet.has(ep.episode_number))

  const realSeasons = details?.seasons?.filter(
    (s) => s.season_number > 0 || details.seasons.length === 1,
  )

  function handleMarkAllWatched(rewatchCount) {
    if (!realSeasons) return
    onMarkAllWatched(show.id, allEpisodesWatchedMap(realSeasons), rewatchCount)
  }

  return (
    <div className="fixed inset-0 bg-black/75 flex items-start justify-center overflow-y-auto z-50 p-4">
      <div className="bg-[var(--surface)] rounded-xl max-w-2xl w-full my-8 overflow-hidden border border-[var(--line)]">
        <div className="h-44 bg-[var(--surface-2)] relative">
          {details?.backdrop_path && (
            <img
              src={`https://image.tmdb.org/t/p/w780${details.backdrop_path}`}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] to-transparent" />
        </div>
        <div className="flex flex-wrap gap-3 items-center justify-between p-4 -mt-8 relative border-b border-[var(--line)]">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{show.name}</h2>
            <p className="text-xs text-[var(--text)]/50">
              {countWatchedEpisodes(show)} {t.detail.watched}
              {show.rewatchCount > 1 && ` · ${show.rewatchCount}x`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onToggleFavorite(show.id, !show.isFavorite)}
              title={show.isFavorite ? t.detail.favoriteRemove : t.detail.favoriteAdd}
              className={`text-lg px-2 rounded-md border ${
                show.isFavorite
                  ? 'text-[var(--pink)] border-[var(--pink)]'
                  : 'text-[var(--text)]/40 border-[var(--line)]'
              }`}
            >
              {show.isFavorite ? '★' : '☆'}
            </button>
            <button
              onClick={() => onRemove(show.id)}
              className="text-xs text-rose-500 hover:text-rose-600 px-3 py-1.5 rounded-md border border-rose-500/40"
            >
              {t.detail.remove}
            </button>
            <button
              onClick={onClose}
              className="text-[var(--text)]/60 hover:text-[var(--text)] px-3 py-1.5 rounded-md border border-[var(--line)]"
            >
              {t.detail.close}
            </button>
          </div>
        </div>

        <div className="p-4">
          {realSeasons && (
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => handleMarkAllWatched(1)}
                className="flex-1 rounded-md bg-[var(--pink)] hover:brightness-110 text-white text-sm py-2 transition-colors"
              >
                {t.detail.markAllWatched}
              </button>
              <button
                onClick={() => handleMarkAllWatched(2)}
                className="flex-1 rounded-md bg-[var(--surface-2)] hover:brightness-125 text-white text-sm py-2 transition-colors"
              >
                {t.detail.markWatchedTwice}
              </button>
            </div>
          )}

          {details?.seasons && (
            <div className="flex gap-2 flex-wrap mb-4">
              {details.seasons
                .filter((s) => s.season_number > 0 || details.seasons.length === 1)
                .map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSeasonNumber(s.season_number)}
                    className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                      seasonNumber === s.season_number
                        ? 'bg-[var(--pink)] border-[var(--pink)] text-white'
                        : 'border-[var(--line)] text-[var(--text)] hover:border-[var(--pink)]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
            </div>
          )}

          {seasonData && (
            <button
              onClick={() =>
                onSetSeasonWatched(
                  show.id,
                  seasonNumber,
                  seasonData.episodes.map((e) => e.episode_number),
                  !allWatched,
                )
              }
              className="mb-3 text-sm text-[var(--pink)] hover:text-[var(--text)]"
            >
              {allWatched ? t.detail.unmarkSeason : t.detail.markSeason}
            </button>
          )}

          {loading && <p className="text-[var(--text)]/50 text-sm">{t.detail.loading}</p>}

          <div className="flex flex-col gap-2">
            {seasonData?.episodes?.map((ep) => {
              const watched = watchedSet.has(ep.episode_number)
              return (
                <label
                  key={ep.id}
                  className={`flex gap-3 items-start p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    watched
                      ? 'border-[var(--pink)] bg-[var(--pink)]/15'
                      : 'border-[var(--line)] hover:border-[var(--line)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={watched}
                    onChange={() => onToggleEpisode(show.id, seasonNumber, ep.episode_number)}
                    className="mt-1 accent-[var(--pink)]"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[var(--text)]">
                      {ep.episode_number}. {ep.name}
                    </p>
                    <p className="text-xs text-[var(--text)]/50 mt-0.5">{ep.air_date}</p>
                  </div>
                </label>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
