import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ChevronDown, MapPin, X } from 'lucide-react'

import { api } from '@/services/api'
import { paths } from '@/app/paths'
import { Spinner } from '@/components/ui'
import './learningtracks.css'
import './catalog.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TrainerInfo  { id: number; name: string; email: string }
interface LocationInfo { id: number; name: string; city: string }

interface Cohort {
  id: number
  title: string
  description: string
  trainingMode: string
  startDate: string | null
  endDate:   string | null
  durationHours: number
  remainingSeats: number | null
  status: string
  progressStatus: string
  trainer:  TrainerInfo
  location: LocationInfo | null
}

type ModeFilter     = 'all' | 'ONLINE' | 'OFFLINE'
type EnrolledFilter = 'all' | 'enrolled' | 'not-enrolled'

const MODE_FILTERS: { value: ModeFilter; label: string }[] = [
  { value: 'all',     label: 'All' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'ONLINE',  label: 'Online' },
]

const ENROLLED_FILTERS: { value: EnrolledFilter; label: string }[] = [
  { value: 'all',          label: 'All' },
  { value: 'enrolled',     label: 'Enrolled' },
  { value: 'not-enrolled', label: 'Not enrolled' },
]

type TrackColor = 'blue' | 'green' | 'purple'
const COLORS: TrackColor[] = ['blue', 'green', 'purple']

const titleCase = (s: string) =>
  s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())

// ── Location combobox (identical to EventCatalogPage) ─────────────────────────

function LocationCombobox({
  cities, value, onChange,
}: { cities: string[]; value: string; onChange: (c: string) => void }) {
  const [open, setOpen]           = useState(false)
  const [query, setQuery]         = useState('')
  const [activeIdx, setActiveIdx] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef     = useRef<HTMLInputElement>(null)
  const listRef      = useRef<HTMLUListElement>(null)

  const options = useMemo(() => {
    const q = query.trim().toLowerCase()
    const all = [
      { label: 'All locations', value: 'all' },
      ...cities.map(c => ({ label: titleCase(c), value: c })),
    ]
    return q ? all.filter(o => o.label.toLowerCase().includes(q)) : all
  }, [cities, query])

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false); setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    if (open) {
      setActiveIdx(-1); setQuery('')
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => {
    if (activeIdx >= 0 && listRef.current) {
      (listRef.current.children[activeIdx] as HTMLElement | undefined)
        ?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIdx])

  function select(val: string) { onChange(val); setOpen(false); setQuery('') }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); setOpen(true) }
      return
    }
    if (e.key === 'Escape') { setOpen(false); setQuery(''); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, options.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); const o = options[activeIdx]; if (o) select(o.value) }
  }

  const displayLabel = value === 'all' ? 'All locations' : titleCase(value)

  return (
    <div className="loc-combobox" ref={containerRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={`loc-combobox__trigger ${value !== 'all' ? 'loc-combobox__trigger--active' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <MapPin size={14} aria-hidden="true" />
        <span>{displayLabel}</span>
        {value !== 'all' ? (
          <button
            className="loc-combobox__clear"
            type="button"
            aria-label="Clear location filter"
            onClick={e => { e.stopPropagation(); onChange('all'); setOpen(false) }}
          >
            <X size={10} aria-hidden="true" />
          </button>
        ) : (
          <ChevronDown
            size={14}
            className={`loc-combobox__chevron ${open ? 'loc-combobox__chevron--open' : ''}`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div className="loc-combobox__dropdown" role="dialog" aria-label="Select location">
          <div className="loc-combobox__search-wrap">
            <input
              ref={inputRef}
              className="loc-combobox__search"
              type="text"
              placeholder="Search locations…"
              value={query}
              onChange={e => { setQuery(e.target.value); setActiveIdx(-1) }}
              aria-autocomplete="list"
              aria-controls="track-loc-listbox"
            />
          </div>
          {options.length === 0 ? (
            <p className="loc-combobox__empty">No locations found</p>
          ) : (
            <ul id="track-loc-listbox" ref={listRef} className="loc-combobox__list" role="listbox" aria-label="Locations">
              {options.map((opt, i) => (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  className={[
                    'loc-combobox__option',
                    opt.value === value ? 'loc-combobox__option--selected' : '',
                    i === activeIdx    ? 'loc-combobox__option--active'   : '',
                  ].join(' ')}
                  onClick={() => select(opt.value)}
                  onMouseEnter={() => setActiveIdx(i)}
                >
                  {opt.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function LearningTracksPage() {
  const [cohorts, setCohorts]         = useState<Cohort[]>([])
  const [enrolledIds, setEnrolledIds] = useState<Set<number>>(new Set())
  const [sessionCounts, setSessionCounts] = useState<Map<number, number>>(new Map())
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)

  const [mode, setMode]       = useState<ModeFilter>('all')
  const [city, setCity]       = useState('all')
  const [search, setSearch]   = useState('')
  const [enrolled, setEnrolled] = useState<EnrolledFilter>('all')

  function handleModeChange(m: ModeFilter) {
    setMode(m)
    if (m !== 'OFFLINE') setCity('all')
  }

  useEffect(() => {
    const ctrl = new AbortController()

    Promise.all([
      api.get<{ data: Cohort[] }>('/cohorts', { signal: ctrl.signal }),
      api.get<{ data: { courseId: number }[] }>('/learner/my-cohorts', { signal: ctrl.signal })
        .catch(() => ({ data: { data: [] as { courseId: number }[] } })),
      api.get<{ data: { cohort: { id: number } | null }[] }>('/sessions', { signal: ctrl.signal })
        .catch(() => ({ data: { data: [] } })),
    ])
      .then(([cohortsRes, enrolledRes, sessionsRes]) => {
        setCohorts(cohortsRes.data.data)
        setEnrolledIds(new Set(enrolledRes.data.data.map(e => e.courseId)))
        // Build cohortId → session count map from the sessions list
        const counts = new Map<number, number>()
        for (const s of sessionsRes.data.data) {
          if (s.cohort?.id != null) {
            counts.set(s.cohort.id, (counts.get(s.cohort.id) ?? 0) + 1)
          }
        }
        setSessionCounts(counts)
      })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return
        setError('Failed to load learning tracks.')
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })

    return () => ctrl.abort()
  }, [])

  const offlineCities = useMemo(() =>
    Array.from(new Set(
      cohorts
        .filter(c => c.trainingMode === 'OFFLINE' && c.location)
        .map(c => c.location!.city)
    )).sort(),
  [cohorts])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return cohorts.filter(c => {
      if (mode !== 'all' && c.trainingMode !== mode) return false
      if (mode === 'OFFLINE' && city !== 'all' && c.location?.city !== city) return false
      if (q && !`${c.title} ${c.description}`.toLowerCase().includes(q)) return false
      const isEnrolled = enrolledIds.has(c.id)
      if (enrolled === 'enrolled'     && !isEnrolled) return false
      if (enrolled === 'not-enrolled' &&  isEnrolled) return false
      return true
    })
  }, [cohorts, mode, city, search, enrolled, enrolledIds])

  return (
    <div className="workspace-stack learning-tracks">
      <header className="workspace-intro learning-tracks__intro">
        <div className="catalog__topbar">
          <div>
            <h1>Learning tracks</h1>
            <p>Curated paths that group sessions into a skill you can build end to end.</p>
          </div>
          <input
            type="search"
            className="catalog__search"
            placeholder="Search tracks…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* Filter row — identical pattern to EventCatalogPage */}
      <div className="catalog__filters">
        <div className="chips" role="tablist" aria-label="Filter by mode">
          {MODE_FILTERS.map(f => (
            <button
              key={f.value}
              role="tab"
              aria-selected={mode === f.value}
              className={`chip ${mode === f.value ? 'chip--active' : ''}`}
              onClick={() => handleModeChange(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {mode === 'OFFLINE' && (
          <LocationCombobox cities={offlineCities} value={city} onChange={setCity} />
        )}

        <div className="chips" role="tablist" aria-label="Filter by enrollment" style={{ marginLeft: 'auto' }}>
          {ENROLLED_FILTERS.map(f => (
            <button
              key={f.value}
              role="tab"
              aria-selected={enrolled === f.value}
              className={`chip ${enrolled === f.value ? 'chip--active' : ''}`}
              onClick={() => setEnrolled(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="catalog__empty"><Spinner label="Loading tracks" /></div>}
      {error   && <p className="catalog__empty catalog__empty--error">{error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="catalog__empty">No tracks match your filters.</p>
      )}

      {!loading && !error && (
        <section className="learning-tracks__list" aria-label="Your learning tracks">
          {filtered.map((cohort, i) => {
            const isEnrolled = enrolledIds.has(cohort.id)
            const total      = sessionCounts.get(cohort.id) ?? 0
            const completed  = cohort.progressStatus === 'COMPLETED' ? total : 0
            const progress   = total > 0 ? Math.round((completed / total) * 100) : 0
            const color      = COLORS[i % COLORS.length] ?? 'blue'

            return (
              <LearningTrackCard
                key={cohort.id}
                id={String(cohort.id)}
                title={cohort.title}
                description={cohort.description}
                color={color}
                completed={completed}
                total={total}
                progress={progress}
                enrolled={isEnrolled}
                remainingSeats={cohort.remainingSeats}
              />
            )
          })}
        </section>
      )}
    </div>
  )
}

// ── Card (original structure preserved) ──────────────────────────────────────

interface TrackCardProps {
  id: string
  title: string
  description: string
  color: TrackColor
  completed: number
  total: number
  progress: number
  enrolled: boolean
  remainingSeats: number | null
}

export function LearningTrackCard({
  id, title, description, color, completed, total, progress, enrolled, remainingSeats,
}: TrackCardProps) {
  return (
    <Link
      className="learning-track-link"
      to={`${paths.learner}/tracks/${id}`}
      aria-label={`View ${title} learning track`}
    >
      <article className="learning-track" data-color={color}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
          <h2 className="learning-track__title">{title}</h2>
          {enrolled && (
            <span style={{
              padding: '2px 10px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
              fontSize: 'var(--text-meta)',
              fontWeight: 'var(--weight-semibold)',
              whiteSpace: 'nowrap',
            }}>
              Enrolled
            </span>
          )}
        </div>
        <p className="learning-track__description">{description}</p>
        {remainingSeats != null && <p>{remainingSeats === 0 ? 'Track full' : `${remainingSeats} seats remaining`}</p>}
        <div className="learning-track__progress-row">
          <div
            className="learning-track__progress"
            role="progressbar"
            aria-label={`${title}: ${completed} of ${total} sessions completed`}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completed}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <span className="learning-track__progress-label">
            {completed}/{total} · {progress}%
          </span>
        </div>
      </article>
    </Link>
  )
}
