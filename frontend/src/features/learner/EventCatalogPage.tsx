import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { ChevronDown, MapPin, X } from "lucide-react";
import { api } from "@/services/api";
import { fetchEvents, type Event, type TrainingMode } from "@/services/eventService";
import { useAuth } from "@/features/auth/AuthContext";
import { EventCard, titleCase } from "./EventCard";
import "./catalog.css";

type ModeFilter    = "all" | "ONLINE" | "OFFLINE";
type EnrolledFilter = "all" | "enrolled" | "not-enrolled";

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

// ── Location combobox (shown only when mode = OFFLINE) ────────────────
interface LocationComboboxProps {
  cities: string[];
  value: string;
  onChange: (city: string) => void;
}

function LocationCombobox({ cities, value, onChange }: LocationComboboxProps) {
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState("");
  const containerRef          = useRef<HTMLDivElement>(null);
  const inputRef              = useRef<HTMLInputElement>(null);
  const listRef               = useRef<HTMLUListElement>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [
      { label: "All locations", value: "all" },
      ...cities.map((c) => ({ label: titleCase(c), value: c })),
    ];
    return q ? all.filter((o) => o.label.toLowerCase().includes(q)) : all;
  }, [cities, query]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveIdx(-1);
      setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  function select(val: string) {
    onChange(val);
    setOpen(false);
    setQuery("");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") { setOpen(false); setQuery(""); return; }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      const selected = options[activeIdx];
      if (selected) select(selected.value);
    }
  }

  useEffect(() => {
    if (activeIdx >= 0 && listRef.current) {
      const item = listRef.current.children[activeIdx] as HTMLElement | undefined;
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIdx]);

  const displayLabel = value === "all" ? "All locations" : titleCase(value);

  return (
    <div className="loc-combobox" ref={containerRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={`loc-combobox__trigger ${value !== "all" ? "loc-combobox__trigger--active" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <MapPin size={14} aria-hidden="true" />
        <span>{displayLabel}</span>
        {value !== "all" ? (
          <button
            className="loc-combobox__clear"
            type="button"
            aria-label="Clear location filter"
            onClick={(e) => { e.stopPropagation(); onChange("all"); setOpen(false); }}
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
              onChange={(e) => { setQuery(e.target.value); setActiveIdx(-1); }}
              aria-autocomplete="list"
              aria-controls="loc-listbox"
            />
          </div>
          {options.length === 0 ? (
            <p className="loc-combobox__empty">No locations found</p>
          ) : (
            <ul
              id="loc-listbox"
              ref={listRef}
              className="loc-combobox__list"
              role="listbox"
              aria-label="Locations"
            >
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

// ── Page ──────────────────────────────────────────────────────────────
export function EventCatalogPage() {
  const { previewReady } = useAuth();
  const [events, setEvents]           = useState<Event[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [mode, setMode]               = useState<ModeFilter>("all");
  const [city, setCity]               = useState<string>("all");
  const [search, setSearch]           = useState("");
  const [enrolled, setEnrolled]       = useState<EnrolledFilter>("all");
  const [enrolledIds, setEnrolledIds] = useState<Set<number>>(new Set());
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [enrollmentError, setEnrollmentError]     = useState<string | null>(null);

  // Reset city filter when switching away from Offline
  function handleModeChange(m: ModeFilter) {
    setMode(m);
    if (m !== "OFFLINE") setCity("all");
  }

  useEffect(() => {
    const controller = new AbortController();

    fetchEvents(controller.signal)
      .then(setEvents)
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        setError(
          axios.isAxiosError(e)
            ? `Failed to load events (${e.response?.status ?? "network error"})`
            : "Failed to load events"
        );
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  // Separate effect for the authenticated enrollment fetch — waits until token is ready
  useEffect(() => {
    if (!previewReady) return;
    const controller = new AbortController();

    api
      .get<{ message: string; data: { sessionId: number }[] }>("/learner/events", {
        signal: controller.signal,
      })
      .then((res) => {
        setEnrolledIds(new Set(res.data.data.map((e) => e.sessionId)));
      })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        setEnrolledIds(new Set());
        setEnrollmentError(
          axios.isAxiosError(e)
            ? `Failed to load enrollment status (${e.response?.status ?? "network error"})`
            : "Failed to load enrollment status"
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setEnrollmentLoading(false);
      });

    return () => controller.abort();
  }, [previewReady]);

  // Cities from offline events only
  const offlineCities = useMemo(
    () =>
      Array.from(
        new Set(
          events
            .filter((e) => e.trainingMode === "OFFLINE" && e.location)
            .map((e) => e.location!.city)
        )
      ).sort(),
    [events]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      // Mode filter
      if (mode !== "all" && e.trainingMode !== (mode as TrainingMode)) return false;
      // Location filter (only relevant when mode is OFFLINE)
      if (mode === "OFFLINE" && city !== "all" && e.location?.city !== city) return false;
      // Search
      if (q && !`${e.title} ${e.description}`.toLowerCase().includes(q)) return false;
      // Enrollment filter
      const isEnrolled = enrolledIds.has(e.eventId);
      if (enrolled === "enrolled"     && !isEnrolled) return false;
      if (enrolled === "not-enrolled" &&  isEnrolled) return false;
      return true;
    });
  }, [events, mode, city, search, enrolled, enrolledIds]);

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <div className="catalog__topbar">
          <div>
            <h1>Event catalog</h1>
            <p>Browse standalone training events across every skill area.</p>
          </div>
          <input
            type="search"
            className="catalog__search"
            placeholder="Search events, skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* Filter row */}
      <div className="catalog__filters">
        {/* Online / Offline chips */}
        <div className="chips" role="tablist" aria-label="Filter by mode">
          {MODE_FILTERS.map((f) => (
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

        {/* Location combobox — only visible when Offline is selected */}
        {mode === "OFFLINE" && (
          <LocationCombobox cities={offlineCities} value={city} onChange={setCity} />
        )}

        {/* Enrollment chips */}
        <div className="chips" role="tablist" aria-label="Filter by enrollment" style={{ marginLeft: "auto" }}>
          {ENROLLED_FILTERS.map((f) => (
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

      {loading && <p className="catalog__empty">Loading events…</p>}
      {error && <p className="catalog__empty catalog__empty--error">{error}</p>}
      {enrollmentError && (
        <p className="catalog__empty catalog__empty--error">
          {enrollmentError}. Enrolled filter may be inaccurate.
        </p>
      )}
      {!loading && !error && filtered.length === 0 && (
        <p className="catalog__empty">No events match your filters.</p>
      )}

      <div className="catalog__grid">
        {filtered.map((event) => (
          <EventCard key={event.eventId} event={event} />
        ))}
      </div>
    </div>
  );
}
