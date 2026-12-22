import { useEffect, useState } from 'react'
import { IMG_BASE, getShowDetails, getSeasonDetails } from '../lib/tmdb'
import { countWatchedEpisodes } from '../lib/storage'
import { useLanguage } from '../lib/i18n'

function realSeasonsOf(details) {
  return (
    details.seasons?.filter((s) => s.season_number > 0 || details.seasons.length === 1) || []
  )
}

export default function MyShowsTab({ shows, onSelect, onToggleEpisode }) {
  const { lang, t } = useLanguage()
  const list = Object.values(shows).sort((a, b) => b.addedAt - a.addedAt)
  const [meta, setMeta] = useState({})

  const metaKey = list.map((s) => `${s.id}:${countWatchedEpisodes(s)}`).join(',') + ':' + lang

  useEffect(() => {
    let cancelled = false

    async function loadOne(show) {
      const details = await getShowDetails(show.id, lang)
      const seasons = realSeasonsOf(details)
      const totalEpisodes = seasons.reduce((sum, s) => sum + s.episode_count, 0)
      const watchedCount = countWatchedEpisodes(show)

      let remaining = watchedCount
      let nextSeason = null
      let nextEpisodeNum = null
      for (const s of seasons) {
        if (remaining < s.episode_count) {
          nextSeason = s.season_number
          nextEpisodeNum = remaining + 1
          break
        }
        remaining -= s.episode_count
      }

      let nextTitle = null
      if (nextSeason != null) {
        const seasonData = await getSeasonDetails(show.id, nextSeason, lang)
        nextTitle = seasonData.episodes?.find((e) => e.episode_number === nextEpisodeNum)?.name ?? null
      }

      return { totalEpisodes, watchedCount, nextSeason, nextEpisodeNum, nextTitle }
    }

    list.forEach((show) => {
      loadOne(show)
        .then((data) => {
          if (!cancelled) setMeta((m) => ({ ...m, [show.id]: data }))
        })
        .catch(() => {
          if (!cancelled) setMeta((m) => ({ ...m, [show.id]: { error: true } }))
        })
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metaKey])

  if (list.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-[var(--text)]/50">
        <p>{t.shows.empty1}</p>
        <p className="text-sm mt-1">{t.shows.empty2}</p>
      </div>
    )
  }

  const groups = { notStarted: [], watching: [], completed: [] }
  for (const show of list) {
    const m = meta[show.id]
    if (!m || m.error || !m.totalEpisodes) {
      groups.notStarted.push(show)
    } else if (m.watchedCount <= 0) {
      groups.notStarted.push(show)
    } else if (m.watchedCount >= m.totalEpisodes) {
      groups.completed.push(show)
    } else {
      groups.watching.push(show)
    }
  }

  const sections = [
    { key: 'watching', label: t.shows.watching, items: groups.watching },
    { key: 'notStarted', label: t.shows.notStarted, items: groups.notStarted },
    { key: 'completed', label: t.shows.completed, items: groups.completed },
  ].filter((s) => s.items.length > 0)

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {sections.map((section) => (
        <div key={section.key} className="mb-6">
          <h3 className="inline-block text-[11px] font-bold uppercase tracking-widest text-[var(--text)]/70 bg-[var(--surface-2)] rounded-full px-3 py-1 mb-3">
            {section.label}
          </h3>
          <div className="flex flex-col gap-3">
            {section.items.map((show) => {
              const m = meta[show.id]
              const isDone = m && m.totalEpisodes && m.watchedCount >= m.totalEpisodes
              return (
                <button
                  key={show.id}
                  onClick={() => onSelect(show)}
                  className="relative flex items-stretch gap-3 bg-[var(--surface)] rounded-xl overflow-hidden text-left active:scale-[0.99] hover:brightness-110 transition"
                >
                  <div className="w-20 h-[120px] shrink-0 bg-[var(--surface-2)]">
                    {show.poster_path && (
                      <img
                        src={IMG_BASE + show.poster_path}
                        alt={show.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 self-center py-2">
                    <p className="font-bold text-base leading-tight text-[var(--text)] truncate">
                      {show.name}
                    </p>
                    {m && !m.error && m.totalEpisodes ? (
                      isDone ? (
                        <p className="text-xs text-[var(--pink)] mt-1">✓ {t.shows.completed}</p>
                      ) : (
                        <>
                          <p className="text-xs text-[var(--text)]/50 mt-1">
                            S{String(m.nextSeason).padStart(2, '0')} E
                            {String(m.nextEpisodeNum).padStart(2, '0')} · {m.watchedCount + 1}/
                            {m.totalEpisodes}
                          </p>
                          {m.nextTitle && (
                            <p className="text-xs text-[var(--text)]/40 truncate">{m.nextTitle}</p>
                          )}
                        </>
                      )
                    ) : (
                      <p className="text-xs text-[var(--text)]/40 mt-1">
                        {countWatchedEpisodes(show)} {t.shows.watched}
                      </p>
                    )}
                  </div>
                  {m && !m.error && m.totalEpisodes && !isDone && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleEpisode(show.id, m.nextSeason, m.nextEpisodeNum)
                      }}
                      title={t.shows.watched}
                      className="shrink-0 self-center mr-3 w-11 h-11 rounded-full border-2 border-[var(--text)]/25 text-[var(--text)]/50 hover:bg-[var(--pink)] hover:border-[var(--pink)] hover:text-white flex items-center justify-center transition-colors"
                    >
                      ✓
                    </button>
                  )}
                  <span
                    className="absolute left-20 bottom-0 h-1 bg-[var(--pink)]"
                    style={{
                      width: m?.totalEpisodes
                        ? `calc((100% - 5rem) * ${Math.min(m.watchedCount / m.totalEpisodes, 1)})`
                        : 0,
                    }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
