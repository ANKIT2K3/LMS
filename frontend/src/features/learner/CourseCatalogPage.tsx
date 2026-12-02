import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { fetchCourses, type Course, type TrainingMode } from "@/services/courseService";
import { CourseCard, titleCase } from "./CourseCard";
import "./catalog.css";

type ModeFilter = "all" | TrainingMode;

const MODE_FILTERS: { value: ModeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "ONLINE", label: "Online" },
  { value: "OFFLINE", label: "Offline" },
];

export function CourseCatalogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<ModeFilter>("all");
  const [city, setCity] = useState<string>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchCourses(controller.signal)
      .then(setCourses)
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        if (axios.isAxiosError(e)) {
          setError(
            `Failed to load courses (${e.response?.status ?? "network error"}) – ${e.config?.baseURL ?? ""}${e.config?.url ?? ""}`
          );
        } else {
          setError("Failed to load courses");
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  // unique cities of offline courses (API returns e.g. "KOLKATA")
  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          courses
            .filter((c) => c.trainingMode === "OFFLINE" && c.location)
            .map((c) => c.location!.city)
        )
      ).sort(),
    [courses]
  );

  const handleModeChange = (value: ModeFilter) => {
    setMode(value);
    setCity("all");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (mode !== "all" && c.trainingMode !== mode) return false;
      if (mode === "OFFLINE" && city !== "all" && c.location?.city !== city) return false;
      if (q && !`${c.title} ${c.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [courses, mode, city, search]);

  return (
    <div className="catalog">
      <header className="catalog__topbar">
        <h1 className="catalog__topbar-title">Catalog</h1>
        <input
          type="search"
          className="catalog__search"
          placeholder="Search courses, skills"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </header>

      <section className="catalog__content">
        <h2 className="catalog__heading">Course catalog</h2>
        <p className="catalog__subheading">
          Browse online courses and offline sessions across every skill area.
        </p>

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

        {mode === "OFFLINE" && (
          <div className="chips chips--secondary" aria-label="Filter by location">
            <span className="chips__label">Location:</span>
            {["all", ...cities].map((c) => (
              <button
                key={c}
                className={`chip chip--small ${city === c ? "chip--active" : ""}`}
                onClick={() => setCity(c)}
              >
                {c === "all" ? "All locations" : titleCase(c)}
              </button>
            ))}
          </div>
        )}

        {loading && <p className="catalog__empty">Loading courses…</p>}
        {error && <p className="catalog__empty catalog__empty--error">{error}</p>}
        {!loading && !error && filtered.length === 0 && (
          <p className="catalog__empty">No courses match your filters.</p>
        )}

        <div className="catalog__grid">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>
    </div>
  );
}