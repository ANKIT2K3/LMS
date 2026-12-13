import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { ChevronDown, MapPin, X } from "lucide-react";
import { Spinner } from "@/components/ui";
import { api } from "@/services/api";
import { fetchCourses, type Course } from "@/services/courseService";
import { CourseCard, titleCase } from "./CourseCard";
import "./catalog.css";

type EnrolledFilter = "all" | "enrolled" | "not-enrolled";

const ENROLLED_FILTERS: { value: EnrolledFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "enrolled", label: "Enrolled" },
  { value: "not-enrolled", label: "Not enrolled" },
];

// ── Location combobox ────────────────────────────────────────────────
interface LocationComboboxProps {
  cities: string[];
  value: string;        // "all" or a city string
  onChange: (city: string) => void;
}

function LocationCombobox({ cities, value, onChange }: LocationComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [{ label: "All locations", value: "all" }, ...cities.map(c => ({ label: titleCase(c), value: c }))];
    return q ? all.filter(o => o.label.toLowerCase().includes(q)) : all;
  }, [cities, query]);

  // Close on outside click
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

  // Focus input when opening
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
      setActiveIdx(i => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      const selected = options[activeIdx];
      if (selected) select(selected.value);
    }
  }

  // Scroll active item into view
  useEffect(() => {
    if (activeIdx >= 0 && listRef.current) {
      const item = listRef.current.children[activeIdx] as HTMLElement | undefined;
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIdx]);

  const displayLabel = value === "all" ? "All locations" : titleCase(value);

  return (
    <div
      className="loc-combobox"
      ref={containerRef}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger */}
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
          <span
            className="loc-combobox__clear"
            role="button"
            aria-label="Clear location filter"
            onClick={(e) => { e.stopPropagation(); onChange("all"); setOpen(false); }}
          >
            <X size={12} />
          </span>
        ) : (
          <ChevronDown size={14} className={`loc-combobox__chevron ${open ? "loc-combobox__chevron--open" : ""}`} aria-hidden="true" />
        )}
      </button>

      {/* Dropdown */}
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
                    i === activeIdx ? "loc-combobox__option--active" : "",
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

// ── Page ─────────────────────────────────────────────────────────────
export function CourseCatalogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [enrolled, setEnrolled] = useState<EnrolledFilter>("all");
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<number> | null>(null);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchCourses(controller.signal)
      .then(setCourses)
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        setError(
          axios.isAxiosError(e)
            ? `Failed to load courses (${e.response?.status ?? "network error"})`
            : "Failed to load courses"
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    api
      .get<{ message: string; data: { courseId: number }[] }>("/learner/my-courses", {
        signal: controller.signal,
      })
      .then((res) => {
        setEnrolledCourseIds(new Set(res.data.data.map((c) => c.courseId)));
      })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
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
  }, []);

  // Only offline courses are shown
  const offlineCourses = useMemo(
    () => courses.filter((c) => c.trainingMode === "OFFLINE"),
    [courses]
  );

  // Unique sorted cities
  const cities = useMemo(
    () =>
      Array.from(
        new Set(offlineCourses.filter((c) => c.location).map((c) => c.location!.city))
      ).sort(),
    [offlineCourses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offlineCourses.filter((c) => {
      if (city !== "all" && c.location?.city !== city) return false;
      if (q && !`${c.title} ${c.description}`.toLowerCase().includes(q)) return false;
      const isEnrolled = enrolledCourseIds?.has(c.id) ?? false;
      if (enrolled !== "all" && enrolledCourseIds === null) return false;
      if (enrolled === "enrolled" && !isEnrolled) return false;
      if (enrolled === "not-enrolled" && isEnrolled) return false;
      return true;
    });
  }, [offlineCourses, city, search, enrolled, enrolledCourseIds]);

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <div className="catalog__topbar">
          <div>
            <h1>Course catalog</h1>
            <p>Browse online courses and offline sessions across every skill area.</p>
          </div>
          <input
            type="search"
            className="catalog__search"
            placeholder="Search courses, skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* Filter row: location combobox left, enrollment chips right */}
      <div className="catalog__filters">
        <LocationCombobox cities={cities} value={city} onChange={setCity} />

        <div className="chips" role="tablist" aria-label="Filter by enrollment">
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

      {loading && <div className="catalog__empty"><Spinner label="Loading courses" /></div>}
      {error && <p className="catalog__empty catalog__empty--error">{error}</p>}
      {enrollmentError && (
        <p className="catalog__empty catalog__empty--error">
          {enrollmentError}. Enrolled filter is unavailable.
        </p>
      )}
      {enrolled !== "all" && enrollmentLoading && (
        <div className="catalog__empty"><Spinner label="Loading enrollment status" /></div>
      )}
      {!loading && !error && !enrollmentError && (enrolled === "all" || !enrollmentLoading) && filtered.length === 0 && (
        <p className="catalog__empty">No courses match your filters.</p>
      )}

      <div className="catalog__grid">
        {filtered.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </div>
  );
}
