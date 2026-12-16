import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { ChevronDown, ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { Spinner } from "@/components/ui";
import { api } from "@/services/api";
import {
  fetchEvents,
  fetchSessions,
  type Event,
  type SessionItem,
  type TrainingMode,
} from "@/services/eventService";
import { useAuth } from "@/features/auth/AuthContext";
import { EventCard, titleCase } from "./EventCard";
import "./catalog.css";

// ── Types ─────────────────────────────────────────────────────────────────────

type ModeFilter     = "all" | "ONLINE" | "OFFLINE";
type EnrolledFilter = "all" | "enrolled" | "not-enrolled";
type ViewMode       = "list" | "calendar";

/** Unified entry for the calendar — both cohort sessions and standalone events */
interface CalendarEntry {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  trainingMode: "ONLINE" | "OFFLINE";
  location: { name: string } | null;
  venue: string | null;
  meetingUrl?: string | null;
  cohort: { id: number; title: string } | null;
  href: string;
}

const MODE_FILTERS: { value: ModeFilter; label: string }[] = [
  { value: "all",     label: "All" },
  { value: "OFFLINE", label: "Offline" },
  { value: "ONLINE",  label: "Online" },
];

const ENROLLED_FILTERS: { value: EnrolledFilter; label: string }[] = [
  { value: "all",          label: "All" },
  { value: "enrolled",     label: "Enrolled" },
  { value: "not-enrolled", label: "Not enrolled" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ── Calendar view ─────────────────────────────────────────────────────────────

function CalendarView({ entries }: { entries: CalendarEntry[] }) {
  const today = new Date();
  const [year,  setYear]       = useState(today.getFullYear());
  const [month, setMonth]      = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const entriesByDay = useMemo(() => {
    const map = new Map<number, CalendarEntry[]>();
    for (const en of entries) {
      const d = new Date(en.startAt);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day)!.push(en);
      }
    }
    return map;
  }, [entries, year, month]);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth  = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" })
    .format(new Date(year, month, 1));
  const totalThisMonth = Array.from(entriesByDay.values()).reduce((s, a) => s + a.length, 0);

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
    setSelectedDay(null);
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
    setSelectedDay(null);
  }

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node))
        setSelectedDay(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const selectedEntries = selectedDay !== null ? (entriesByDay.get(selectedDay) ?? []) : [];

  function formatTime(iso: string) {
    return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  }

  const isToday = (day: number) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  return (
    <div className="cal">
      {/* Header */}
      <div className="cal__header">
        <div className="cal__nav">
          <button className="cal__nav-btn" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <h2 className="cal__month-label">{monthLabel}</h2>
          <button className="cal__nav-btn" onClick={nextMonth} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
        <span className="cal__count">
          {totalThisMonth} session{totalThisMonth !== 1 ? "s" : ""} this month
        </span>
      </div>

      {/* Grid */}
      <div className="cal__grid">
        {WEEKDAYS.map(d => <div key={d} className="cal__weekday">{d}</div>)}

        {cells.map((day, i) => {
          if (day === null) return <div key={`empty-${i}`} className="cal__cell cal__cell--empty" />;
          const dayEntries  = entriesByDay.get(day) ?? [];
          const hasEvents   = dayEntries.length > 0;
          const isSelected  = selectedDay === day;
          const isTodayCell = isToday(day);
          return (
            <div
              key={day}
              className={[
                "cal__cell",
                hasEvents   ? "cal__cell--has-events" : "",
                isSelected  ? "cal__cell--selected"   : "",
                isTodayCell ? "cal__cell--today"       : "",
              ].join(" ")}
              onClick={() => hasEvents && setSelectedDay(isSelected ? null : day)}
              role={hasEvents ? "button" : undefined}
              tabIndex={hasEvents ? 0 : undefined}
              onKeyDown={hasEvents ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedDay(isSelected ? null : day);
                }
              } : undefined}
              aria-label={hasEvents
                ? `${day}, ${dayEntries.length} session${dayEntries.length !== 1 ? "s" : ""}`
                : undefined}
            >
              <span className="cal__day-num">{day}</span>
              {hasEvents && (
                <span className="cal__dots" aria-hidden="true">
                  {dayEntries.slice(0, 3).map((_, di) => <span key={di} className="cal__dot" />)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Day popover */}
      {selectedDay !== null && selectedEntries.length > 0 && (
        <div className="cal__popover" ref={popoverRef} role="dialog" aria-label={`Sessions on ${selectedDay}`}>
          <div className="cal__popover-header">
            <strong>
              {new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" })
                .format(new Date(year, month, selectedDay))}
            </strong>
            <button className="cal__popover-close" onClick={() => setSelectedDay(null)} aria-label="Close">
              <X size={14} />
            </button>
          </div>
          <ul className="cal__popover-list">
            {selectedEntries.map(en => (
              <li key={en.id} className="cal__popover-event">
                <span className={`cal__popover-dot cal__popover-dot--${en.trainingMode === "ONLINE" ? "online" : "offline"}`} />
                <div className="cal__popover-info">
                  <a href={en.href} className="cal__popover-title">{en.title}</a>
                  {en.cohort && (
                    <span className="cal__popover-cohort">{en.cohort.title}</span>
                  )}
                  <span className="cal__popover-meta">
                    {formatTime(en.startAt)} – {formatTime(en.endAt)}
                    {en.trainingMode === "OFFLINE" && en.location
                      ? ` · ${en.location.name}`
                      : " · Online"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ── Location combobox ─────────────────────────────────────────────────────────

interface LocationComboboxProps {
  cities: string[];
  value: string;
  onChange: (city: string) => void;
}

function LocationCombobox({ cities, value, onChange }: LocationComboboxProps) {
  const [open, setOpen]           = useState(false);
  const [query, setQuery]         = useState("");
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef     = useRef<HTMLInputElement>(null);
  const listRef      = useRef<HTMLUListElement>(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [
      { label: "All locations", value: "all" },
      ...cities.map(c => ({ label: titleCase(c), value: c })),
    ];
    return q ? all.filter(o => o.label.toLowerCase().includes(q)) : all;
  }, [cities, query]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false); setQuery("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveIdx(-1); setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (activeIdx >= 0 && listRef.current)
      (listRef.current.children[activeIdx] as HTMLElement | undefined)?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  function select(val: string) { onChange(val); setOpen(false); setQuery(""); }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); setOpen(true); }
      return;
    }
    if (e.key === "Escape")    { setOpen(false); setQuery(""); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, options.length - 1)); }
    else if (e.key === "ArrowUp")  { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && activeIdx >= 0) { e.preventDefault(); const o = options[activeIdx]; if (o) select(o.value); }
  }

  const displayLabel = value === "all" ? "All locations" : titleCase(value);

  return (
    <div className="loc-combobox" ref={containerRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={`loc-combobox__trigger ${value !== "all" ? "loc-combobox__trigger--active" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <MapPin size={14} aria-hidden="true" />
        <span>{displayLabel}</span>
        {value !== "all" ? (
          <button
            className="loc-combobox__clear"
            type="button"
            aria-label="Clear location filter"
            onClick={e => { e.stopPropagation(); onChange("all"); setOpen(false); }}
          >
            <X size={10} aria-hidden="true" />
          </button>
        ) : (
          <ChevronDown
            size={14}
            className={`loc-combobox__chevron ${open ? "loc-combobox__chevron--open" : ""}`}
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
              onChange={e => { setQuery(e.target.value); setActiveIdx(-1); }}
              aria-autocomplete="list"
              aria-controls="loc-listbox"
            />
          </div>
          {options.length === 0 ? (
            <p className="loc-combobox__empty">No locations found</p>
          ) : (
            <ul id="loc-listbox" ref={listRef} className="loc-combobox__list" role="listbox" aria-label="Locations">
              {options.map((opt, i) => (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  className={[
                    "loc-combobox__option",
                    opt.value === value ? "loc-combobox__option--selected" : "",
                    i === activeIdx    ? "loc-combobox__option--active"   : "",
                  ].join(" ")}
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
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function EventCatalogPage() {
  const { isAuthenticated } = useAuth();
  const [events,   setEvents]   = useState<Event[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [view,     setView]     = useState<ViewMode>("list");
  const [mode,     setMode]     = useState<ModeFilter>("all");
  const [city,     setCity]     = useState<string>("all");
  const [search,   setSearch]   = useState("");
  const [enrolled,        setEnrolled]        = useState<EnrolledFilter>("all");
  const [enrolledIds,     setEnrolledIds]     = useState<Set<number>>(new Set());
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);

  function handleModeChange(m: ModeFilter) {
    setMode(m);
    if (m !== "OFFLINE") setCity("all");
  }

  // Fetch standalone events (list) + all sessions (calendar) in parallel
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchEvents(controller.signal),
      fetchSessions(controller.signal),
    ])
      .then(([evs, sess]) => { setEvents(evs); setSessions(sess); })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        setError(axios.isAxiosError(e)
          ? `Failed to load events (${e.response?.status ?? "network error"})`
          : "Failed to load events");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  // Enrollment status (authenticated)
  useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    setEnrollmentLoading(true);
    api.get<{ message: string; data: { sessionId: number }[] }>("/learner/events", {
      signal: controller.signal,
    })
      .then(res => setEnrolledIds(new Set(res.data.data.map(e => e.sessionId))))
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        setEnrolledIds(new Set());
        setEnrollmentError(axios.isAxiosError(e)
          ? `Failed to load enrollment status (${e.response?.status ?? "network error"})`
          : "Failed to load enrollment status");
      })
      .finally(() => {
        if (!controller.signal.aborted) setEnrollmentLoading(false);
      });
    return () => controller.abort();
  }, [isAuthenticated]);

  const offlineCities = useMemo(() =>
    Array.from(new Set(
      events.filter(e => e.trainingMode === "OFFLINE" && e.location).map(e => e.location!.city)
    )).sort(),
  [events]);

  // List view: standalone events only, all filters applied
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter(e => {
      if (mode !== "all" && e.trainingMode !== (mode as TrainingMode)) return false;
      if (mode === "OFFLINE" && city !== "all" && e.location?.city !== city) return false;
      if (q && !`${e.title} ${e.description}`.toLowerCase().includes(q)) return false;
      const isEnrolled = enrolledIds.has(e.eventId);
      if (enrolled === "enrolled"     && !isEnrolled) return false;
      if (enrolled === "not-enrolled" &&  isEnrolled) return false;
      return true;
    });
  }, [events, mode, city, search, enrolled, enrolledIds]);

  // Calendar view: all sessions (cohort + events), search-filtered only
  const calendarEntries = useMemo((): CalendarEntry[] => {
    const q = search.trim().toLowerCase();
    return sessions
      .filter(s => !q || `${s.title} ${s.description ?? ""}`.toLowerCase().includes(q))
      .map(s => ({
        id:           s.sessionId,
        title:        s.title,
        startAt:      s.startAt,
        endAt:        s.endAt,
        trainingMode: s.trainingMode,
        location:     s.location,
        venue:        s.venue,
        meetingUrl:   s.meetingUrl,
        cohort:       s.cohort,
        href:         s.cohort
          ? `tracks/${s.cohort.id}/sessions/${s.sessionId}`
          : `catalog/${s.sessionId}`,
      }));
  }, [sessions, search]);

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <div className="catalog__topbar">
          <div>
            <h1>Event catalog</h1>
            <p>Browse standalone training events across every skill area.</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
            <input
              type="search"
              className="catalog__search"
              placeholder="Search events, skills…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <div className="cal__toggle" role="group" aria-label="View mode">
              <button
                className={`cal__toggle-btn${view === "list" ? " cal__toggle-btn--active" : ""}`}
                onClick={() => setView("list")}
              >
                List
              </button>
              <button
                className={`cal__toggle-btn${view === "calendar" ? " cal__toggle-btn--active" : ""}`}
                onClick={() => setView("calendar")}
              >
                Calendar
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Filters — list view only */}
      {view === "list" && (
        <div className="catalog__filters">
          <div className="chips" role="tablist" aria-label="Filter by mode">
            {MODE_FILTERS.map(f => (
              <button
                key={f.value}
                role="tab"
                aria-selected={mode === f.value}
                className={`chip ${mode === f.value ? "chip--active" : ""}`}
                onClick={() => handleModeChange(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {mode === "OFFLINE" && (
            <LocationCombobox cities={offlineCities} value={city} onChange={setCity} />
          )}

          <div className="chips" role="tablist" aria-label="Filter by enrollment" style={{ marginLeft: "auto" }}>
            {ENROLLED_FILTERS.map(f => (
              <button
                key={f.value}
                role="tab"
                aria-selected={enrolled === f.value}
                className={`chip ${enrolled === f.value ? "chip--active" : ""}`}
                onClick={() => setEnrolled(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading  && <div className="catalog__empty"><Spinner label="Loading events" /></div>}
      {error    && <p className="catalog__empty catalog__empty--error">{error}</p>}
      {enrollmentError && (
        <p className="catalog__empty catalog__empty--error">
          {enrollmentError}. Enrolled filter may be inaccurate.
        </p>
      )}
      {enrolled !== "all" && enrollmentLoading && (
        <div className="catalog__empty"><Spinner label="Loading enrollment status" /></div>
      )}

      {/* Calendar view — cohort sessions + standalone events */}
      {!loading && !error && view === "calendar" && (
        <CalendarView entries={calendarEntries} />
      )}

      {/* List view — standalone events only */}
      {!loading && !error && view === "list" && (
        <>
          {filtered.length === 0 && enrolled === "all" && <p className="catalog__empty">No events match your filters.</p>}
          {filtered.length === 0 && enrolled !== "all" && !enrollmentLoading && !enrollmentError && (
            <p className="catalog__empty">No events match your filters.</p>
          )}
          <div className="catalog__grid">
            {filtered.map(event => <EventCard key={event.eventId} event={event} />)}
          </div>
        </>
      )}
    </div>
  );
}
